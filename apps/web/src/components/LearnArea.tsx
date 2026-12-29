import { ART } from '../art/index.js';
import { AreaBanner } from './AreaBanner.js';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, X } from 'lucide-react';
import type { ComponentManifest } from '@lacor/schema';
import { CATALOG_BY_ID, CATALOG_COMPONENTS } from '@lacor/catalog';
import { useChallengeProgress } from '../challenges/progress.js';
import { ALL_CHALLENGES, SCENE_IDS, SCENES, sceneOf } from '../challenges/scenes.js';
import type { SceneId } from '../challenges/places.js';
import { LEVELS, type Level } from '../challenges/types.js';
import { STUDY_MODULES, findModule } from '../learn/modules.js';
import { PART_GUIDE } from '../learn/partGuide.js';
import { PROJECT_LESSONS } from '../learn/projectLessons.js';
import { PASS, useStudy } from '../learn/progress.js';
import type { Lesson, StudyModule } from '../learn/types.js';
import { MISSIONS } from '../project/missions.js';
import { PROJECT_TEMPLATES } from '../project/templates.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { NOT_SIMULATED } from '../sim/simulated.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { ProjectLessonPage } from './ProjectLessonPage.js';
import { Thumb } from './Thumb.js';

const PRIMARY = 'min-h-10 px-4 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white text-[14px] font-medium disabled:opacity-60';
const PLAIN = 'min-h-10 px-4 rounded-md bg-raised hover:bg-raised/70 text-[14px] disabled:opacity-60';
const open = (id: string | null) => useUiStore.getState().openLesson(id);
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function PartPicture({ id, size }: { id: string; size: number }) {
  return (
    <Thumb
      cacheKey={`aprender-${id}`}
      load={() => ({ parts: [{ instanceId: id, componentId: id, label: '', positionMm: [0, 0], rotationDeg: 0, attrs: { ...CATALOG_BY_ID[id].defaultAttrs } }], wires: [] })}
      width={size}
      height={size}
      fallback={<span />}
    />
  );
}

function PartCard({ part }: { part: ComponentManifest }) {
  return (
    <button type="button" data-testid={`guide-${part.id}`} onClick={() => open(`peca:${part.id}`)} className="w-full h-full p-3 rounded-md bg-panel hover:bg-raised text-left flex items-center gap-3 text-[13px]">
      <PartPicture id={part.id} size={56} />
      <span className="min-w-0">
        <span className="block font-medium">{part.shortName}</span>
        <span className="text-ink-2 leading-snug line-clamp-2">{PART_GUIDE[part.id]?.[2]}</span>
      </span>
    </button>
  );
}

const Back = ({ to, children }: { to: string | null; children: string }) => (
  <button type="button" data-testid="learn-back" onClick={() => open(to)} className="h-9 -ml-2 px-2 mb-3 rounded-md flex items-center gap-1.5 text-[13px] text-ink-2 hover:bg-raised hover:text-ink">
    <ArrowLeft className="w-4 h-4" />
    {children}
  </button>
);

/** Põe a peça em um projeto novo, para mexer nela. */
async function tryPart(id: string): Promise<void> {
  await useProjectStore.getState().createFromTemplate(PROJECT_TEMPLATES.find((t) => t.id === 'blank')!);
  if (useProjectStore.getState().homeOpen) return;
  useLabStore.getState().setWorkspaceTab('electronics');
  useLabStore.getState().addPart(id);
}

function PartPage({ part }: { part: ComponentManifest }) {
  const busy = useProjectStore((s) => s.busy);
  const [moduleId, how, use] = PART_GUIDE[part.id];
  const study = findModule(moduleId)!;
  const { vccMinV: min, vccMaxV: max } = part.electrical;
  const { width, depth, height } = part.physical.dimensionsMm;
  const volts = (v: number) => String(v).replace('.', ',');
  const board = part.category === 'base' && part.pins.length > 20;
  return (
    <>
      <Back to="pecas">Peças</Back>
      <div className="flex flex-wrap items-start gap-6">
        <PartPicture id={part.id} size={200} />
        <div className="flex-1 min-w-[260px] max-w-[64ch]">
          <h1 className="text-[30px] font-bold tracking-tight">{part.name}</h1>
          <p className="mt-3 text-[15px] leading-relaxed">{how}</p>
          <h2 className="mt-4 text-[14px] font-medium">Onde usar</h2>
          <p className="mt-1 text-[15px] leading-relaxed">{use}</p>
          <p className="mt-4 text-[13px] text-ink-2">
            {NOT_SIMULATED.has(part.id)
              ? 'Aqui ela serve para montar e conferir os fios. O código dela você testa na placa real.'
              : 'Funciona na simulação.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" disabled={busy} data-testid="part-try" onClick={() => void tryPart(part.id)} className={PRIMARY}>
              Pôr em uma bancada nova
            </button>
            <button type="button" onClick={() => open(study.id)} className={PLAIN}>
              Estudar: {study.title}
            </button>
          </div>
        </div>
      </div>
      <dl className="mt-8 max-w-[640px] text-[13px]">
        {min !== undefined && max !== undefined && max > 0 && (
          <div className="py-2 border-t border-line flex gap-4">
            <dt className="w-36 shrink-0 text-ink-2">Tensão de trabalho</dt>
            <dd>{min === max ? `${volts(max)} V` : `de ${volts(min)} a ${volts(max)} V`}</dd>
          </div>
        )}
        <div className="py-2 border-t border-line flex gap-4">
          <dt className="w-36 shrink-0 text-ink-2">Tamanho e massa</dt>
          <dd>
            {[width, depth, height].map(volts).join(' × ')} mm, {volts(part.physical.massGrams)} g
          </dd>
        </div>
        <div className="py-2 border-t border-line flex gap-4">
          <dt className="w-36 shrink-0 text-ink-2">Pinos</dt>
          <dd className="flex flex-wrap gap-1.5">
            {board
              ? `${part.pins.length} furos`
              : part.pins.map((p) => (
                  <span key={p.id} className="px-1.5 py-0.5 rounded bg-raised">
                    {p.name}
                  </span>
                ))}
          </dd>
        </div>
      </dl>
    </>
  );
}

function PartsGuide() {
  const [search, setSearch] = useState('');
  const words = plain(search).split(/\s+/).filter(Boolean);
  const groups = STUDY_MODULES.map((m) => ({
    m,
    parts: CATALOG_COMPONENTS.filter((c) => {
      const guide = PART_GUIDE[c.id];
      const text = plain(`${c.name} ${c.shortName} ${guide?.[1]} ${guide?.[2]} ${m.title}`);
      return guide?.[0] === m.id && words.every((w) => text.includes(w));
    }),
  })).filter((g) => g.parts.length > 0);
  return (
    <>
      <input type="search" data-testid="guide-search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Procurar peça" placeholder="Procurar por nome ou uso: temperatura, porta, robô…" className="mt-5 w-full max-w-[460px] h-10 px-3 rounded-md bg-input border border-line text-[14px]" />
      {groups.map(({ m, parts }) => (
        <section key={m.id} aria-label={m.title} className="mt-7">
          <h2 className="text-[15px] font-medium">{m.title}</h2>
          <ul className="mt-2 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {parts.map((c) => (
              <li key={c.id}>
                <PartCard part={c} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 && <p className="mt-5 text-[13px] text-ink-2">Nenhuma peça com essa busca.</p>}
    </>
  );
}

function Code({ code }: { code: NonNullable<Lesson['code']> }) {
  const [language, setLanguage] = useState<'python' | 'cpp'>(code.python ? 'python' : 'cpp');
  return (
    <div className="mt-4 rounded-md bg-input border border-line overflow-hidden">
      {code.python && (
        <div role="tablist" aria-label="Linguagem do exemplo" className="flex border-b border-line text-[13px]">
          {(['python', 'cpp'] as const).map((id) => (
            <button key={id} type="button" role="tab" aria-selected={language === id} onClick={() => setLanguage(id)} className={`h-9 px-4 ${language === id ? 'text-ink border-b-2 border-accent' : 'text-ink-2 hover:text-ink'}`}>
              {id === 'cpp' ? 'C++' : 'Python'}
            </button>
          ))}
        </div>
      )}
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono-tech select-text">{language === 'python' ? code.python : code.cpp}</pre>
    </div>
  );
}

function Quiz({ study }: { study: StudyModule }) {
  const record = useStudy((s) => s.record);
  const best = useStudy((s) => s.best[study.id]);
  const [at, setAt] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const total = study.quiz.length;
  const next = STUDY_MODULES[STUDY_MODULES.indexOf(study) + 1];
  const start = () => {
    setAt(0);
    setPicked(null);
    setScore(0);
  };
  if (at === null)
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p className="flex-1 min-w-[220px] text-[14px] text-ink-2">
          {best === undefined ? `${total} perguntas rápidas. Com ${PASS} acertos o módulo fica concluído.` : `Seu melhor resultado: ${best} de ${total}.`}
        </p>
        <button type="button" data-testid="quiz-start" onClick={start} className={PRIMARY}>
          {best === undefined ? 'Começar o quiz' : 'Fazer de novo'}
        </button>
      </div>
    );
  if (at === total)
    return (
      <div role="status" data-testid="quiz-result">
        <p className="text-[18px] font-semibold">
          {score} {score === 1 ? 'acerto' : 'acertos'} em {total}
        </p>
        <p className="mt-1 text-[14px] text-ink-2">{score >= PASS ? 'Módulo concluído.' : 'Releia as partes em que errou e tente de novo. As respostas não descontam nada.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {score >= PASS && next && (
            <button type="button" onClick={() => open(next.id)} className={PRIMARY}>
              Próximo: {next.title}
            </button>
          )}
          <button type="button" onClick={start} className={PLAIN}>
            Fazer de novo
          </button>
        </div>
      </div>
    );
  const q = study.quiz[at];
  return (
    <div>
      <p className="text-[13px] text-ink-2 tabular-nums">
        Pergunta {at + 1} de {total}
      </p>
      <p className="mt-1 text-[16px] font-medium leading-snug">{q.ask}</p>
      <ul className="mt-3 space-y-2">
        {q.options.map((option, i) => {
          const tone = picked === null ? 'bg-raised hover:bg-raised/70 border-transparent' : i === q.right ? 'bg-ok/15 border-ok/60' : i === picked ? 'bg-danger/15 border-danger/60' : 'bg-raised border-transparent text-ink-2';
          return (
            <li key={option}>
              <button
                type="button"
                data-testid={`quiz-option-${i}`}
                disabled={picked !== null}
                onClick={() => {
                  setPicked(i);
                  if (i === q.right) setScore(score + 1);
                }}
                className={`w-full min-h-11 px-4 py-2 rounded-md border text-left text-[14px] flex items-center gap-2 ${tone}`}
              >
                <span className="flex-1">{option}</span>
                {picked !== null && i === q.right && <Check aria-label="Resposta certa" className="w-4 h-4 text-ok-ink" />}
                {picked === i && i !== q.right && <X aria-label="Sua resposta" className="w-4 h-4 text-danger-ink" />}
              </button>
            </li>
          );
        })}
      </ul>
      {picked !== null && (
        <div role="status" className="mt-4 flex flex-wrap items-center gap-4">
          <p className="flex-1 min-w-[220px] text-[14px] leading-snug">
            <span className="font-medium">{picked === q.right ? 'Isso. ' : 'Ainda não. '}</span>
            {q.why}
          </p>
          <button
            type="button"
            data-testid="quiz-next"
            autoFocus
            onClick={() => {
              if (at + 1 === total) record(study.id, score);
              setAt(at + 1);
              setPicked(null);
            }}
            className={PRIMARY}
          >
            {at + 1 === total ? 'Ver resultado' : 'Próxima'}
          </button>
        </div>
      )}
    </div>
  );
}

function Practice({ ids }: { ids: string[] }) {
  const busy = useProjectStore((s) => s.busy);
  return (
    <ul className="mt-2 grid sm:grid-cols-2 gap-2">
      {ids.map((id) => {
        const challenge = ALL_CHALLENGES.find((c) => c.id === id);
        const template = [...PROJECT_TEMPLATES, ...MISSIONS].find((t) => t.id === id);
        const item = challenge ? { name: challenge.title, text: challenge.summary } : { name: template!.name, text: template!.summary };
        return (
          <li key={id}>
            <button
              type="button"
              disabled={busy}
              onClick={() => (challenge ? open(`projeto:${id}`) : void useProjectStore.getState().createFromTemplate(template!))}
              className="w-full h-full p-3 rounded-md bg-panel hover:bg-raised text-left text-[13px] flex items-center gap-3 disabled:opacity-60"
            >
              <span className="flex-1">
                <span className="block text-[14px] font-medium">{item.name}</span>
                <span className="block text-ink-2 leading-snug">{item.text}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-ink-2" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ModulePage({ study }: { study: StudyModule }) {
  const parts = CATALOG_COMPONENTS.filter((c) => PART_GUIDE[c.id]?.[0] === study.id);
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const sections = [...study.lessons.map((l, i) => ({ id: `aula-${i}`, title: l.title })), ...(parts.length ? [{ id: 'aula-pecas', title: 'Peças deste assunto' }] : []), { id: 'aula-pratica', title: 'Praticar' }, { id: 'aula-quiz', title: 'Quiz' }];
  return (
    <>
      <Back to={null}>Módulos</Back>
      <h1 className="text-[32px] font-bold tracking-tight">{study.title}</h1>
      <p className="mt-1 text-[14px] text-ink-2">{study.summary}</p>
      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_200px] lg:gap-10">
        <div className="min-w-0">
          {study.lessons.map((lesson, i) => (
            <section key={lesson.title} id={`aula-${i}`} className="mb-10 scroll-mt-6 max-w-[68ch]">
              <h2 className="text-[18px] font-semibold">{lesson.title}</h2>
              {lesson.text.map((p) => (
                <p key={p} className="mt-3 text-[15px] leading-relaxed">
                  {p}
                </p>
              ))}
              {lesson.code && <Code code={lesson.code} />}
            </section>
          ))}
          {parts.length > 0 && (
            <section id="aula-pecas" className="mb-10 scroll-mt-6">
              <h2 className="text-[18px] font-semibold">Peças deste assunto</h2>
              <ul className="mt-3 grid sm:grid-cols-2 gap-2">
                {parts.map((c) => (
                  <li key={c.id}>
                    <PartCard part={c} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section id="aula-pratica" className="mb-10 scroll-mt-6">
            <h2 className="text-[18px] font-semibold">Praticar</h2>
            <Practice ids={study.practice} />
            <h3 className="mt-5 text-[14px] font-medium">Para estudar mais</h3>
            <ul className="mt-1">
              {study.links.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noreferrer" className="min-h-9 inline-flex items-center gap-1 text-[14px] text-accent-ink hover:underline">
                    {l.label}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
          <section id="aula-quiz" className="scroll-mt-6 p-5 rounded-lg bg-panel">
            <h2 className="mb-3 text-[18px] font-semibold">Quiz</h2>
            <Quiz key={study.id} study={study} />
          </section>
        </div>
        <nav aria-label="Neste módulo" className="max-lg:hidden">
          <ul className="sticky top-6 border-l border-line text-[13px]">
            {sections.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => jump(s.id)} className="w-full px-3 py-1.5 text-left text-ink-2 hover:text-ink">
                  {s.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}

function Modules() {
  const best = useStudy((s) => s.best);
  const done = (m: StudyModule) => (best[m.id] ?? 0) >= PASS;
  const next = STUDY_MODULES.find((m) => !done(m));
  return (
    <ol className="mt-6 border-t border-line">
      {STUDY_MODULES.map((m, i) => (
        <li key={m.id} className="border-b border-line">
          <button type="button" data-testid={`module-${m.id}`} onClick={() => open(m.id)} className="w-full py-4 px-2 flex items-center gap-4 text-left hover:bg-panel">
            <span className={`w-9 h-9 shrink-0 rounded-full grid place-items-center text-[14px] tabular-nums ${done(m) ? 'bg-ok/20 text-ok-ink' : m === next ? 'bg-accent-solid text-white' : 'bg-panel text-ink-2'}`}>
              {done(m) ? <Check aria-label="Concluído" className="w-4 h-4" /> : i + 1}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-medium">{m.title}</span>
              <span className="block text-[13px] text-ink-2 leading-snug">{m.summary}</span>
            </span>
            <span className="hidden sm:block text-[13px] text-ink-2">{best[m.id] === undefined ? `${m.lessons.length} aulas` : `Quiz: ${best[m.id]} de ${m.quiz.length}`}</span>
            <ChevronRight className="w-4 h-4 shrink-0 text-ink-2" />
          </button>
        </li>
      ))}
    </ol>
  );
}

function ProjectLessons() {
  const done = useChallengeProgress((s) => s.done);
  const [level, setLevel] = useState<Level | null>(null);
  const [scene, setScene] = useState<SceneId | null>(null);
  const [search, setSearch] = useState('');
  const words = plain(search).split(/\s+/).filter(Boolean);
  const groups = (Object.keys(LEVELS) as Level[])
    .filter((id) => !level || level === id)
    .map((id) => ({
      id,
      lessons: ALL_CHALLENGES.filter((c) => {
        if (scene && sceneOf(c) !== scene) return false;
        const { idea, text, real } = PROJECT_LESSONS[c.id];
        const all = plain([c.title, c.summary, idea, text, real].join(' '));
        return c.level === id && words.every((w) => all.includes(w));
      }),
    }))
    .filter((g) => g.lessons.length > 0);
  return (
    <div className="mt-6 text-[14px]">
      <p className="max-w-[68ch] leading-relaxed">
        Cada projeto de cenário tem uma aula. Ela explica as peças, a ideia por trás e onde isso existe de verdade. Leia antes de entrar no cenário, ou volte aqui quando travar.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {([null, 'inicial', 'medio', 'dificil'] as const).map((id) => (
          <button key={id ?? 'todos'} type="button" data-testid={`lessons-${id ?? 'todos'}`} aria-pressed={level === id} onClick={() => setLevel(id)} className={`h-9 px-3.5 rounded-full text-[13px] ${level === id ? 'bg-accent-solid text-white' : 'bg-panel text-ink-2 hover:bg-raised hover:text-ink'}`}>
            {id ? LEVELS[id] : 'Todas'}
          </button>
        ))}
        <select aria-label="Cenário" data-testid="lessons-scene" value={scene ?? ''} onChange={(e) => setScene(SCENE_IDS.find((id) => id === e.target.value) ?? null)} className="h-9 px-2.5 rounded-md bg-input border border-line text-[13px]">
          <option value="">Todos os cenários</option>
          {SCENE_IDS.map((id) => (
            <option key={id} value={id}>
              {SCENES[id].name}
            </option>
          ))}
        </select>
        <input type="search" data-testid="lessons-search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Procurar aula" placeholder="Procurar: histerese, contar, ímã…" className="h-9 w-full sm:w-64 sm:ml-auto px-3 rounded-md bg-input border border-line text-[13px]" />
      </div>
      {groups.map((g) => (
        <section key={g.id} aria-label={LEVELS[g.id]} className="mt-7">
          <h2 className="text-[15px] font-medium">
            {LEVELS[g.id]} <span className="font-normal text-ink-2 tabular-nums">({g.lessons.length})</span>
          </h2>
          <ul className="mt-2 border-t border-line">
            {g.lessons.map((c) => (
              <li key={c.id} className="border-b border-line">
                <button type="button" data-testid={`lesson-${c.id}`} onClick={() => open(`projeto:${c.id}`)} className="w-full py-3 px-2 flex items-center gap-4 text-left hover:bg-panel">
                  <span className="flex-1 min-w-0 sm:grid sm:grid-cols-2 sm:gap-6">
                    <span className="block font-medium">
                      {c.title}
                      {!scene && sceneOf(c) !== 'casa' && <span className="ml-2 font-normal text-[12px] text-ink-2">{SCENES[sceneOf(c)].name}</span>}
                      {done.includes(c.id) && <Check aria-label="Concluído" className="inline ml-1.5 w-4 h-4 text-ok-ink" />}
                    </span>
                    <span className="block text-ink-2 leading-snug">{PROJECT_LESSONS[c.id].idea}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0 text-ink-2" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 && <p className="mt-5 text-[13px] text-ink-2">Nenhuma aula com essa busca.</p>}
    </div>
  );
}

const TABS = [
  { id: null, label: 'Módulos' },
  { id: 'pecas', label: 'Peças' },
  { id: 'projetos', label: 'Projetos' },
] as const;

/** Curso em módulos, guia de peças e uma aula por projeto de cenário. */
export function LearnArea() {
  const lesson = useUiStore((s) => s.lesson);
  useEffect(() => {
    document.querySelector('[data-testid="home-page"]')?.scrollTo(0, 0);
  }, [lesson]);
  const study = findModule(lesson);
  if (study) return <ModulePage study={study} />;
  const part = lesson?.startsWith('peca:') ? CATALOG_BY_ID[lesson.slice(5)] : undefined;
  if (part && PART_GUIDE[part.id]) return <PartPage key={part.id} part={part} />;
  const project = lesson?.startsWith('projeto:') ? ALL_CHALLENGES.find((c) => c.id === lesson.slice(8)) : undefined;
  if (project)
    return (
      <>
        <Back to="projetos">Aulas dos projetos</Back>
        <ProjectLessonPage challenge={project} />
      </>
    );
  const tab = lesson === 'pecas' || lesson === 'projetos' ? lesson : null;
  return (
    <>
      <AreaBanner art={ART.aprender} title="Aprender">
        Nunca mexeu com isso? Comece pelo módulo 1. Cada um tem aulas curtas, peças para conhecer, prática e um quiz.
      </AreaBanner>
      <div role="tablist" aria-label="Aprender" className="mt-5 flex gap-1 border-b border-line">
        {TABS.map(({ id, label }) => (
          <button key={label} type="button" role="tab" aria-selected={tab === id} data-testid={`learn-${id ?? 'modulos'}`} onClick={() => open(id)} className={`h-10 px-4 text-[14px] -mb-px border-b-2 ${tab === id ? 'border-accent font-medium' : 'border-transparent text-ink-2 hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === null ? <Modules /> : tab === 'pecas' ? <PartsGuide /> : <ProjectLessons />}
    </>
  );
}
