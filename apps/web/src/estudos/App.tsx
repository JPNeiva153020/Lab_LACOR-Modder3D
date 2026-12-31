import { Fragment, Suspense, lazy, useEffect } from 'react';
import { ArrowLeft, Award, BookOpen, Briefcase, CalendarDays, ChartColumn, Check, CloudOff, Code2, House, ListChecks, LoaderCircle, Moon, NotebookPen, Repeat, Search, Sun, Timer, Users, type LucideIcon } from 'lucide-react';
import { Logo } from '../components/Logo.js';
import { NAV, NAV_BACK, NAV_BACK_FOOT, NAV_FOOT, NAV_GROUP, NAV_HEAD, NAV_SHELL, NAV_TOOL, navItem } from '../components/navStyle.js';
import { cloudAvailable } from '../cloud/config.js';
import { device, visitorOf } from '../cloud/visitor.js';
import { sealMark } from '../seal/seal.js';
import { usePrefs } from '../store/prefs.js';
import { api, push, start, useStudyStore, user, type Sync } from './store.js';
import { useRoute } from './ui.js';
import { WayBack } from '../components/WayBack.js';
import { nameStudyPages, startStudyTrail, useStudyTrail } from './trail.js';

const page = <K extends string>(load: () => Promise<Record<K, () => React.ReactNode>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })));
const PAGES: Record<string, { label: string; icon: LucideIcon; view: React.LazyExoticComponent<() => React.ReactNode> }> = {
  '': { label: 'Painel', icon: House, view: page(() => import('./pages/HomePage.js'), 'HomePage') },
  materias: { label: 'Matérias', icon: BookOpen, view: page(() => import('./pages/SubjectPage.js'), 'SubjectPage') },
  revisao: { label: 'Revisão do dia', icon: Repeat, view: page(() => import('./pages/ReviewPage.js'), 'ReviewPage') },
  plano: { label: 'Plano de estudo', icon: CalendarDays, view: page(() => import('./pages/PlanPage.js'), 'PlanPage') },
  treino: { label: 'Treinar questões', icon: ListChecks, view: page(() => import('./pages/Train.js'), 'Train') },
  codigo: { label: 'Treinar código', icon: Code2, view: page(() => import('./pages/CodePage.js'), 'CodePage') },
  simulado: { label: 'Simulados', icon: Timer, view: page(() => import('./pages/ExamPage.js'), 'ExamPage') },
  caderno: { label: 'Caderno', icon: NotebookPen, view: page(() => import('./pages/NotebookPage.js'), 'NotebookPage') },
  busca: { label: 'Buscar', icon: Search, view: page(() => import('./pages/SearchPage.js'), 'SearchPage') },
  medalhas: { label: 'Medalhas', icon: Award, view: page(() => import('./pages/MedalsPage.js'), 'MedalsPage') },
  mercado: { label: 'Mercado', icon: Briefcase, view: page(() => import('./pages/CareerPage.js'), 'CareerPage') },
  professor: { label: 'Professor', icon: Users, view: page(() => import('./pages/TeacherPage.js'), 'TeacherPage') },
  admin: { label: 'Administração', icon: ChartColumn, view: page(() => import('./pages/AdminPage.js'), 'AdminPage') },
};

nameStudyPages((id) => (Object.hasOwn(PAGES, id) ? PAGES[id] : PAGES['']).label);

const SYNC: Record<Sync, [string, LucideIcon]> = {
  ok: ['Salvo na sua conta', Check],
  saving: ['Salvando…', LoaderCircle],
  offline: ['Sem conexão. Fica guardado aqui e sobe depois.', CloudOff],
  auth: ['Sua entrada venceu. Entre de novo no laboratório para salvar.', CloudOff],
  local: ['Salvo neste navegador', Check],
};

/** Conta um minuto de uso, como o laboratório; quem recusou a contagem não entra. */
function useHeartbeat() {
  useEffect(() => {
    if (!cloudAvailable || !user) return;
    let last = Date.now();
    const touch = () => (last = Date.now());
    const kinds = ['pointerdown', 'pointermove', 'keydown', 'wheel'];
    for (const k of kinds) addEventListener(k, touch, { passive: true, capture: true });
    const beat = () => {
      try {
        if (localStorage.getItem('lacor_usage') === 'no') return;
      } catch {
        // Sem armazenamento, vale o aceite dos termos
      }
      if (document.visibilityState !== 'visible' || Date.now() - last > 180_000) return;
      api().recordUse(visitorOf(new Date().toDateString().replaceAll(' ', '-')), 'estudos', device()).catch(() => undefined);
    };
    const first = setTimeout(beat, 10_000);
    const timer = setInterval(beat, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      for (const k of kinds) removeEventListener(k, touch, { capture: true });
    };
  }, []);
}

const GROUPS: [string, string[]][] = [
  ['', ['']],
  ['Estudar', ['materias', 'revisao', 'plano']],
  ['Praticar', ['treino', 'codigo', 'simulado']],
  ['Meu espaço', ['caderno', 'busca', 'medalhas', 'mercado']],
  ['Gestão', ['professor', 'admin']],
];

export function App() {
  const { path } = useRoute();
  const sync = useStudyStore((s) => s.sync);
  const profile = useStudyStore((s) => s.profile);
  const ready = useStudyStore((s) => s.ready);
  const theme = usePrefs((s) => s.theme);
  const admin = profile?.siteAdmin === true;
  const teaches = admin || (profile ? profile.canTeach || profile.ownClasses : user?.canTeach === true);
  const allowed = (id: string) => (id === 'admin' ? admin : id === 'professor' ? teaches : true);
  const asked = path[0] ?? '';
  const id = Object.hasOwn(PAGES, asked) && allowed(asked) ? asked : '';
  const View = PAGES[id].view;
  const [text, SyncIcon] = SYNC[sync];
  useHeartbeat();
  useEffect(() => void start(), []);
  useEffect(startStudyTrail, []);
  const from = useStudyTrail((s) => s.from);
  const way = (end: boolean) => (id !== '' || path.length > 0) && <WayBack from={from} onBack={() => history.back()} onStart={() => (location.hash = '/')} startLabel="Painel" end={end} />;
  const place = path.slice(0, 3).join('/');
  useEffect(() => {
    document.querySelector('[data-scroll]')?.scrollTo(0, 0);
    document.querySelector('nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    document.title = `${PAGES[id].label}, Estudos LACOR`;
  }, [place, id]);
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const ThemeIcon = dark ? Sun : Moon;

  return (
    <div data-testid="studies" className="fixed inset-0 bg-canvas flex flex-col lg:flex-row">
      <aside className={NAV_SHELL}>
        <a href="#/" className={NAV_HEAD}>
          <Logo className="w-[clamp(4.5rem,25vw,7rem)] lg:w-40" />
          <span className="block pl-1 text-[12px] lg:text-[13px] lg:pt-1 text-ink-2">Estudos</span>
        </a>
        <a href="/" data-testid="back-start" className={NAV_BACK}>
          <ArrowLeft className="w-5 h-5 shrink-0" />
          <span>
            Início do Lab
            <span className="block text-[12px] font-normal opacity-85">Sair dos estudos</span>
          </span>
        </a>
        <nav aria-label="Estudos" className={NAV}>
          {GROUPS.filter(([, ids]) => ids.some(allowed)).map(([group, ids]) => (
            <Fragment key={group}>
              {group && <span className={NAV_GROUP}>{group}</span>}
              {ids.filter(allowed).map((key) => {
                const { label, icon: Icon } = PAGES[key];
                return (
                  <a key={key} href={`#/${key}`} data-testid={`nav-${key || 'painel'}`} aria-current={id === key ? 'page' : undefined} className={navItem(id === key)}>
                    <Icon className={`w-5 h-5 lg:w-[18px] lg:h-[18px] shrink-0 ${id === key ? 'text-accent-ink' : ''}`} />
                    {label}
                  </a>
                );
              })}
            </Fragment>
          ))}
        </nav>
        <div className={NAV_FOOT}>
          <button type="button" className={NAV_TOOL} aria-label={dark ? 'Tema claro' : 'Tema escuro'} onClick={() => usePrefs.getState().set({ theme: dark ? 'light' : 'dark' })}>
            <ThemeIcon className="w-[18px] h-[18px] shrink-0" />
            <span className="max-lg:hidden">{dark ? 'Tema claro' : 'Tema escuro'}</span>
          </button>
          <a href="/" data-testid="back-lab" aria-label="Voltar ao laboratório" className={NAV_BACK_FOOT}>
            <ArrowLeft className="w-[18px] h-[18px] shrink-0" />
            <span className="max-lg:hidden">Voltar ao laboratório</span>
            <span className="lg:hidden">Início</span>
          </a>
          <button type="button" role="status" data-testid="sync" disabled={sync !== 'offline'} onClick={() => void push()} title={text} className="px-3 py-2 flex items-start gap-2.5 text-left text-[12px] leading-snug text-ink-2 max-lg:hidden">
            <SyncIcon className={`w-4 h-4 shrink-0 ${sync === 'saving' ? 'animate-spin' : ''}`} />
            {text}
          </button>
        </div>
      </aside>
      <main data-scroll className="flex-1 min-h-0 min-w-0 overflow-y-auto">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-5 lg:px-8 py-5 lg:py-8">
          {way(false)}
          <div key={id} className="enter">
          {(sync === 'offline' || sync === 'auth') && (
            <p role="alert" className="lg:hidden mb-4 text-[14px] text-warn-ink">
              {text}
            </p>
          )}
          <Suspense fallback={<p className="text-[15px] text-ink-2">Carregando…</p>}>{ready || id !== '' || useStudyStore.getState().study.answers.length ? <View /> : <p className="text-[15px] text-ink-2">Abrindo os seus estudos…</p>}</Suspense>
          </div>
          {way(true)}
          <footer className="mt-14 pt-4 border-t border-line text-[12px] text-ink-2">© 2026{sealMark} João Pedro Neiva, Vinícius Prado e LACOR. Todos os direitos reservados. É proibido copiar ou reproduzir este sistema.</footer>
        </div>
      </main>
    </div>
  );
}
