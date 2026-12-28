import { create } from 'zustand';
import { createCloudClient, type CloudClient, type CloudProfile } from '../cloud/client.js';
import { CLOUD_KEY, CLOUD_URL, cloudAvailable } from '../cloud/config.js';
import { RemoteError } from '../cloud/remoteError.js';
import { loadUser } from '../cloud/session.js';
import type { Question } from './bank/types.js';
import { EMPTY, NOTHING, hasPending, isDone, merge, today, withAnswer, type Certificate, type Day, type DoneKind, type Exam, type Pending, type Study } from './data.js';

interface Saved {
  device: string;
  study: Study;
  queue: Pending;
  /** Em viagem: se a internet cair, vai de novo com o mesmo número e o banco não conta duas vezes. */
  sent: (Pending & { batch: string }) | null;
  /** Erradas por revisar e vistas há pouco. */
  wrong: string[];
  seen: string[];
  /** Códigos escritos, por exercício e linguagem. */
  code: Record<string, string>;
  /** Anotações de cada aula, por matéria:número. */
  notes: Record<string, string>;
}

export const user = loadUser();
const KEY = `lacor_estudos_${user?.id ?? 'local'}`;
const fresh = (): Saved => ({ device: crypto.randomUUID(), study: EMPTY, queue: NOTHING, sent: null, wrong: [], seen: [], code: {}, notes: {} });
let memory: Saved | null = null;

function read(): Saved {
  try {
    const text = localStorage.getItem(KEY);
    if (text) return { ...fresh(), ...(JSON.parse(text) as Partial<Saved>) };
  } catch {
    // Armazenamento bloqueado ou estragado: usa o que está na memória
  }
  return (memory ??= fresh());
}
/** Outra aba pode ter gravado: sempre parte do que está guardado agora. */
function change(edit: (s: Saved) => Partial<Saved>): Saved {
  const old = read();
  const next = { ...old, ...edit(old) };
  memory = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Sem espaço, vale até recarregar
  }
  return next;
}

export type Sync = 'ok' | 'saving' | 'offline' | 'auth' | 'local';
interface State {
  study: Study;
  wrong: string[];
  seen: string[];
  code: Record<string, string>;
  notes: Record<string, string>;
  sync: Sync;
  ready: boolean;
  profile: CloudProfile | null;
}
const show = (s: Saved) => ({ study: merge(s.study, s.sent, s.queue), wrong: s.wrong, seen: s.seen, code: s.code, notes: s.notes });

export const useStudyStore = create<State>(() => ({ ...show(read()), sync: cloudAvailable ? 'saving' : 'local', ready: false, profile: null }));

let client: CloudClient | null = null;
export const api = (): CloudClient => (client ??= createCloudClient(CLOUD_URL, CLOUD_KEY));

let timer: ReturnType<typeof setTimeout> | undefined;
let wait = 3000;
const later = (ms: number) => {
  clearTimeout(timer);
  timer = setTimeout(() => void push(), ms);
};

async function sendAll(): Promise<void> {
  while (true) {
    const { sent, device } = change((s) => (!s.sent && hasPending(s.queue) ? { sent: { ...s.queue, batch: crypto.randomUUID() }, queue: NOTHING } : {}));
    if (!sent) return;
    try {
      const study = await api().call<Study>('save_study', { p: { device, ...sent } });
      useStudyStore.setState(show(change(() => ({ study, sent: null }))));
    } catch (e) {
      // Recusado pelo banco: insistir travaria tudo que vem depois
      if (e instanceof RemoteError && e.kind === 'other') useStudyStore.setState(show(change(() => ({ sent: null }))));
      throw e;
    }
  }
}

/** Manda o que falta; uma aba por vez. */
export async function push(): Promise<void> {
  if (!cloudAvailable || !user) return;
  clearTimeout(timer);
  useStudyStore.setState({ sync: 'saving' });
  try {
    await (navigator.locks ? navigator.locks.request(KEY, sendAll) : sendAll());
    wait = 3000;
    useStudyStore.setState({ sync: 'ok' });
  } catch (e) {
    const kind = e instanceof RemoteError ? e.kind : 'offline';
    useStudyStore.setState({ sync: kind === 'offline' || kind === 'other' ? 'offline' : 'auth' });
    if (kind === 'offline' || kind === 'other') later((wait = Math.min(wait * 2, 120_000)));
  }
}

function enqueue(edit: (q: Pending) => Pending, extra: (s: Saved) => Partial<Saved> = () => ({})): void {
  useStudyStore.setState(show(change((s) => ({ queue: edit(s.queue), ...extra(s) }))));
  if (cloudAvailable) later(3000);
}

export function answer(q: Question, hit: boolean): void {
  enqueue(
    (p) => withAnswer(p, q.subject, q.level, hit),
    (s) => ({
      wrong: hit ? s.wrong.filter((id) => id !== q.id) : [q.id, ...s.wrong.filter((id) => id !== q.id)].slice(0, 200),
      seen: [q.id, ...s.seen].slice(0, 400),
    }),
  );
}
export function finish(kind: DoneKind, item: string, score?: number): void {
  if (score === undefined && isDone(useStudyStore.getState().study, kind, item)) return;
  enqueue((p) => ({ ...p, done: [...p.done, { kind, item, ...(score !== undefined && { score }) }] }));
}
export const recordExam = (exam: Omit<Exam, 'at'>) => enqueue((p) => ({ ...p, exams: [...p.exams, exam] }));
export const saveCode = (key: string, text: string) => useStudyStore.setState({ code: change((s) => ({ code: { ...s.code, [key]: text } })).code });
export const saveNote = (item: string, text: string) => useStudyStore.setState({ notes: change((s) => ({ notes: { ...s.notes, [item]: text } })).notes });

export async function issue(track: string): Promise<Certificate> {
  await push();
  const certificate = await api().call<Certificate>('issue_certificate', { p_track: track });
  useStudyStore.setState(show(change((s) => ({ study: { ...s.study, certificates: [...s.study.certificates.filter((c) => c.track !== track), certificate] } }))));
  return certificate;
}

const CLAIMED = 'lacor_lab_claimed';
const json = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};
/**
 * O laboratório guarda no navegador o que foi feito nele. Em computador dividido, cada item fica
 * com a primeira conta que abriu os estudos depois de fazê-lo.
 */
export function importLab(): void {
  const me = user?.id ?? 'local';
  const claimed = (json(CLAIMED) ?? {}) as Record<string, string>;
  const found: Pending['done'] = [];
  const add = (kind: DoneKind, item: unknown, score?: number) => {
    if (typeof item !== 'string' || !/^[A-Za-z0-9:_.-]{1,80}$/.test(item)) return;
    const owner = (claimed[`${kind}:${item}`] ??= me);
    if (owner !== me) return;
    const old = useStudyStore.getState().study.done.find((d) => d.kind === kind && d.item === item);
    if (!old || (score ?? -1) > (old.score ?? -1)) found.push({ kind, item, ...(score !== undefined && { score }) });
  };
  const list = (key: string) => (Array.isArray(json(key)) ? (json(key) as unknown[]) : []);
  for (const id of list('lacor_challenges_done')) add('projeto', id);
  for (const id of list('lacor_missions_done')) add('missao', id);
  const quiz = json('lacor_study');
  if (quiz && typeof quiz === 'object') for (const [id, score] of Object.entries(quiz)) if (Number.isInteger(score) && (score as number) >= 0 && (score as number) <= 100) add('modulo', id, score as number);
  if (!found.length) return;
  try {
    localStorage.setItem(CLAIMED, JSON.stringify(claimed));
  } catch {
    // Sem armazenamento não há progresso para importar
  }
  enqueue((p) => ({ ...p, done: [...p.done, ...found] }));
}

let started = false;
export async function start(): Promise<void> {
  if (started) return;
  started = true;
  addEventListener('storage', (e: StorageEvent) => e.key === KEY && useStudyStore.setState(show(read())));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && hasPending(read().queue) && void push());
  addEventListener('online', () => void push());
  importLab();
  if (!cloudAvailable || !user) {
    useStudyStore.setState({ ready: true });
    return;
  }
  await push();
  const [study, profile] = await Promise.allSettled([api().call<Study>('my_study'), api().profile()]);
  if (study.status === 'fulfilled') useStudyStore.setState(show(change(() => ({ study: study.value }))));
  else useStudyStore.setState({ sync: study.reason instanceof RemoteError && study.reason.kind !== 'offline' ? 'auth' : 'offline' });
  useStudyStore.setState({ ready: true, ...(profile.status === 'fulfilled' && { profile: profile.value }) });
}

export { today, type Day };
