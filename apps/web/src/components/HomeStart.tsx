import { useState, useSyncExternalStore } from 'react';
import { ArrowRight, Check, Circle, X } from 'lucide-react';
import { ART } from '../art/index.js';
import { Mascot } from '../mascot/Mascot.js';
import { readCompletedMissions } from '../project/missions.js';
import { PROJECT_TEMPLATES } from '../project/templates.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { useLabStore, type WorkspaceTab } from '../store/useLabStore.js';
import { useUiStore, type HomePage } from '../store/useUiStore.js';
import { HomeScenes } from './HomeScenes.js';
import { Reveal } from './Reveal.js';
import { tourSeen } from './Tour.js';

/** Abre um modelo já no estúdio em que a pessoa quer trabalhar. */
async function openIn(templateId: string, tab: WorkspaceTab): Promise<void> {
  const template = PROJECT_TEMPLATES.find((t) => t.id === templateId);
  if (!template) return;
  await useProjectStore.getState().createFromTemplate(template);
  if (!useProjectStore.getState().homeOpen) useLabStore.getState().setWorkspaceTab(tab);
}
const goTo = (area: HomePage) => useUiStore.getState().setHomeArea(area);

const OPEN = {
  circuit: () => void openIn('training-blink', 'electronics'),
  part: () => void openIn('blank', 'cad'),
  track: () => void openIn('line-follower', 'arena'),
  sumo: () => useUiStore.getState().setDuelOpen(true),
  lego: () => void openIn('lego-spike', 'lego'),
  scenario: () => goTo('scenarios'),
  learn: () => goTo('learn'),
};

/** Quem já conhece não precisa rolar: tudo a um toque. */
const SHORTCUTS: [keyof typeof OPEN, string][] = [
  ['circuit', 'Circuito'],
  ['part', 'Peça em 3D'],
  ['track', 'Pista'],
  ['sumo', 'Sumô'],
  ['lego', 'EV3 e SPIKE'],
  ['scenario', 'Projetos reais'],
  ['learn', 'Aprender do zero'],
];
/** Conferido em tests/estudos-progresso.test.ts: o laboratório não carrega nada dos estudos. */
export const STUDIES_SIZE = { subjects: 41, lessons: 501 };
const STUDY_LINKS = [
  ['materias', 'Aulas'],
  ['simulado', 'Simulados'],
  ['codigo', 'Exercícios de código'],
  ['treino', 'Questões'],
] as const;

const H2 = 'text-[32px] sm:text-[48px] leading-[1.04] font-bold tracking-tight';

/** Um caminho dentro de um assunto: o nome, uma frase e a seta. */
function Way({ title, text, run, busy }: { title: string; text: string; run: () => void; busy: boolean }) {
  return (
    <button type="button" disabled={busy} onClick={run} className="group w-full py-4 flex items-center gap-4 text-left border-t border-line disabled:opacity-60">
      <span className="flex-1">
        <span className="block text-[18px] font-semibold group-hover:text-accent-ink">{title}</span>
        <span className="block mt-0.5 text-[15px] leading-snug text-ink-2">{text}</span>
      </span>
      <ArrowRight aria-hidden className="w-5 h-5 shrink-0 text-accent-ink transition-transform group-hover:translate-x-1" />
    </button>
  );
}

const ANSWERS = ['Fica aceso', 'Fica apagado', 'Pisca'];

/** Uma questão de verdade, para responder ali mesmo. */
function TryQuestion() {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div data-testid="try-question">
      <pre className="rounded-lg bg-[#0d1a2c] p-5 text-[14px] sm:text-[15px] leading-relaxed text-[#dbe8f7] overflow-x-auto">
        <code>{'int luz = 700;\n\nif (luz < 500) {\n  digitalWrite(LED, HIGH);\n} else {\n  digitalWrite(LED, LOW);\n}'}</code>
      </pre>
      <p className="mt-4 text-[16px] font-medium">O que acontece com o LED?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {ANSWERS.map((answer, i) => (
          <button
            key={answer}
            type="button"
            aria-pressed={picked === i}
            onClick={() => setPicked(i)}
            className={`min-h-11 px-4 rounded-full border text-[14px] ${picked === i ? (i === 1 ? 'border-ok bg-ok/15 text-ok-ink' : 'border-warn bg-warn/15 text-warn-ink') : 'border-line hover:bg-raised'}`}
          >
            {answer}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 min-h-[3em] text-[14px] leading-relaxed text-ink-2">
        {picked === null ? '' : picked === 1 ? 'Isso. 700 não é menor que 500, então o programa vai para o else e apaga o LED.' : 'Ainda não. Compare: 700 é menor que 500?'}
      </p>
    </div>
  );
}

const HIDDEN_KEY = 'lacor_first_steps_hidden';
const wasHidden = () => {
  try {
    return localStorage.getItem(HIDDEN_KEY) !== null;
  } catch {
    return false;
  }
};

/** Some sozinha quando tudo foi feito, ou quando a pessoa fecha. */
function FirstSteps() {
  const [hidden, setHidden] = useState(wasHidden);
  const hasProject = useProjectStore((s) => s.projects.length > 0);
  // Fechar o tutorial marca o passo na hora.
  useUiStore((s) => s.tourStep);
  const steps = [
    { label: 'Ver o tutorial', note: 'Uns dois minutos', done: tourSeen(), run: () => useUiStore.getState().setTourStep(0) },
    { label: 'Criar o primeiro projeto', note: 'Salvo sozinho', done: hasProject, run: () => void openIn('training-blink', 'electronics') },
    { label: 'Concluir uma missão', note: 'De 4 a 7 passos', done: readCompletedMissions().length > 0, run: () => goTo('training') },
  ];
  const count = steps.filter((s) => s.done).length;
  if (hidden || count === steps.length) return null;
  const next = steps.findIndex((s) => !s.done);
  return (
    <section data-testid="first-steps" aria-labelledby="primeiros" className="mt-6 p-4 rounded-lg bg-panel text-[13px]">
      <div className="flex items-center gap-3">
        <h2 id="primeiros" className="text-[14px] font-medium">
          Primeiros passos
        </h2>
        <span className="text-ink-2 tabular-nums">
          {count} de {steps.length}
        </span>
        <button
          type="button"
          aria-label="Esconder os primeiros passos"
          title="Esconder"
          className="ml-auto w-9 h-9 -my-2 rounded grid place-items-center text-ink-2 hover:bg-raised hover:text-ink"
          onClick={() => {
            setHidden(true);
            try {
              localStorage.setItem(HIDDEN_KEY, '1');
            } catch {
              // Sem armazenamento, volta na próxima visita.
            }
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <ol className="mt-3 grid sm:grid-cols-3 gap-2">
        {steps.map(({ label, note, done, run }, i) => (
          <li key={label}>
            <button
              type="button"
              disabled={done}
              onClick={run}
              className={`w-full min-h-14 px-3 py-2 rounded-md flex items-center gap-3 text-left ${
                done ? 'text-ink-2' : i === next ? 'bg-accent-solid text-white' : 'bg-raised hover:bg-raised/70'
              }`}
            >
              {done ? <Check className="w-5 h-5 shrink-0 text-ok-ink" /> : <Circle className="w-5 h-5 shrink-0" />}
              <span>
                <span className="block font-medium">{label}</span>
                <span className={`block text-[12px] ${done || i !== next ? 'text-ink-2' : 'text-white'}`}>{done ? 'Feito' : note}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

const WIDE = matchMedia('(min-width: 640px)');
const onWide = (changed: () => void) => {
  WIDE.addEventListener('change', changed);
  return () => WIDE.removeEventListener('change', changed);
};

/** Primeira página: a pessoa escolhe pelo que quer fazer, sem precisar conhecer os estúdios. */
export function HomeStart() {
  const busy = useProjectStore((s) => s.busy);
  const recent = useProjectStore((s) => s.projects.at(0));
  // A cena do robô é uma só: aparece em um dos dois lugares
  const wide = useSyncExternalStore(onWide, () => WIDE.matches);
  const name = useCloudStore((s) => (s.phase === 'ready' ? s.name : ''));
  return (
    <>
      <section className="night relative rounded-xl overflow-hidden text-white" data-testid="hero">
        {wide ? <Mascot x={0.56} y={0.02} far={7.9} className="night-text absolute! inset-0" /> : <Mascot x={0} y={0.02} far={7.9} className="h-[230px]" />}
        <div className="relative pointer-events-none p-6 sm:p-9 max-sm:pt-0 sm:min-h-[min(520px,58svh)] sm:max-w-[62%] flex flex-col justify-center items-start">
          {name && <p className="text-[15px] font-medium text-[#51d1ff]">Olá, {name}</p>}
          <h1 className="mt-1 text-[36px] sm:text-[58px] leading-[1.02] font-bold tracking-tight">O que vamos criar?</h1>
          <p className="mt-3 text-[15px] sm:text-[16px] text-[#b9c9dc]">Monte, programe e teste robôs direto no navegador.</p>
          <div className="mt-6 flex flex-wrap gap-3 pointer-events-auto text-[14px]">
            {recent && (
              <button type="button" data-testid="hero-continue" disabled={busy} onClick={() => void useProjectStore.getState().openProject(recent.projectId)} className="min-h-11 max-w-[320px] px-5 rounded-full bg-accent-solid hover:bg-accent-solid/85 text-white font-semibold flex items-center gap-2 disabled:opacity-60">
                <span className="truncate">Continuar {recent.name}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
            <button type="button" data-testid="hero-scenarios" onClick={() => goTo('scenarios')} className={`min-h-11 px-5 rounded-full font-semibold ${recent ? 'bg-white/10 hover:bg-white/20' : 'bg-accent-solid hover:bg-accent-solid/85 text-white'}`}>
              Ver projetos reais
            </button>
          </div>
        </div>
      </section>
      <nav aria-label="Ir direto para" data-testid="shortcuts" className="mt-4 flex [scrollbar-width:none]! max-sm:overflow-x-auto max-sm:-mx-4 max-sm:px-4 sm:flex-wrap gap-1 text-[14px]">
        {SHORTCUTS.map(([id, label]) => (
          <button key={id} type="button" data-testid={`goal-${id}`} disabled={busy} onClick={OPEN[id]} className="min-h-11 px-3.5 shrink-0 rounded-full text-ink-2 hover:bg-panel hover:text-ink disabled:opacity-60">
            {label}
          </button>
        ))}
        <a href="/estudos/" data-testid="goal-studies" className="min-h-11 px-3.5 shrink-0 rounded-full text-ink-2 hover:bg-panel hover:text-ink inline-flex items-center">
          Computação
        </a>
      </nav>
      <FirstSteps />

      <HomeScenes onEnter={OPEN.scenario} />

      <section aria-labelledby="criar" className="home-part grid lg:grid-cols-[1.25fr_1fr] items-center gap-x-14 gap-y-8">
        <Reveal from="left">
          <img src={ART.bancada} alt="" draggable={false} loading="lazy" width={1300} height={624} className="w-full h-auto" />
        </Reveal>
        <Reveal delay={120}>
          <h2 id="criar" className={H2}>
            Ligue os fios. Aperte simular.
          </h2>
          <p className="mt-4 mb-6 text-[16px] leading-relaxed text-ink-2">As peças têm medida, tensão e corrente reais. Se algo queimaria na bancada, aqui você fica sabendo antes.</p>
          <Way title="Montar um circuito" text="Arduino, LED e sensor já ligados." run={OPEN.circuit} busy={busy} />
          <Way title="Criar uma peça em 3D" text="Desenhe e exporte para imprimir." run={OPEN.part} busy={busy} />
        </Reveal>
      </section>

      <section aria-labelledby="competir" className="home-part">
        <div className="flex items-center justify-between gap-4 overflow-hidden">
          <Reveal from="left" className="w-[38%]">
            <img src={ART.sumoAzul} alt="" draggable={false} loading="lazy" width={730} height={505} className="w-full h-auto" />
          </Reveal>
          <Reveal from="right" className="w-[43%]">
            <img src={ART.sumoVermelho} alt="" draggable={false} loading="lazy" width={826} height={735} className="w-full h-auto" />
          </Reveal>
        </div>
        <Reveal className="mt-8 max-w-[640px] mx-auto text-center">
          <h2 id="competir" className={H2}>
            Quem empurra mais?
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-ink-2">Escolha motor, pneu, lâmina e estratégia. Depois enfrente a copa ou chame um amigo pelo celular.</p>
          <button type="button" data-testid="open-sumo" onClick={OPEN.sumo} className="mt-6 min-h-11 px-6 rounded-full bg-accent-solid hover:bg-accent-solid/85 text-white text-[14px] font-semibold">
            Lutar no sumô
          </button>
        </Reveal>
      </section>

      <section aria-labelledby="programar" className="home-part grid lg:grid-cols-2 items-center gap-x-14 gap-y-8">
        <Reveal from="right" className="lg:order-2">
          <img src={ART.spike} alt="" draggable={false} loading="lazy" width={900} height={645} className="w-full max-w-[520px] mx-auto h-auto" />
        </Reveal>
        <Reveal delay={120}>
          <h2 id="programar" className={H2}>
            O código anda na pista
          </h2>
          <p className="mt-4 mb-6 text-[16px] leading-relaxed text-ink-2">Escreva em blocos, Python ou C++ e veja o robô fazer o percurso.</p>
          <Way title="Programar EV3 ou SPIKE" text="Com blocos ou Python." run={OPEN.lego} busy={busy} />
          <Way title="Correr na pista" text="Um seguidor de linha pronto para melhorar." run={OPEN.track} busy={busy} />
        </Reveal>
      </section>

      <section aria-labelledby="estudar" className="home-part grid lg:grid-cols-2 items-center gap-x-14 gap-y-8 pb-10!">
        <Reveal>
          <h2 id="estudar" className={H2}>
            Aprenda enquanto faz
          </h2>
          <p className="mt-4 mb-6 text-[16px] leading-relaxed text-ink-2">
            Comece do zero em eletrônica ou siga o curso de computação: {STUDIES_SIZE.subjects} matérias e {STUDIES_SIZE.lessons} aulas, com a mesma conta.
          </p>
          <Way title="Aprender do zero" text="Aulas curtas, guia das peças e quiz." run={OPEN.learn} busy={busy} />
          <div className="py-4 border-y border-line">
            <a href="/estudos/" data-testid="open-studies" className="group flex items-center gap-4">
              <span className="flex-1 text-[18px] font-semibold group-hover:text-accent-ink">Estudar computação</span>
              <ArrowRight aria-hidden className="w-5 h-5 shrink-0 text-accent-ink transition-transform group-hover:translate-x-1" />
            </a>
            <p className="mt-1 flex flex-wrap gap-x-5 text-[15px]">
              {STUDY_LINKS.map(([page, label]) => (
                <a key={page} href={`/estudos/#/${page}`} className="min-h-10 inline-flex items-center text-accent-ink hover:underline underline-offset-4">
                  {label}
                </a>
              ))}
            </p>
          </div>
        </Reveal>
        <Reveal from="right" delay={120}>
          <TryQuestion />
        </Reveal>
      </section>
    </>
  );
}
