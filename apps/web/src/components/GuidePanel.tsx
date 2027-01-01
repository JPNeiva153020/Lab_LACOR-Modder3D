import { useEffect, useRef, useState } from 'react';
import { ArrowUp, CircuitBoard, Code2, ExternalLink, Flag, LifeBuoy, Lightbulb, Trash2, Users, Wrench, X, type LucideIcon } from 'lucide-react';
import { usePrefs } from '../store/prefs.js';
import { AgentIcon } from './AgentIcon.js';
import { AGENTS, agentOf } from '../guide/agents.js';
import { suggest } from '../guide/answer.js';
import type { AgentId, Topic } from '../guide/types.js';
import { agentNow, useGuideContext } from '../guide/useGuideContext.js';
import { MAX_GUIDE_QUESTION, useGuideStore, type GuideTurn } from '../guide/useGuideStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { AiPanel } from './AiPanel.js';

const ICONS: Record<AgentId, LucideIcon> = { montagem: Wrench, programacao: Code2, eletronica: CircuitBoard, estrategia: Flag, equipe: Users, duvidas: LifeBuoy };
const iconButton = 'w-8 h-8 grid place-items-center rounded enabled:hover:bg-raised disabled:opacity-35';

function Bubble({ agent, children }: { agent: AgentId; children: React.ReactNode }) {
  const Icon = ICONS[agent];
  return (
    <div className="guide-pop flex gap-2 items-start">
      <span aria-hidden="true" className="w-7 h-7 shrink-0 rounded-full grid place-items-center bg-accent/15 text-accent-ink">
        <Icon className="w-4 h-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">{children}</div>
    </div>
  );
}

function Questions({ topics, onAsk }: { topics: Topic[]; onAsk: (topic: Topic) => void }) {
  return (
    <ul className="space-y-1.5">
      {topics.map((topic) => (
        <li key={topic.id}>
          <button
            type="button"
            data-testid="guide-question"
            onClick={() => onAsk(topic)}
            className="w-full min-h-9 text-left rounded-lg border border-line px-3 py-2 leading-snug break-words hover:border-accent hover:bg-raised"
          >
            {topic.ask}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Tips({ turn }: { turn: Extract<GuideTurn, { from: 'tips' }> }) {
  const left = turn.tips.length - turn.shown;
  return (
    <Bubble agent={turn.agent}>
      <ol className="space-y-2">
        {turn.tips.slice(0, turn.shown).map((tip, i) => (
          <li key={i} className="guide-pop rounded-lg bg-raised px-3 py-2 leading-relaxed break-words">
            {tip}
          </li>
        ))}
      </ol>
      {left > 0 && (
        <button
          type="button"
          data-testid="guide-more"
          onClick={() => useGuideStore.getState().more(turn.id)}
          className="min-h-8 px-3 rounded-full border border-accent text-accent-ink hover:bg-accent/10 flex items-center gap-1.5"
        >
          <Lightbulb className="w-3.5 h-3.5" /> {left > 1 ? 'Mais uma pista' : 'Mostre como fazer'}
        </button>
      )}
    </Bubble>
  );
}

export function GuidePanel() {
  const { agent, turns, asked } = useGuideStore();
  const { choose, ask, write, clear, follow } = useGuideStore.getState();
  const assistant = usePrefs((s) => s.assistant);
  const context = useGuideContext(350);
  const [text, setText] = useState('');
  const [outside, setOutside] = useState<string | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const now = agentNow(context);
  useEffect(() => follow(now), [now]);

  const last = turns.at(-1);
  const grown = last?.from === 'tips' ? last.shown : 0;
  useEffect(() => {
    const el = list.current;
    if (el && turns.length > 0) el.scrollTop = el.scrollHeight;
  }, [last?.id, grown]);

  const me = agentOf(agent);
  const open = suggest(agent, context, asked, turns.length === 0 ? 5 : 3);
  return (
    <aside
      aria-label="Assistentes"
      data-testid="guide-panel"
      className="w-[360px] max-[900px]:absolute max-[900px]:inset-0 max-[900px]:w-full z-40 shrink-0 flex flex-col min-h-0 bg-panel border-l border-line text-[13px] text-ink"
    >
      <div className="h-10 shrink-0 flex items-center gap-0.5 pl-3 pr-1 border-b border-line">
        <h2 className="font-medium mr-auto">Assistentes</h2>
        <button type="button" aria-label="Limpar conversa" title="Limpar conversa" disabled={turns.length === 0} onClick={clear} className={iconButton}>
          <Trash2 className="w-4 h-4" />
        </button>
        <button type="button" data-testid="guide-close" aria-label="Fechar assistentes" title="Fechar assistentes" onClick={() => useUiStore.getState().setAiOpen(false)} className={iconButton}>
          <X className="w-4 h-4" />
        </button>
      </div>
      {outside !== null ? (
        <AiPanel first={outside} onBack={() => setOutside(null)} />
      ) : (
        <>
          <div role="group" aria-label="Com quem falar" className="shrink-0 grid grid-cols-3 gap-1 p-2 border-b border-line">
            {AGENTS.map(({ id, name, does }) => {
              const Icon = ICONS[id];
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`guide-agent-${id}`}
                  aria-pressed={agent === id}
                  title={does}
                  onClick={() => choose(id)}
                  className={`h-12 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11.5px] ${agent === id ? 'bg-accent/15 text-ink font-medium' : 'text-ink-2 hover:bg-raised hover:text-ink'}`}
                >
                  <Icon className={`w-4 h-4 ${agent === id ? 'text-accent-ink' : ''}`} />
                  {name}
                </button>
              );
            })}
          </div>

          <div ref={list} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4 select-text">
            <div className="flex items-end gap-2">
              <span className="w-9 h-9 rounded-full bg-accent/15 text-accent-ink grid place-items-center shrink-0">
                <AgentIcon className="w-5 h-5" />
              </span>
              <p data-testid="guide-hello" className="rounded-lg rounded-bl-none bg-raised px-3 py-2 leading-relaxed">
                {me.hello(context)}
              </p>
            </div>
            <div aria-live="polite" className="space-y-4 empty:hidden">
              {turns.map((turn) => {
                if (turn.from === 'me') return <p key={turn.id} className="guide-pop ml-10 w-fit max-w-full rounded-lg rounded-br-none bg-accent/15 px-3 py-2 leading-snug break-words justify-self-end">{turn.text}</p>;
                if (turn.from === 'tips') return <Tips key={turn.id} turn={turn} />;
                return (
                  <Bubble key={turn.id} agent={agent}>
                    {turn.from === 'maybe' ? (
                      <>
                        <p>Você quis dizer uma destas?</p>
                        <Questions topics={turn.topics} onAsk={(t) => ask(t, context)} />
                      </>
                    ) : (
                      <p data-testid="guide-none">Essa eu ainda não sei. Tente dizer o que você vê acontecer, como “ele cai na subida”. Se preferir, leve a pergunta para outra IA, no fim deste painel.</p>
                    )}
                  </Bubble>
                );
              })}
            </div>
            {open.length > 0 && (
              <div className="space-y-2">
                <p className="text-[12px] text-ink-2">{turns.length === 0 ? 'Toque no que você quer saber' : 'Você também pode perguntar'}</p>
                <Questions topics={open} onAsk={(t) => ask(t, context)} />
              </div>
            )}
          </div>

          <form
            className="shrink-0 p-2 border-t border-line space-y-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              write(text, context);
              setText('');
            }}
          >
            <div className="flex gap-1.5">
              <input
                aria-label="Escreva a sua dúvida"
                data-testid="guide-text"
                value={text}
                maxLength={MAX_GUIDE_QUESTION}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ou escreva do seu jeito"
                className="flex-1 min-w-0 h-9 rounded-full bg-input border border-line px-3.5 text-ink placeholder:text-ink-3"
              />
              <button type="submit" data-testid="guide-send" aria-label="Perguntar" disabled={!text.trim()} className="w-9 h-9 shrink-0 rounded-full grid place-items-center bg-accent-solid text-white hover:bg-accent-solid/85 disabled:opacity-40">
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 px-1 text-[11.5px] text-ink-2">
              <span>Eu oriento. Quem monta é você.</span>
              <button
                type="button"
                data-testid="guide-outside"
                onClick={() => {
                  const mine = [...turns].reverse().find((t) => t.from === 'me');
                  setOutside(mine?.from === 'me' ? mine.text : '');
                }}
                className="min-h-7 flex items-center gap-1 underline underline-offset-2 hover:text-ink"
              >
                Levar para outra IA <ExternalLink className="w-3 h-3" />
              </button>
            </div>
            <label className="flex items-center gap-2 min-h-7 px-1 text-[11.5px] text-ink-2 cursor-pointer hover:text-ink">
              <input type="checkbox" data-testid="guide-keep" checked={assistant} onChange={(e) => usePrefs.getState().set({ assistant: e.target.checked })} />
              {assistant ? 'Deixar o ícone na barra de cima' : 'Ícone retirado. Para me chamar: Ctrl+K e “Assistentes”'}
            </label>
          </form>
        </>
      )}
    </aside>
  );
}
