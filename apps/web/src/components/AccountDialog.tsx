import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { Wards } from './Wards.js';

const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const DANGER = 'min-h-9 px-3 rounded text-danger-ink bg-danger/15 hover:bg-danger/25 disabled:opacity-60';
const FIELD = 'w-full h-9 px-2.5 rounded bg-input border border-line text-[13px]';

/** O que a conta guarda. Mudou o texto, muda TERMS_VERSION (cloud/config.ts). */
function Privacy() {
  return (
    <ul className="list-disc pl-4 space-y-1 text-ink-2">
      <li>Guardamos seu e-mail, seu nome, seus projetos, seus robôs de sumô, EV3 e SPIKE, suas turmas e a data em que você aceitou este texto.</li>
      <li>Tudo fica em São Paulo, no serviço Supabase, que também registra data e endereço IP das entradas.</li>
      <li>Só você vê seus projetos e robôs. Um projeto só aparece para outra pessoa se você compartilhar com a equipe ou por link.</li>
      <li>Quem tem menos de 17 anos só usa a conta com autorização do responsável, que pode ver, baixar, pausar ou apagar tudo.</li>
      <li>Quem cuida da sua instituição vê seu e-mail, seu nome, suas turmas e, se houver, o e-mail do responsável. Não vê seus projetos, e só vê suas entregas se assumir a sua turma.</li>
      <li>O professor da turma vê seu nome e o que você entregar. Os colegas de turma não veem.</li>
      <li>
        Na área Estudos, guardamos quantas questões você respondeu e acertou por dia e matéria, as aulas, os exercícios, os simulados e os
        certificados. O professor da sua turma e quem administra o laboratório veem esses resultados.
      </li>
      <li>Também guardamos o curso que você escolheu, seu plano de estudo, suas anotações e as questões da sua revisão. O professor não vê nada disso.</li>
      <li>Quem recebe o código de um certificado seu e tem conta no laboratório vê seu nome, o curso e a data.</li>
      <li>Guardamos até 20 versões anteriores de cada projeto. O que você exclui fica 30 dias na lixeira, e depois some.</li>
      <li>No duelo pela internet, o outro lado recebe seu nome, o robô com as peças e o programa compilado, nunca o código.</li>
      <li>Na corrida pela internet, a outra equipe recebe seu nome, a montagem do robô e o caminho que ele fez, nunca o programa.</li>
      <li>
        Quem participa de um desafio mostra aos outros participantes o nome, o nome do robô e o resultado. Quem organiza pode abrir o robô
        com o programa para conferir. Seu nome e seus pontos aparecem na tabela da liga para quem tem conta.
      </li>
      <li>
        O laboratório está em fase de testes: contamos os dias e minutos em que você usa cada área e o tipo de aparelho, para saber o que
        melhorar. Isso some depois de 90 dias, e você pode desligar no fim da tela inicial.
      </li>
      <li>Quem administra o laboratório vê seu nome, seu e-mail, seu tempo de uso e quantos projetos você tem. O banco dá a essa equipe acesso técnico para manutenção.</li>
      <li>Não há anúncios, e seus dados não são vendidos nem usados para propaganda.</li>
      <li>Você pode baixar tudo ou apagar a conta quando quiser, nesta mesma janela.</li>
      <li>Este é um piloto: mantenha uma cópia em arquivo do que for importante.</li>
    </ul>
  );
}

function SignIn({ label = 'E-mail do convite' }: { label?: string }) {
  const { sendCode, busy } = useCloudStore();
  const [email, setEmail] = useState('');
  const [own, setOwn] = useState(false);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void sendCode(email, own);
      }}
    >
      <label className="block space-y-1">
        <span>{label}</span>
        <input type="email" name="email" required placeholder="nome@escola.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD} />
      </label>
      <label className="flex gap-2">
        <input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} />
        <span>
          Este computador é só meu
          <span className="block text-ink-2">Sem marcar, a entrada termina quando você fechar a aba.</span>
        </span>
      </label>
      <button type="submit" disabled={busy} className={PRIMARY}>
        {busy ? 'Enviando…' : 'Receber código'}
      </button>
    </form>
  );
}

function Code() {
  const { email, verifyCode, restart, busy } = useCloudStore();
  const [code, setCode] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void verifyCode(code);
  };
  return (
    <form className="space-y-3" onSubmit={submit}>
      <label className="block space-y-1">
        <span>Código de 6 números enviado para {email}</span>
        <input
          autoFocus
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,8}"
          title="6 números"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className={`${FIELD} tabular-nums tracking-widest`}
        />
      </label>
      <p className="text-ink-2">Não chegou em um minuto? Veja a caixa de spam. Nunca passe o código para ninguém.</p>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={PRIMARY}>
          {busy ? 'Conferindo…' : 'Entrar'}
        </button>
        <button type="button" onClick={restart} className={PLAIN}>
          Usar outro e-mail
        </button>
      </div>
    </form>
  );
}

function Terms() {
  const { acceptTerms, restart, busy, invite } = useCloudStore();
  const [name, setName] = useState(useCloudStore.getState().name);
  if (!invite) {
    return (
      <div className="space-y-3">
        <p className="text-ink-2">Lendo o convite…</p>
        <button type="button" onClick={restart} className={PLAIN}>
          Cancelar
        </button>
      </div>
    );
  }
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void acceptTerms(name);
      }}
    >
      {invite.institutions.length > 0 && <p>Quem convidou você: {invite.institutions.join(', ')}.</p>}
      <h3 className="font-medium">O que a conta guarda</h3>
      <Privacy />
      <label className="block space-y-1">
        <span>Nome que o professor e a equipe vão ver</span>
        <input required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
      </label>
      {invite.guardian ? (
        <p data-testid="needs-guardian">
          Sua conta começa a funcionar quando <strong className="font-medium">{invite.guardian}</strong>, seu responsável,
          entrar neste site com esse e-mail e autorizar.
        </p>
      ) : (
        <label className="flex gap-2">
          <input type="checkbox" required />
          <span>
            Tenho 17 anos ou mais
            <span className="block text-ink-2">
              Se você é mais novo, pare aqui e peça a quem convidou para incluir o e-mail do seu responsável.
            </span>
          </span>
        </label>
      )}
      <label className="flex gap-2">
        <input type="checkbox" required />
        <span>Li e aceito</span>
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={PRIMARY}>
          Continuar
        </button>
        <button type="button" onClick={restart} className={PLAIN}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function DeleteAccount({ children }: { children: ReactNode }) {
  const { busy, deleteAccount } = useCloudStore();
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  if (!deleting) {
    return (
      <button type="button" onClick={() => setDeleting(true)} className={DANGER}>
        Apagar minha conta
      </button>
    );
  }
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        void deleteAccount();
      }}
    >
      <p>{children}</p>
      <label className="block space-y-1">
        <span>Escreva APAGAR para confirmar</span>
        <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} className={FIELD} />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy || typed.trim().toUpperCase() !== 'APAGAR'} className={DANGER}>
          Apagar de vez
        </button>
        <button type="button" onClick={() => setDeleting(false)} className={PLAIN}>
          Manter a conta
        </button>
      </div>
    </form>
  );
}

function Waiting() {
  const { email, profile, busy, recheck, signOut } = useCloudStore();
  return (
    <div className="space-y-4">
      <p>
        A conta <strong className="font-medium">{email}</strong> está pronta, mas ainda não pode ser usada.
      </p>
      <p>
        Peça ao seu responsável{profile?.guardian && <> ({profile.guardian})</>} para entrar neste site com o e-mail dele e abrir
        Minha conta. O convite dele já foi feito.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void recheck()} className={PRIMARY}>
          Verificar de novo
        </button>
        <button type="button" disabled={busy} onClick={() => void signOut(true)} className={PLAIN}>
          Sair
        </button>
      </div>
      <DeleteAccount>A conta some de vez. Os projetos deste computador ficam aqui.</DeleteAccount>
    </div>
  );
}

function Account() {
  const { email, name, acceptTerms, sync, busy, syncNow, uploadLocal, signOut, exportData, profile } = useCloudStore();
  const projects = useProjectStore((s) => s.projects);
  const cloud = useProjectStore((s) => s.cloud);
  const localOnly = projects.filter((p) => !cloud[p.projectId]).map((p) => p.projectId);
  const [left, setLeft] = useState(0);
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  return (
    <div className="space-y-4">
      {(profile?.wards ?? 0) > 0 && <Wards />}
      <p>
        Você entrou como <strong className="font-medium">{email}</strong>.
      </p>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void acceptTerms(draft);
        }}
      >
        <label className="flex-1 space-y-1">
          <span>Nome que o professor e a equipe veem</span>
          <input required minLength={2} maxLength={60} value={draft} onChange={(e) => setDraft(e.target.value)} className={FIELD} />
        </label>
        <button type="submit" disabled={busy || draft.trim() === name} className={PLAIN}>
          Salvar
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={sync === 'syncing'} onClick={() => void syncNow()} className={PLAIN}>
          {sync === 'syncing' ? 'Sincronizando…' : 'Sincronizar agora'}
        </button>
        <button type="button" disabled={busy} onClick={() => void signOut().then(setLeft)} className={PLAIN}>
          Sair
        </button>
      </div>
      {left > 0 ? (
        <div role="alert" className="space-y-2">
          <p className="text-warn-ink">
            {left === 1 ? 'Uma mudança ainda não chegou' : `${left} mudanças ainda não chegaram`} à nuvem.
          </p>
          <button type="button" disabled={busy} onClick={() => void signOut(true)} className={PLAIN}>
            Sair e deixar o que falta neste computador
          </button>
        </div>
      ) : (
        <p className="text-ink-2">Ao sair, os projetos e robôs da conta saem deste computador e continuam na nuvem.</p>
      )}
      {localOnly.length > 0 && (
        <div className="space-y-2 border-t border-line pt-3">
          <p>
            {localOnly.length === 1 ? 'Há 1 projeto' : `Há ${localOnly.length} projetos`} só neste computador. Se
            forem seus, guarde na conta.
          </p>
          <button type="button" data-testid="upload-local" disabled={busy} onClick={() => void uploadLocal(localOnly)} className={PLAIN}>
            Guardar na conta
          </button>
        </div>
      )}
      <div className="space-y-2 border-t border-line pt-3">
        <h3 className="font-medium">Seus dados</h3>
        <Privacy />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void exportData()} className={PLAIN}>
            Baixar meus dados
          </button>
          <DeleteAccount>
            A conta, os robôs guardados, as corridas e os pontos, os projetos na nuvem com suas versões e a lixeira, as entregas e as turmas que você criou somem de vez.
            Turmas de instituição passam para quem cuida dela. Projetos seus somem também para a equipe. Os que estão neste
            computador ficam aqui, visíveis para quem usar este navegador.
          </DeleteAccount>
        </div>
      </div>
    </div>
  );
}

const TITLES = { signed_out: 'Entrar', code: 'Confira seu e-mail', terms: 'Antes de começar', waiting: 'Falta a autorização', ready: 'Minha conta' };
const BODIES: Record<keyof typeof TITLES, (props: { label?: string }) => ReactNode> = { signed_out: SignIn, code: Code, terms: Terms, waiting: Waiting, ready: Account };

function Step({ label }: { label?: string }) {
  const phase = useCloudStore((s) => s.phase);
  const message = useCloudStore((s) => s.message);
  const Body = BODIES[phase];
  return (
    <>
      {message && (
        <p role="alert" className="text-warn-ink">
          {message}
        </p>
      )}
      <Body label={label} />
    </>
  );
}

/** Os passos da entrada na própria página, para quem ainda está do lado de fora. */
export function AccountSteps({ title, label }: { title: string; label: string }) {
  const phase = useCloudStore((s) => s.phase);
  const heading = phase === 'signed_out' ? title : TITLES[phase];
  return (
    <section aria-label={heading} className="space-y-3">
      <h2>{heading}</h2>
      <Step label={label} />
    </section>
  );
}

export function AccountDialog() {
  const phase = useCloudStore((s) => s.phase);
  const close = () => useCloudStore.getState().setDialogOpen(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const before = document.activeElement;
    rootRef.current?.focus();
    return () => (before instanceof HTMLElement ? before.focus() : undefined);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={rootRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={TITLES[phase]}
        data-testid="account-dialog"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') close();
        }}
        className="w-full max-w-[440px] max-h-full overflow-y-auto bg-panel border border-line rounded-lg text-[13px] text-ink focus:outline-none"
      >
        <div className="flex items-center p-3 border-b border-line">
          <h2 className="text-[14px] font-medium mr-auto">{TITLES[phase]}</h2>
          <button type="button" aria-label="Fechar" onClick={close} className="w-8 h-8 grid place-items-center rounded hover:bg-raised">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          <Step />
        </div>
      </div>
    </div>
  );
}
