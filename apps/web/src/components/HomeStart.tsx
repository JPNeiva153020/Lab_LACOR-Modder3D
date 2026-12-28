import { useState } from 'react';
import { Blocks, Box, Check, BookOpen, CircuitBoard, Circle, LibraryBig, MapPinHouse, Route, Swords, X, type LucideIcon } from 'lucide-react';
import { readCompletedMissions } from '../project/missions.js';
import { PROJECT_TEMPLATES } from '../project/templates.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { useLabStore, type WorkspaceTab } from '../store/useLabStore.js';
import { useUiStore, type HomePage } from '../store/useUiStore.js';
import { tourSeen } from './Tour.js';

/** Abre um modelo já no estúdio em que a pessoa quer trabalhar. */
async function openIn(templateId: string, tab: WorkspaceTab): Promise<void> {
  const template = PROJECT_TEMPLATES.find((t) => t.id === templateId);
  if (!template) return;
  await useProjectStore.getState().createFromTemplate(template);
  if (!useProjectStore.getState().homeOpen) useLabStore.getState().setWorkspaceTab(tab);
}
const goTo = (area: HomePage) => useUiStore.getState().setHomeArea(area);

const GOALS: { id: string; icon: LucideIcon; title: string; text: string; run: () => void }[] = [
  {
    id: 'scenario',
    icon: MapPinHouse,
    title: 'Resolver um problema real',
    text: 'Entre em uma casa, fazenda, hospital, cidade ou fábrica em 3D, monte e programe.',
    run: () => goTo('scenarios'),
  },
  {
    id: 'learn',
    icon: BookOpen,
    title: 'Aprender do zero',
    text: 'Aulas curtas em módulos, guia de cada peça e um quiz no fim.',
    run: () => goTo('learn'),
  },
  {
    id: 'circuit',
    icon: CircuitBoard,
    title: 'Montar um circuito',
    text: 'Arduino, LED e sensor já ligados. Mude o código e simule.',
    run: () => void openIn('training-blink', 'electronics'),
  },
  {
    id: 'part',
    icon: Box,
    title: 'Criar uma peça em 3D',
    text: 'Desenhe um chassi ou suporte e exporte para imprimir.',
    run: () => void openIn('blank', 'cad'),
  },
  {
    id: 'track',
    icon: Route,
    title: 'Correr na pista',
    text: 'Um seguidor de linha pronto, com o seu código no comando.',
    run: () => void openIn('line-follower', 'arena'),
  },
  {
    id: 'sumo',
    icon: Swords,
    title: 'Lutar no sumô',
    text: 'Dois robôs no dojô: contra um amigo ou neste computador.',
    run: () => useUiStore.getState().setDuelOpen(true),
  },
  {
    id: 'lego',
    icon: Blocks,
    title: 'Programar EV3 ou SPIKE',
    text: 'Monte o caminho do robô com blocos ou Python.',
    run: () => void openIn('lego-spike', 'lego'),
  },
];
/** Conferido em tests/estudos-progresso.test.ts: o laboratório não carrega nada dos estudos. */
export const STUDIES_SIZE = { subjects: 27, lessons: 276 };
const STUDY_LINKS = [
  ['materias', 'Aulas'],
  ['simulado', 'Simulados'],
  ['codigo', 'Exercícios de código'],
  ['treino', 'Questões'],
] as const;

/** A porta para os estudos: outro sistema, com a mesma conta. */
function StudiesDoor() {
  return (
    <li className="lg:col-span-2 p-4 rounded-lg bg-accent/15 flex items-start gap-3.5" data-testid="goal-studies">
      <span className="w-11 h-11 shrink-0 rounded-md grid place-items-center bg-accent-solid text-white">
        <LibraryBig className="w-[22px] h-[22px]" />
      </span>
      <div className="min-w-0">
        <h2 className="text-[14px] font-medium">Estudar computação</h2>
        <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
          Um curso completo à parte, com a mesma conta: {STUDIES_SIZE.subjects} matérias da faculdade e {STUDIES_SIZE.lessons} aulas.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
          <a href="/estudos/" data-testid="open-studies" className="min-h-9 px-4 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white font-medium inline-flex items-center">
            Abrir os estudos
          </a>
          {STUDY_LINKS.map(([page, label]) => (
            <a key={page} href={`/estudos/#/${page}`} className="min-h-9 inline-flex items-center text-accent-ink hover:underline underline-offset-4">
              {label}
            </a>
          ))}
        </div>
      </div>
    </li>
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
    <section data-testid="first-steps" aria-labelledby="primeiros" className="mt-8 p-4 rounded-lg bg-panel text-[13px]">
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

/** Primeira página: a pessoa escolhe pelo que quer fazer, sem precisar conhecer os estúdios. */
export function HomeStart() {
  const busy = useProjectStore((s) => s.busy);
  const name = useCloudStore((s) => (s.phase === 'ready' ? s.name : ''));
  return (
    <>
      <h1 className="text-[22px] font-semibold tracking-tight">{name ? `Olá, ${name}. O que vamos criar?` : 'O que vamos criar?'}</h1>
      <p className="mt-1 text-[14px] text-ink-2">Escolha um objetivo. O projeto abre pronto para você mudar.</p>
      <ul className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {GOALS.map(({ id, icon: Icon, title, text, run }) => (
          <li key={id}>
            <button
              type="button"
              data-testid={`goal-${id}`}
              disabled={busy}
              onClick={run}
              className="group w-full h-full p-4 rounded-lg bg-panel hover:bg-raised text-left flex items-start gap-3.5 disabled:opacity-60"
            >
              <span className="w-11 h-11 shrink-0 rounded-md grid place-items-center bg-accent/15 text-accent-ink group-hover:bg-accent-solid group-hover:text-white">
                <Icon className="w-[22px] h-[22px]" />
              </span>
              <span>
                <span className="block text-[14px] font-medium">{title}</span>
                <span className="block mt-0.5 text-[13px] leading-snug text-ink-2">{text}</span>
              </span>
            </button>
          </li>
        ))}
        <StudiesDoor />
      </ul>
      <FirstSteps />
    </>
  );
}
