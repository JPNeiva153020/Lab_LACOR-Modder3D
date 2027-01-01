import { create } from 'zustand';
import { useProjectStore } from '../project/useProjectStore.js';
import { search, tipsOf } from './answer.js';
import type { AgentId, GuideContext, Topic } from './types.js';

export type GuideTurn =
  | { id: number; from: 'me'; text: string }
  /** Resposta em pistas: `shown` diz quantas a pessoa já pediu. */
  | { id: number; from: 'tips'; agent: AgentId; tips: string[]; shown: number }
  | { id: number; from: 'maybe'; topics: Topic[] }
  | { id: number; from: 'none'; text: string };

interface GuideState {
  agent: AgentId;
  /** A pessoa escolheu: o assistente não troca mais sozinho. */
  chosen: boolean;
  turns: GuideTurn[];
  /** Dúvidas que já saíram, para não oferecer de novo. */
  asked: ReadonlySet<string>;
  choose: (agent: AgentId) => void;
  /** Troca para o assistente do momento, se a pessoa não escolheu nenhum. */
  follow: (agent: AgentId) => void;
  ask: (topic: Topic, c: GuideContext) => void;
  write: (question: string, c: GuideContext) => void;
  more: (id: number) => void;
  /** Guarda uma pergunta do balão que a pessoa não quis. */
  skip: (topicId: string) => void;
  clear: () => void;
}

export const MAX_GUIDE_QUESTION = 300;
const MAX_TURNS = 60;
let nextId = 1;

export const useGuideStore = create<GuideState>((set, get) => {
  const add = (turns: GuideTurn[]) => set((s) => ({ turns: [...s.turns, ...turns].slice(-MAX_TURNS) }));
  return {
    agent: 'montagem',
    chosen: false,
    turns: [],
    asked: new Set(),
    choose: (agent) => set({ agent, chosen: true }),
    follow: (agent) => {
      if (!get().chosen && get().agent !== agent) set({ agent });
    },
    ask: (topic, c) => {
      set((s) => ({ agent: topic.agent, asked: new Set(s.asked).add(topic.id) }));
      add([{ id: nextId++, from: 'me', text: topic.ask }, { id: nextId++, from: 'tips', agent: topic.agent, tips: tipsOf(topic, c), shown: 1 }]);
    },
    write: (question, c) => {
      const text = question.trim().slice(0, MAX_GUIDE_QUESTION);
      if (!text) return;
      const found = search(text, get().agent, c);
      const mine: GuideTurn = { id: nextId++, from: 'me', text };
      if (found.kind === 'answer') {
        const { topic } = found;
        set((s) => ({ agent: topic.agent, asked: new Set(s.asked).add(topic.id) }));
        add([mine, { id: nextId++, from: 'tips', agent: topic.agent, tips: tipsOf(topic, c), shown: 1 }]);
      } else add([mine, found.kind === 'maybe' ? { id: nextId++, from: 'maybe', topics: found.topics } : { id: nextId++, from: 'none', text }]);
    },
    more: (id) => set((s) => ({ turns: s.turns.map((t) => (t.id === id && t.from === 'tips' ? { ...t, shown: Math.min(t.tips.length, t.shown + 1) } : t)) })),
    skip: (topicId) => set((s) => ({ asked: new Set(s.asked).add(topicId) })),
    clear: () => set({ turns: [], asked: new Set(), chosen: false }),
  };
});

// A conversa é sobre um projeto: abrir outro começa do zero
useProjectStore.subscribe((s, prev) => {
  if (s.currentId !== prev.currentId) useGuideStore.getState().clear();
});
