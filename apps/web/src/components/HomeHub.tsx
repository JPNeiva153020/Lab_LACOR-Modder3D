import { sealMark } from '../seal/seal.js';
import { Fragment, Suspense, lazy, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChartColumn,
  Check,
  CircleUser,
  Files,
  Flag,
  FolderOpen,
  GraduationCap,
  House,
  Lightbulb,
  LibraryBig,
  MapPinHouse,
  Palette,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { pickProjectFile } from '../project/openFile.js';
import { MISSIONS, readCompletedMissions } from '../project/missions.js';
import { templatePreview } from '../project/previews.js';
import { PROJECT_TEMPLATES, areasOf, type HomeArea, type ProjectTemplate } from '../project/templates.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { cloudAvailable } from '../cloud/config.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { useUiStore, type HomePage } from '../store/useUiStore.js';
import { CATEGORY_ICONS } from './categoryIcons.js';
import { ClassesArea } from './ClassesArea.js';
import { HomeStart } from './HomeStart.js';
import { NAV, NAV_FOOT, NAV_GROUP, NAV_HEAD, NAV_SHELL, NAV_TOOL, navItem } from './navStyle.js';
import { AreaBanner } from './AreaBanner.js';
import { ART } from '../art/index.js';
import { Logo } from './Logo.js';
import { MyProjects } from './MyProjects.js';
import { Thumb } from './Thumb.js';
import { WayBack } from './WayBack.js';
import { goBack, goStart, useTrail } from '../project/trail.js';
import { UsageNotice, UsageSwitch } from './UsageNotice.js';

const AdminArea = lazy(() => import('./AdminArea.js').then((m) => ({ default: m.AdminArea })));

const ScenariosArea = lazy(() => import('./ScenariosArea.js').then((m) => ({ default: m.ScenariosArea })));
const LearnArea = lazy(() => import('./LearnArea.js').then((m) => ({ default: m.LearnArea })));

const PAGES: { id: HomePage; label: string; icon: LucideIcon }[] = [
  { id: 'start', label: 'Início', icon: House },
  { id: 'scenarios', label: 'Projetos reais', icon: MapPinHouse },
  { id: 'learn', label: 'Aprender', icon: BookOpen },
  { id: 'training', label: 'Treino', icon: GraduationCap },
  { id: 'events', label: 'Eventos LACOR', icon: Flag },
  { id: 'classes', label: 'Turmas', icon: Users },
  { id: 'projects', label: 'Meus projetos', icon: Files },
  { id: 'admin', label: 'Administração', icon: ChartColumn },
];

/** O menu junta as páginas pelo que a pessoa quer fazer. */
const GROUPS: [string, HomePage[]][] = [
  ['', ['start']],
  ['Criar', ['scenarios', 'projects']],
  ['Estudar', ['learn', 'training']],
  ['Competir', ['events']],
  ['Pessoas', ['classes', 'admin']],
];

const AREAS: Record<HomeArea, { art: string; title: string; lead: string; start: string; missions: string }> = {
  training: {
    art: ART.spike,
    title: 'Treino',
    lead: 'Para aulas e estudo: circuitos simples, robôs EV3 ou SPIKE e missões passo a passo.',
    start: 'Começar um projeto',
    missions: 'Aprender com missões',
  },
  events: {
    art: ART.sumoVermelho,
    title: 'Eventos LACOR',
    lead: 'Para quem vai competir: monte o robô da prova, teste na pista e confira o regulamento.',
    start: 'Robôs de prova',
    missions: 'Ensaiar a prova',
  },
};

/** O modelo em 3D: circuito ou robô. O projeto em branco mostra só o ícone. */
function TemplateThumb({ template }: { template: ProjectTemplate }) {
  const Icon = CATEGORY_ICONS[template.category];
  return (
    <Thumb
      cacheKey={template.circuitId ?? template.id}
      load={() => templatePreview(template)}
      width={208}
      height={104}
      className="w-full mb-2"
      fallback={<Icon className="w-6 h-6 text-ink-3" />}
    />
  );
}

/** Modelos e missões de uma área. */
function AreaPage({ area }: { area: HomeArea }) {
  const busy = useProjectStore((s) => s.busy);
  const { createFromTemplate } = useProjectStore.getState();
  const { art, title, lead, start, missions } = AREAS[area];
  const completed = readCompletedMissions();
  return (
    <>
      <AreaBanner art={art} title={title}>
        {lead}
      </AreaBanner>

      <section aria-labelledby="novo" className="mt-6">
        <h2 id="novo" className="text-[20px] font-bold">
          {start}
        </h2>
        <ul className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {PROJECT_TEMPLATES.filter((t) => areasOf(t).includes(area)).map((template) => {
            return (
              <li key={template.id}>
                <button
                  type="button"
                  disabled={busy}
                  data-testid={`template-${template.id}`}
                  onClick={() => void createFromTemplate(template)}
                  className="w-full h-full min-h-[116px] p-4 rounded-lg bg-panel border border-line hover:border-accent hover:bg-raised text-left flex flex-col gap-1 disabled:opacity-60"
                >
                  <TemplateThumb template={template} />
                  <span className="text-[13px] font-medium">{template.name}</span>
                  <span className="text-[12px] leading-snug text-ink-2">{template.summary}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="missoes" className="mt-10">
        <h2 id="missoes" className="text-[20px] font-bold">
          {missions}
        </h2>
        <ol className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {MISSIONS.filter((m) => areasOf(m).includes(area)).map((mission) => (
            <li key={mission.id}>
              <button
                type="button"
                disabled={busy}
                data-testid={mission.id}
                onClick={() => void createFromTemplate(mission)}
                className="w-full h-full p-4 rounded-lg bg-panel border border-line hover:border-accent hover:bg-raised text-left flex flex-col gap-1 disabled:opacity-60"
              >
                <TemplateThumb template={mission} />
                <span className="text-[13px] font-medium">{mission.name}</span>
                <span className="text-[12px] leading-snug text-ink-2">{mission.summary}</span>
                <span className="mt-auto pt-2 text-[12px] text-ink-2 flex items-center gap-1">
                  {completed.includes(mission.missionId) ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-ok-ink" />
                      Concluída
                    </>
                  ) : (
                    `${mission.steps.length} passos`
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {area === 'events' && (
        <section className="mt-10 p-4 rounded-md bg-panel flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[220px] text-[13px]">
            <h2 className="text-[14px] font-medium">Corrida de robôs EV3 e SPIKE</h2>
            <p className="text-ink-2">Corra contra outra equipe pela internet, participe dos desafios e suba na tabela da liga.</p>
          </div>
          <button type="button" data-testid="btn-race" onClick={() => useUiStore.getState().setRaceOpen(true)} className="h-9 px-4 rounded bg-accent-solid text-white text-[13px] font-medium">
            Abrir a corrida
          </button>
        </section>
      )}
      {area === 'events' && (
        <section className="mt-3 p-4 rounded-md bg-panel flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[220px] text-[13px]">
            <h2 className="text-[14px] font-medium">Duelo de sumô</h2>
            <p className="text-ink-2">Dois robôs no mesmo dojô: contra outra pessoa pela internet ou neste computador.</p>
          </div>
          <button type="button" data-testid="btn-duel" onClick={() => useUiStore.getState().setDuelOpen(true)} className="h-9 px-4 rounded bg-accent-solid text-white text-[13px] font-medium">
            Abrir o duelo
          </button>
        </section>
      )}

      {area === 'events' && (
        <p className="mt-4 text-[13px] text-ink-2">
          Para conferir tamanho e massa, abra a aba Montagem e clique em “Relatório para a inspeção”.
        </p>
      )}
    </>
  );
}

export function HomeHub() {
  const currentId = useProjectStore((s) => s.currentId);
  const persistent = useProjectStore((s) => s.persistent);
  const hasProjects = useProjectStore((s) => s.projects.length > 0 || s.hiddenCount > 0);
  const closeHome = useProjectStore((s) => s.closeHome);
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  const waiting = useCloudStore((s) => s.phase === 'waiting');
  const picked = useUiStore((s) => s.homeArea);
  const setHomeArea = useUiStore((s) => s.setHomeArea);
  const siteAdmin = useCloudStore((s) => s.phase === 'ready' && s.profile?.siteAdmin === true);
  const allowed = (id: HomePage) => (id === 'classes' ? signedIn : id === 'admin' ? siteAdmin : true);
  const page = allowed(picked) ? picked : 'start';
  const from = useTrail((s) => s.from);
  const way = (end: boolean) => page !== 'start' && <WayBack from={from} onBack={goBack} onStart={() => void goStart()} end={end} />;
  useEffect(() => {
    document.querySelector('[data-testid="home-page"]')?.scrollTo(0, 0);
    document.querySelector('nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [page]);

  const tools = [
    ...(currentId ? [{ id: 'btn-back-project', label: 'Voltar ao projeto', icon: ArrowLeft, run: closeHome }] : []),
    { id: 'btn-tour', label: 'Tutorial', icon: Lightbulb, run: () => useUiStore.getState().setTourStep(0) },
    { id: 'btn-open-file', label: 'Abrir arquivo', icon: FolderOpen, run: pickProjectFile },
    { id: 'btn-home-appearance', label: 'Aparência', icon: Palette, run: () => useUiStore.getState().setAppearanceOpen(true) },
    ...(cloudAvailable
      ? [
          {
            id: 'btn-account',
            label: signedIn || waiting ? 'Minha conta' : 'Entrar',
            icon: CircleUser,
            run: () => useCloudStore.getState().setDialogOpen(true),
          },
        ]
      : []),
  ];

  return (
    <div data-testid="home" className="fixed inset-0 z-40 bg-canvas flex flex-col lg:flex-row">
      <aside className={NAV_SHELL}>
        <div className={NAV_HEAD}>
          <Logo className="w-[clamp(4.5rem,25vw,7rem)] lg:w-40" />
          <span className="block pl-1 text-[12px] lg:text-[13px] lg:pt-1 text-ink-2">Lab Modder3D</span>
        </div>
        <nav aria-label="Área" className={NAV}>
          {GROUPS.filter(([, ids]) => ids.some(allowed)).map(([group, ids]) => (
            <Fragment key={group}>
              {group && <span className={NAV_GROUP}>{group}</span>}
              {PAGES.filter(({ id }) => ids.includes(id) && allowed(id)).map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" data-testid={`area-${id}`} aria-current={page === id ? 'page' : undefined} onClick={() => setHomeArea(id)} className={navItem(page === id)}>
                  <Icon className={`w-5 h-5 lg:w-[18px] lg:h-[18px] shrink-0 ${page === id ? 'text-accent-ink' : ''}`} />
                  {label}
                </button>
              ))}
              {group === 'Estudar' && (
                <a href="/estudos/" data-testid="area-studies" className={navItem(false)}>
                  <LibraryBig className="w-5 h-5 lg:w-[18px] lg:h-[18px] shrink-0" />
                  Estudos de computação
                </a>
              )}
            </Fragment>
          ))}
        </nav>
        <div className={NAV_FOOT}>
          {tools.map(({ id, label, icon: Icon, run }) => (
            <button key={id} type="button" data-testid={id} aria-label={label} title={label} onClick={run} className={NAV_TOOL}>
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="max-lg:hidden">{label}</span>
            </button>
          ))}
        </div>
      </aside>

      <main data-testid="home-page" className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-5 lg:px-8 py-5 lg:py-8">
          {way(false)}
          <div key={page} className="enter">
          {!persistent && (
            <p role="alert" className="mb-5 text-[13px] text-warn-ink">
              Este navegador bloqueou o armazenamento local. Exporte o projeto antes de fechar a aba.
            </p>
          )}

          {page === 'start' && <UsageNotice />}
          {page === 'start' && <HomeStart />}
          {(page === 'scenarios' || page === 'learn') && (
            <Suspense fallback={<p className="text-[13px] text-ink-2">Carregando…</p>}>{page === 'learn' ? <LearnArea /> : <ScenariosArea />}</Suspense>
          )}
          {(page === 'training' || page === 'events') && <AreaPage area={page} />}
          {page === 'classes' && (
            <>
              <h1 className="text-[30px] font-bold tracking-tight">Turmas</h1>
              <ClassesArea />
            </>
          )}
          {page === 'admin' && (
            <>
              <h1 className="text-[30px] font-bold tracking-tight">Administração</h1>
              <Suspense fallback={<p className="mt-4 text-[13px] text-ink-2">Carregando…</p>}>
                <AdminArea />
              </Suspense>
            </>
          )}
          {page === 'projects' && <MyProjects full />}
          {page === 'start' && hasProjects && <MyProjects full={false} />}

          </div>
          {way(true)}
          <footer className="mt-12 pt-4 border-t border-line text-[12px] text-ink-2">
            © 2026{sealMark} João Pedro Neiva, Vinícius Prado e LACOR. Todos os direitos reservados. É proibido copiar ou reproduzir este sistema. <UsageSwitch />
          </footer>
        </div>
      </main>
    </div>
  );
}
