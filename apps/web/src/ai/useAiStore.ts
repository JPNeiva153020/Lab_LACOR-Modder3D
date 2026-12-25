import { compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { create } from 'zustand';
import { rewire } from '../lego/config.js';
import { captureFromStudios } from '../project/studioRegistry.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { describeProject, instructionsFor, type LabSnapshot } from './context.js';
import { AiError, PROVIDERS, askAi, listModels, type ProviderId, type Turn } from './providers.js';
import { checkBlock } from './replies.js';

export interface ChatTurn extends Turn {
  id: number;
  notice?: string | null;
}

/** Lembrança de uma sugestão usada, para desfazer enquanto nada mais mudou. */
interface Applied {
  turnId: number;
  index: number;
  undo: () => boolean;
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
  applied: Applied | null;
  setProvider: (provider: ProviderId) => void;
  connect: (key: string) => Promise<void>;
  forgetKey: () => void;
  setModel: (model: string) => void;
  ask: (question: string) => Promise<void>;
  /** Sem chave: guarda a pergunta e a resposta que a pessoa trouxe da conversa dela. */
  pasteReply: (reply: string) => void;
  stop: () => void;
  clear: () => void;
  apply: (turnId: number, index: number, block: { language: string; text: string }) => void;
  undoApplied: () => void;
}

/** Quantas falas anteriores acompanham a pergunta. O projeto vai só na última, sempre atual. */
const MAX_TURNS = 12;
export const MAX_QUESTION = 4000;
export const MAX_REPLY = 100_000;

export function snapshot(): LabSnapshot {
  const lab = useLabStore.getState();
  const { config, lastRun } = useLegoStore.getState();
  const { parts, wires } = lab.project.circuit;
  const compiled = lab.workspaceTab === 'electronics' || lab.workspaceTab === 'arena' ? compileArduinoSubsetToAvr(lab.firmwareCode) : null;
  return {
    tab: lab.workspaceTab,
    parts,
    wires,
    issues: lab.ercReport.issues,
    firmware: lab.firmwareCode,
    firmwareError: compiled && !compiled.ok ? compiled.error : undefined,
    lego: config,
    legoRun: lastRun,
    section: captureFromStudios()?.[lab.workspaceTab] ?? null,
  };
}

const withProject = (question: string) => `${describeProject(snapshot())}\n\n## Pergunta\n${question}`;

/** Tudo em um texto só, para colar na conversa da pessoa com a IA dela. */
export const promptToCopy = (question: string) =>
  `${instructionsFor(useLabStore.getState().workspaceTab)}\n\n${withProject(question || 'Analise este projeto e diga o que melhorar primeiro.')}`;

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
  applied: null,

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
        system: instructionsFor(useLabStore.getState().workspaceTab),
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
    set({ turns: [], busy: false, error: null, applied: null });
  },

  apply: (turnId, index, block) => {
    const lab = useLabStore.getState();
    const before = useLegoStore.getState().config;
    // Confere de novo: o projeto pode ter mudado desde que a resposta chegou
    const checked = checkBlock(block, before, lab.project.circuit);
    if (!checked) return;
    if (!checked.ok) return set({ error: checked.reason });
    const { suggestion } = checked;
    let undo: () => boolean;
    if (suggestion.kind === 'python' || suggestion.kind === 'lego') {
      const after = suggestion.kind === 'python' ? { ...before, code: suggestion.code, mode: 'python' as const } : rewire(before, suggestion.config);
      useLegoStore.getState().update(after);
      const done = useLegoStore.getState().config;
      undo = () => {
        if (useLegoStore.getState().config !== done) return false;
        useLegoStore.getState().update(before);
        return true;
      };
      lab.setWorkspaceTab('lego');
    } else if (suggestion.kind === 'firmware') {
      const code = lab.firmwareCode;
      lab.setFirmwareCode(suggestion.code);
      lab.setDrawerOpen(true);
      lab.setWorkspaceTab('electronics');
      const owner = lab.activeMcuPartId;
      undo = () => {
        const now = useLabStore.getState();
        if (now.firmwareCode !== suggestion.code || now.activeMcuPartId !== owner) return false;
        now.setFirmwareCode(code);
        return true;
      };
    } else {
      lab.addCircuit(suggestion.parts, suggestion.wires);
      lab.setWorkspaceTab('electronics');
      const done = useLabStore.getState().project.circuit;
      undo = () => {
        if (useLabStore.getState().project.circuit !== done) return false;
        useLabStore.getState().undo();
        return true;
      };
    }
    set({ applied: { turnId, index, undo }, error: null });
  },
  undoApplied: () => {
    const undone = get().applied?.undo();
    set({ applied: null, error: undone === false ? 'O projeto mudou depois da sugestão. Use o desfazer da própria aba.' : null });
  },
}));

// A conversa é sobre um projeto: abrir outro começa do zero
useProjectStore.subscribe((s, prev) => {
  if (s.currentId !== prev.currentId) useAiStore.getState().clear();
});
