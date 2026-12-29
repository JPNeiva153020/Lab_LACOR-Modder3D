import { useState, useSyncExternalStore } from 'react';
import { ArrowRight, ArrowUpRight, Check, Circle, X } from 'lucide-react';
import { ART } from '../art/index.js';
import { Mascot } from '../mascot/Mascot.js';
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

const GOALS: { id: string; art: string; title: string; text: string; run: () => void }[] = [
  {
    id: 'scenario',
    art: ART.projetos,
    title: 'Resolver um problema real',
    text: 'Entre em uma casa, fazenda, hospital, cidade ou fábrica em 3D, monte e programe.',
    run: () => goTo('scenarios'),
  },
  {
    id: 'circuit',
    art: ART.circuitos,
    title: 'Montar um circuito',
    text: 'Arduino, LED e sensor já ligados. Mude o código e simule.',
    run: () => void openIn('training-blink', 'electronics'),
  },
  {
    id: 'part',
    art: ART.peca,
    title: 'Criar uma peça em 3D',
    text: 'Desenhe um chassi ou suporte e exporte para imprimir.',
    run: () => void openIn('blank', 'cad'),
  },
  {
    id: 'track',
    art: ART.pista,
    title: 'Correr na pista',
    text: 'Um seguidor de linha pronto, com o seu código no comando.',
    run: () => void openIn('line-follower', 'arena'),
  },
  {
    id: 'sumo',
    art: ART.sumo,
    title: 'Lutar no sumô',
    text: 'Dois robôs no dojô: contra um amigo ou neste computador.',
    run: () => useUiStore.getState().setDuelOpen(true),
  },
  {
    id: 'learn',
    art: ART.aprender,
    title: 'Aprender do zero',
    text: 'Aulas curtas em módulos, guia de cada peça e um quiz no fim.',
    run: () => goTo('learn'),
  },
  {
    id: 'lego',
    art: ART.lego,
    title: 'Programar EV3 ou SPIKE',
    text: 'Monte o caminho do robô com blocos ou Python.',
    run: () => void openIn('lego-spike', 'lego'),
  },
];
/** Conferido em tests/estudos-progresso.test.ts: o laboratório não carrega nada dos estudos. */
export const STUDIES_SIZE = { subjects: 41, lessons: 501 };
const STUDY_LINKS = [
  ['materias', 'Aulas'],
  ['simulado', 'Simulados'],
  ['codigo', 'Exercícios de código'],
  ['treino', 'Questões'],
] as const;

/** A porta para os estudos: outro sistema, com a mesma conta. */
function StudiesDoor() {
  return (
    <li className="art-card enter col-span-2 min-h-[220px] p-5 flex flex-col justify-end" style={{ animationDelay: '0.32s' }} data-testid="goal-studies">
      <img src={ART.estudos} alt="" draggable={false} />
      <h2 className="text-[20px] font-bold">Estudar computação</h2>
      <p className="mt-1 text-[14px] leading-snug text-[#b9c9dc]">
        Um curso completo à parte, com a mesma conta: {STUDIES_SIZE.subjects} matérias da faculdade e {STUDIES_SIZE.lessons} aulas.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px]">
        <a href="/estudos/" data-testid="open-studies" className="min-h-10 px-4 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white font-semibold inline-flex items-center">
          Abrir os estudos
        </a>
        {STUDY_LINKS.map(([page, label]) => (
          <a key={page} href={`/estudos/#/${page}`} className="min-h-10 inline-flex items-center text-[#7fdcff] hover:underline underline-offset-4">
            {label}
          </a>
        ))}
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
        <div className="relative pointer-events-none p-6 sm:p-9 max-sm:pt-0 sm:min-h-[340px] sm:max-w-[62%] flex flex-col justify-center items-start">
          {name && <p className="text-[15px] font-medium text-[#51d1ff]">Olá, {name}</p>}
          <h1 className="mt-1 text-[34px] sm:text-[46px] leading-[1.05] font-bold tracking-tight">O que vamos criar?</h1>
          <p className="mt-3 text-[15px] sm:text-[16px] text-[#b9c9dc]">Escolha um objetivo. O projeto abre pronto para você mudar.</p>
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
      <ul className="mt-5 grid grid-cols-2 lg:grid-cols-4 lg:auto-rows-[186px] gap-4">
        {GOALS.map(({ id, art, title, text, run }, i) => (
          <li key={id} className={`art-card enter ${i === 0 ? 'col-span-2 lg:row-span-2 max-lg:min-h-[230px]' : 'max-lg:min-h-[180px]'}`} style={{ animationDelay: `${i * 0.04}s` }}>
            <img src={art} alt="" draggable={false} />
            <button type="button" data-testid={`goal-${id}`} disabled={busy} onClick={run} className={`w-full h-full text-left flex flex-col justify-end disabled:opacity-60 ${i === 0 ? 'p-6' : 'p-4'}`}>
              <ArrowUpRight aria-hidden className="absolute top-3 right-3 w-8 h-8 p-1.5 rounded-full bg-[#050a13]/60" />
              <span className={`font-display font-bold leading-tight ${i === 0 ? 'text-[26px]' : 'text-[17px]'}`}>{title}</span>
              <span className={`mt-1 leading-snug text-[#b9c9dc] ${i === 0 ? 'text-[15px] max-w-[44ch]' : 'text-[13px] max-sm:hidden'}`}>{text}</span>
            </button>
          </li>
        ))}
        <StudiesDoor />
      </ul>
      <FirstSteps />
    </>
  );
}
