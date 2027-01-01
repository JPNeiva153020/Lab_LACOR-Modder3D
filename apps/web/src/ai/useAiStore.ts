import { create } from 'zustand';
import { agentOf } from '../guide/agents.js';
import { useGuideStore } from '../guide/useGuideStore.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { describeProject, instructionsFor } from './context.js';
import { snapshot } from './snapshot.js';
import { AiError, PROVIDERS, askAi, listModels, type ProviderId, type Turn } from './providers.js';

export interface ChatTurn extends Turn {
  id: number;
  notice?: string | null;
}

interface AiState {
  provider: ProviderId;
  /** Só na memória desta página: não vai para o disco, para o projeto nem para relatórios de erro. */
  key: string | null;
  models: string[];
  model: string;
  turns: ChatTurn[];
  busy: boolean;
  error: string | null;
  setProvider: (provider: ProviderId) => void;
  connect: (key: string) => Promise<void>;
  forgetKey: () => void;
  setModel: (model: string) => void;
  ask: (question: string) => Promise<void>;
  /** Sem chave: guarda a pergunta e a resposta que a pessoa trouxe da conversa dela. */
  pasteReply: (reply: string) => void;
  stop: () => void;
  clear: () => void;
}

/** Quantas falas anteriores acompanham a pergunta. O projeto vai só na última, sempre atual. */
const MAX_TURNS = 12;
export const MAX_QUESTION = 4000;
export const MAX_REPLY = 100_000;

/** As regras da aba e o papel do assistente escolhido. */
const rules = () => `${instructionsFor(useLabStore.getState().workspaceTab)}\n\n${agentOf(useGuideStore.getState().agent).role}`;
const withProject = (question: string) => `${describeProject(snapshot())}\n\n## Pergunta\n${question}`;

/** Tudo em um texto só, para colar na conversa da pessoa com a IA dela. */
export const promptToCopy = (question: string) =>
  `${rules()}\n\n${withProject(question || 'Analise este projeto e diga o que melhorar primeiro.')}`;

/** Chaves têm começo próprio: evita mandar a de um serviço para outro. */
export function keyProblem(provider: ProviderId, key: string): string | null {
  if (!/^[\x21-\x7e]{20,400}$/.test(key)) return 'A chave parece incompleta. Copie de novo, sem espaços.';
  const owner: ProviderId | null = key.startsWith('sk-ant-') ? 'claude' : key.startsWith('sk-') ? 'openai' : key.startsWith('AIza') ? 'gemini' : null;
  return owner && owner !== provider ? `Esta chave é do ${PROVIDERS[owner].name}. Troque a IA escolhida acima.` : null;
}

export function pickModel(provider: ProviderId, models: string[]): string {
  const { model } = PROVIDERS[provider];
  if (models.includes(model)) return model;
  return models.find((id) => /^gpt-\d+(\.\d+)?$/.test(id)) ?? models[0] ?? model;
}

let controller: AbortController | null = null;
let nextId = 1;
const DISCONNECTED = { key: null, models: [], model: '', error: null };

const wasStopped = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';
const wordsFor = (e: unknown) => (e instanceof AiError ? e.message : 'Algo deu errado ao falar com a IA. Tente de novo.');

export const useAiStore = create<AiState>((set, get) => ({
  provider: 'claude',
  ...DISCONNECTED,
  turns: [],
  busy: false,

  setProvider: (provider) => {
    if (provider === get().provider) return;
    get().stop();
    set({ provider, ...DISCONNECTED });
  },
  connect: async (typed) => {
    const { provider, busy } = get();
    const key = typed.trim();
    const problem = keyProblem(provider, key);
    if (problem) return set({ error: problem });
    if (busy) return;
    const mine = (controller = new AbortController());
    set({ busy: true, error: null });
    try {
      const models = await listModels(provider, key, mine.signal);
      if (controller !== mine) return;
      const model = pickModel(provider, models);
      set(model ? { key, models, model, busy: false } : { busy: false, error: 'Esta chave não tem nenhum modelo de conversa liberado.' });
    } catch (e) {
      if (controller === mine) set({ busy: false, error: wasStopped(e) ? null : wordsFor(e) });
    }
  },
  forgetKey: () => {
    get().stop();
    set(DISCONNECTED);
  },
  setModel: (model) => set({ model }),

  ask: async (text) => {
    const { provider, key, model, turns, busy } = get();
    const question = text.trim().slice(0, MAX_QUESTION);
    if (!key || busy || !question) return;
    const mine = (controller = new AbortController());
    const reply: ChatTurn = { id: nextId++, role: 'assistant', text: '' };
    // Uma fala sem resposta, de quando algo falhou, sai: as falas precisam se alternar
    const past = turns.at(-1)?.role === 'user' ? turns.slice(0, -1) : turns;
    const asked: ChatTurn[] = [...past, { id: nextId++, role: 'user', text: question }];
    set({ turns: [...asked, reply], busy: true, error: null });
    const patch = (change: Partial<ChatTurn>) => set((s) => ({ turns: s.turns.map((t) => (t.id === reply.id ? { ...t, ...change } : t)) }));
    const recent = past.slice(-MAX_TURNS);
    try {
      const { notice } = await askAi(provider, {
        key,
        model,
        system: rules(),
        turns: [...recent.map(({ role, text: said }) => ({ role, text: said })), { role: 'user', text: withProject(question) }],
        signal: mine.signal,
        onText: (delta) => {
          if (controller !== mine) return;
          reply.text = (reply.text + delta).slice(0, MAX_REPLY);
          patch({ text: reply.text });
        },
      });
      if (controller !== mine) return;
      patch({ notice: notice ?? (reply.text ? null : 'A IA não mandou nenhum texto.') });
    } catch (e) {
      if (controller !== mine) return;
      if (reply.text) patch({ notice: wasStopped(e) ? 'Você parou esta resposta.' : 'A resposta parou no meio.' });
      if (!wasStopped(e)) set({ error: wordsFor(e) });
    }
    set((s) => ({ busy: false, turns: s.turns.filter((t) => t.id !== reply.id || t.text || t.notice) }));
  },

  pasteReply: (text) => {
    const reply = text.replace(/\r\n/g, '\n').trim().slice(0, MAX_REPLY);
    if (reply && !get().busy) set((s) => ({ turns: [...s.turns, { id: nextId++, role: 'assistant', text: reply }], error: null }));
  },
  stop: () => {
    controller?.abort();
  },
  clear: () => {
    controller?.abort();
    controller = null;
    set({ turns: [], busy: false, error: null });
  },
}));

// A conversa é sobre um projeto: abrir outro começa do zero
useProjectStore.subscribe((s, prev) => {
  if (s.currentId !== prev.currentId) useAiStore.getState().clear();
});
