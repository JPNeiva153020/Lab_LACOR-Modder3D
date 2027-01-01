import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { SESSION_KEY, sessionStore } from './session.js';
import { RemoteError, type RemoteErrorKind } from './remoteError.js';
import type { RemoteProjects } from './syncEngine.js';
import type { LegoRobotDoc } from '@lacor/schema';
import type { Kept } from '../project/garage.js';
import type { RemoteRobots } from './syncGarage.js';

const TIMEOUT_MS = 20_000;

export interface CloudProfile {
  termsVersion: string;
  termsAcceptedAt: string;
  adultDeclaredAt: string | null;
  name: string;
  canTeach: boolean;
  /** Pode criar turma fora de instituição. */
  ownClasses: boolean;
  state: 'ok' | 'no_profile' | 'guardian_pending';
  /** E-mail do responsável, em conta de menor de 17 anos. */
  guardian: string | null;
  /** Quantas contas dependem da autorização desta. */
  wards: number;
  /** Vê o painel de administração do laboratório. */
  siteAdmin: boolean;
  institutions: Array<{ id: string; name: string; role: 'admin' | 'teacher' | 'student'; accepted: boolean }>;
}

/** O que se sabe do convite antes do aceite. */
export interface CloudInvite {
  guardian: string | null;
  institutions: string[];
}

export interface LiveChannel {
  send: (event: string, payload: object) => void;
  close: () => void;
}

export interface CloudClient {
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<{ id: string; email: string }>;
  profile: () => Promise<CloudProfile | null>;
  acceptTerms: (version: string, name: string, adult: boolean) => Promise<CloudProfile>;
  /** Chama uma função do banco em nome de quem entrou. */
  call: <T>(name: string, args?: Record<string, unknown>) => Promise<T>;
  /** Projeto de um link de leitura; não exige conta. null se o link foi desligado. */
  view: (token: string) => Promise<unknown>;
  /** Conta um minuto de uso; não exige conta. */
  recordUse: (visitor: string, area: string, device: string) => Promise<void>;
  /** Canal ao vivo entre aparelhos que sabem o mesmo código. Nada fica guardado. */
  live: (topic: string, onMessage: (event: string, payload: unknown) => void, onStatus: (ok: boolean) => void) => LiveChannel;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  projects: RemoteProjects;
  robots: RemoteRobots;
  legoRobots: RemoteRobots<LegoRobotDoc>;
}

const withTimeout: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    signal: init?.signal
      ? AbortSignal.any([init.signal, AbortSignal.timeout(TIMEOUT_MS)])
      : AbortSignal.timeout(TIMEOUT_MS),
  });

const KIND_BY_MESSAGE: Record<string, RemoteErrorKind> = {
  project_too_large: 'too_large',
  account_full: 'full',
  garage_full: 'full',
  no_profile: 'no_profile',
  guardian_pending: 'guardian_pending',
  not_signed_in: 'auth',
};

export function createCloudClient(url: string, key: string): CloudClient {
  const supabase: SupabaseClient = createClient(url, key, {
    auth: {
      storage: sessionStore,
      storageKey: SESSION_KEY,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
    global: { fetch: withTimeout },
  });

  const rpc = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
    const { data: auth, error: authError } = await supabase.auth.getSession();
    if (authError && isAuthRetryableFetchError(authError)) throw new RemoteError('offline');
    if (!auth.session) throw new RemoteError('auth');
    return send<T>(name, args);
  };

  const send = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
    const { data, error, status } = await supabase.rpc(name, args);
    if (!error) return data as T;
    // status 0: o pedido nem chegou. 5xx e 429: o servidor não deu conta; tenta depois.
    if (status === 0 || status === 429 || status >= 500) throw new RemoteError('offline', error.message);
    const kind = KIND_BY_MESSAGE[error.message] ?? (status === 401 ? 'auth' : 'other');
    throw new RemoteError(kind, error.message);
  };

  const robotsOf = <T extends Kept>(kind: 'sumo' | 'lego'): RemoteRobots<T> => ({
    list: () => rpc(`list_${kind}_robots`),
    get: (id) => rpc(`get_${kind}_robot`, { p_id: id }),
    put: (robot, rev) => rpc(`put_${kind}_robot`, { p_id: robot.id, p_doc: robot, p_expected_rev: rev }),
    remove: (id, rev) => rpc(`delete_${kind}_robot`, { p_id: id, p_expected_rev: rev }),
  });

  return {
    sendCode: async (email) => {
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (!error) return;
      // 500 aqui é o serviço de e-mail recusando o envio; a internet da pessoa está boa.
      if (error.status === 500) {
        throw new Error('O laboratório não conseguiu enviar o e-mail com o código. Avise quem cuida do laboratório.');
      }
      if (isAuthRetryableFetchError(error)) throw new Error('Sem conexão com a nuvem. Tente de novo em instantes.');
      if (error.message.includes('invite_required')) {
        throw new Error('Este e-mail ainda não tem convite. Peça a quem cuida do laboratório.');
      }
      if (error.status === 429) throw new Error('Muitos pedidos seguidos. Espere um minuto e tente de novo.');
      throw new Error('Não foi possível enviar o código. Confira o e-mail e tente de novo.');
    },
    verifyCode: async (email, code) => {
      const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
      if (error && isAuthRetryableFetchError(error)) {
        throw new Error('Sem conexão com a nuvem. Tente de novo em instantes.');
      }
      if (error || !data.user) throw new Error('Código errado ou vencido. Confira ou peça outro.');
      return { id: data.user.id, email: data.user.email ?? email };
    },
    profile: () => rpc('my_profile'),
    call: rpc,
    view: (token) => send('view_project', { p_token: token }),
    recordUse: (visitor, area, device) => send('record_use', { p_visitor: visitor, p_area: area, p_device: device }),
    live: (topic, onMessage, onStatus) => {
      const channel = supabase.channel(topic, { config: { broadcast: { self: false, ack: false } } });
      let joined = false;
      channel
        .on('broadcast', { event: '*' }, ({ event, payload }) => onMessage(event, payload))
        .subscribe((status) => {
          joined = status === 'SUBSCRIBED';
          if (status !== 'CLOSED') onStatus(joined);
        });
      return {
        // Fora do canal a biblioteca mandaria por HTTP, uma a uma: melhor perder a mensagem
        send: (event, payload) => void (joined && channel.send({ type: 'broadcast', event, payload })),
        // Um instante para a última mensagem sair
        close: () => void setTimeout(() => void supabase.removeChannel(channel), 150),
      };
    },
    acceptTerms: (version, name, adult) => rpc('accept_terms', { p_terms_version: version, p_adult: adult, p_name: name }),
    signOut: async () => {
      await supabase.auth.signOut({ scope: 'local' });
      await supabase.auth.stopAutoRefresh();
    },
    deleteAccount: () => rpc('delete_my_account'),
    projects: {
      list: () => rpc('list_projects'),
      get: (id) => rpc('get_project', { p_id: id }),
      put: (doc, rev) => rpc('put_project', { p_id: doc.projectId, p_doc: doc, p_expected_rev: rev }),
      remove: (id, rev) => rpc('delete_project', { p_id: id, p_expected_rev: rev }),
    },
    robots: robotsOf('sumo'),
    legoRobots: robotsOf('lego'),
  };
}
