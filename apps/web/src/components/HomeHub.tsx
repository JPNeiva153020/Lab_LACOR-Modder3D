import { useState } from 'react';
import {
  Bot,
  Check,
  CircleUser,
  Cloud,
  CloudUpload,
  Copy,
  Fan,
  FilePlus2,
  FolderOpen,
  GraduationCap,
  History,
  Palette,
  Route,
  Search,
  Share2,
  Swords,
  Thermometer,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { ProjectCategory } from '@lacor/schema';
import { pickProjectFile } from '../project/openFile.js';
import { LACOR_PRESETS } from '@lacor/catalog';
import { MISSIONS, readCompletedMissions } from '../project/missions.js';
import { PROJECT_TEMPLATES, areasOf, type HomeArea, type ProjectTemplate } from '../project/templates.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { matches } from '../project/textSearch.js';
import { cloudAvailable } from '../cloud/config.js';
import { useCloudStore, type SyncState } from '../cloud/useCloudStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { ClassesArea } from './ClassesArea.js';
import { TrashPanel, VersionsDialog } from './HistoryPanels.js';
import { JoinForm } from './JoinForm.js';
import { TourInvite } from './Tour.js';
import { ShareDialog } from './ShareDialog.js';
import { Thumb } from './Thumb.js';

const ICONS: Record<ProjectCategory, LucideIcon> = {
  blank: FilePlus2,
  training: GraduationCap,
  iot: Thermometer,
  line_follower: Route,
  sumo: Swords,
  drone: Fan,
  robot: Bot,
  other: FolderOpen,
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const AREAS: Array<{ id: HomeArea; label: string; lead: string; start: string; missions: string }> = [
  {
    id: 'training',
    label: 'Treino',
    lead: 'Para aulas e estudo: circuitos simples, robôs EV3 ou SPIKE e missões passo a passo.',
    start: 'Começar um projeto',
    missions: 'Aprender com missões',
  },
  {
    id: 'events',
    label: 'Eventos LACOR',
    lead: 'Para quem vai competir: monte o robô da prova, teste na pista e confira o regulamento.',
    start: 'Robôs de prova',
    missions: 'Ensaiar a prova',
  },
];
const AREA_KEY = 'lacor_home_area';
type Area = HomeArea | 'classes';
const readArea = (): Area => {
  try {
    const saved = localStorage.getItem(AREA_KEY);
    return saved === 'events' || saved === 'classes' ? saved : 'training';
  } catch {
    return 'training';
  }
};

const SYNC_LABEL: Record<SyncState, { text: string; tone: string }> = {
  synced: { text: 'Conta em dia', tone: 'text-ink-2' },
  syncing: { text: 'Sincronizando…', tone: 'text-ink-2' },
  offline: { text: 'Sem conexão. Salvo neste computador.', tone: 'text-warn-ink' },
  problem: { text: 'Algo não subiu. Veja em Minha conta.', tone: 'text-warn-ink' },
};

/** O circuito do modelo em 3D; sem circuito, o ícone da categoria. */
function TemplateThumb({ template }: { template: ProjectTemplate }) {
  const Icon = ICONS[template.category];
  return (
    <Thumb
      cacheKey={template.circuitId ?? template.id}
      load={() => LACOR_PRESETS.find((p) => p.id === template.circuitId)?.circuit ?? null}
      width={208}
      height={104}
      className="w-full mb-2"
      fallback={<Icon className="w-6 h-6 text-ink-3" />}
    />
  );
}

export function HomeHub() {
  const projects = useProjectStore((s) => s.projects);
  const currentId = useProjectStore((s) => s.currentId);
  const cloud = useProjectStore((s) => s.cloud);
  const hiddenCount = useProjectStore((s) => s.hiddenCount);
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  const waiting = useCloudStore((s) => s.phase === 'waiting');
  const sync = useCloudStore((s) => s.sync);
  const persistent = useProjectStore((s) => s.persistent);
  const busy = useProjectStore((s) => s.busy);
  const { closeHome, openProject, createFromTemplate, duplicateProject, deleteProject } =
    useProjectStore.getState();
  const [query, setQuery] = useState('');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const teams = useProjectStore((s) => s.teams);
  const [versionsOf, setVersionsOf] = useState<{ projectId: string; name: string } | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [picked, setArea] = useState<Area>(readArea);
  const area = picked === 'classes' && !signedIn ? 'training' : picked;
  const { lead, start, missions } = AREAS.find((a) => a.id === area) ?? AREAS[0];
  const pickArea = (id: Area) => {
    setArea(id);
    try {
      localStorage.setItem(AREA_KEY, id);
    } catch {
      // Sem localStorage, a escolha vale só até recarregar.
    }
  };
  const completed = readCompletedMissions();
  const visible = projects.filter((p) => matches(p.name, query));

  return (
    <div data-testid="home" className="fixed inset-0 z-40 bg-canvas overflow-y-auto">
      <div className="max-w-[1080px] mx-auto px-6 py-8">
        <header className="flex flex-wrap items-center gap-3">
          <h1 className="text-[20px] font-semibold tracking-tight">Lab LACOR Modder3D</h1>
          <div className="flex-1" />
          <button type="button" data-testid="btn-tour" onClick={() => useUiStore.getState().setTourStep(0)} className="h-9 px-3 rounded bg-raised hover:bg-raised/70 text-[13px]">
            Tutorial
          </button>
          <button
            type="button"
            data-testid="btn-open-file"
            onClick={pickProjectFile}
            className="h-9 px-3 rounded bg-raised hover:bg-raised/70 text-[13px] flex items-center gap-2"
          >
            <FolderOpen className="w-4 h-4" />
            Abrir arquivo
          </button>
          {cloudAvailable && (
            <button
              type="button"
              data-testid="btn-account"
              onClick={() => useCloudStore.getState().setDialogOpen(true)}
              className="h-9 px-3 rounded bg-raised hover:bg-raised/70 text-[13px] flex items-center gap-2"
            >
              <CircleUser className="w-4 h-4" />
              {signedIn || waiting ? 'Minha conta' : 'Entrar'}
            </button>
          )}
          <button
            type="button"
            data-testid="btn-home-appearance"
            aria-label="Aparência"
            title="Aparência"
            onClick={() => useUiStore.getState().setAppearanceOpen(true)}
            className="w-9 h-9 rounded grid place-items-center bg-raised hover:bg-raised/70"
          >
            <Palette className="w-4 h-4" />
          </button>
          {currentId && (
            <button
              type="button"
              aria-label="Voltar ao projeto"
              title="Voltar ao projeto"
              onClick={closeHome}
              className="w-9 h-9 rounded grid place-items-center text-ink-2 hover:bg-raised hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </header>

        {!persistent && (
          <p role="alert" className="mt-4 text-[13px] text-warn-ink">
            Este navegador bloqueou o armazenamento local. Exporte o projeto antes de fechar a aba.
          </p>
        )}

        <TourInvite />

        <div role="group" aria-label="Área" className="mt-7 flex gap-6 border-b border-line">
          {[...AREAS, ...(signedIn ? [{ id: 'classes' as const, label: 'Turmas' }] : [])].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              data-testid={`area-${id}`}
              aria-pressed={area === id}
              onClick={() => pickArea(id)}
              className={`h-10 -mb-px border-b-2 text-[14px] ${
                area === id ? 'border-accent text-ink font-medium' : 'border-transparent text-ink-2 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {area === 'classes' ? (
          <ClassesArea />
        ) : (
          <>
            <p className="mt-4 text-[13px] text-ink-2">{lead}</p>

            <section aria-labelledby="novo" className="mt-6">
              <h2 id="novo" className="text-[14px] font-medium">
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
                        className="w-full h-full min-h-[116px] p-4 rounded-md bg-panel hover:bg-raised text-left flex flex-col gap-1 disabled:opacity-60"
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
              <h2 id="missoes" className="text-[14px] font-medium">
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
                      className="w-full h-full p-4 rounded-md bg-panel hover:bg-raised text-left flex flex-col gap-1 disabled:opacity-60"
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
        )}

        <section aria-labelledby="meus" className="mt-10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="meus" className="text-[14px] font-medium">
              Meus projetos
            </h2>
            {signedIn && area !== 'classes' && <JoinForm />}
            <div className="flex-1" />
            {signedIn && (
              <span data-testid="sync-status" role="status" className={`text-[12px] ${SYNC_LABEL[sync].tone}`}>
                {SYNC_LABEL[sync].text}
              </span>
            )}
            {projects.length > 0 && (
              <label className="h-9 w-56 px-2.5 rounded bg-input border border-line flex items-center gap-2">
                <Search className="w-4 h-4 text-ink-3" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar projeto"
                  aria-label="Buscar projeto"
                  className="flex-1 min-w-0 bg-transparent text-[13px] outline-none placeholder:text-ink-3"
                />
              </label>
            )}
          </div>

          {hiddenCount > 0 && (
            <p data-testid="hidden-projects" className="mt-3 text-[13px] text-ink-2">
              {hiddenCount === 1 ? 'Há 1 projeto' : `Há ${hiddenCount} projetos`} de{' '}
              {signedIn ? 'outra conta' : 'uma conta'} neste navegador.{' '}
              {signedIn ? 'Só quem é da conta pode abrir.' : 'Entre na conta para abrir.'}
            </p>
          )}

          {visible.length === 0 ? (
            <p className="mt-3 text-[13px] text-ink-2">
              {projects.length === 0
                ? `Nada salvo ainda. O que você criar fica guardado ${signedIn ? 'na sua conta' : 'neste navegador'}.`
                : `Nenhum projeto com “${query}”.`}
            </p>
          ) : (
            <ul data-testid="project-list" className="mt-3 divide-y divide-line">
              {visible.map((p) => {
                const Icon = ICONS[p.category];
                return (
                  <li key={p.projectId} className="flex items-center gap-1 py-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void openProject(p.projectId)}
                      className="flex-1 min-w-0 h-11 px-2 rounded flex items-center gap-3 text-left hover:bg-panel"
                    >
                      <Thumb
                        cacheKey={`${p.projectId}:${p.updatedAt}`}
                        load={() => useProjectStore.getState().loadCircuit(p.projectId)}
                        width={56}
                        height={40}
                        className="w-14"
                        fallback={<Icon className="w-4 h-4 text-ink-2" />}
                      />
                      <span className="flex-1 min-w-0 truncate text-[13px]">{p.name}</span>
                      {signedIn && (
                        <span className="hidden sm:flex text-[12px] text-ink-2 items-center gap-1">
                          {teams[p.projectId] ? (
                            <Users className="w-3.5 h-3.5" />
                          ) : (
                            cloud[p.projectId] === 'synced' && <Cloud className="w-3.5 h-3.5" />
                          )}
                          {teams[p.projectId] && 'Equipe · '}
                          {!cloud[p.projectId]
                            ? 'Só neste computador'
                            : cloud[p.projectId] === 'synced'
                              ? 'Na conta'
                              : 'Falta enviar'}
                        </span>
                      )}
                      <span className="hidden sm:inline text-[12px] text-ink-2 tabular-nums">
                        {p.partCount} {p.partCount === 1 ? 'peça' : 'peças'}
                      </span>
                      <time className="hidden sm:inline w-32 text-right text-[12px] text-ink-2 tabular-nums">
                        {dateFormat.format(new Date(p.updatedAt))}
                      </time>
                    </button>
                    {confirmingId === p.projectId ? (
                      <>
                        <button
                          type="button"
                          autoFocus
                          onClick={() => setConfirmingId(null)}
                          className="h-9 px-3 rounded text-[12px] text-ink-2 hover:bg-raised"
                        >
                          Manter
                        </button>
                        <button
                          type="button"
                          data-testid="confirm-delete"
                          onClick={() => {
                            setConfirmingId(null);
                            void deleteProject(p.projectId);
                          }}
                          className="h-9 px-3 rounded text-[12px] text-danger-ink bg-danger/15 hover:bg-danger/25"
                        >
                          {teams[p.projectId] === 'member'
                            ? 'Sair da equipe'
                            : teams[p.projectId] === 'owner'
                              ? 'Excluir para toda a equipe'
                              : cloud[p.projectId] === 'synced'
                                ? 'Mover para a lixeira'
                                : cloud[p.projectId]
                                  ? 'Excluir da conta'
                                  : 'Excluir de vez'}
                        </button>
                      </>
                    ) : (
                      <>
                        {signedIn && cloud[p.projectId] === 'synced' && teams[p.projectId] !== 'member' && (
                          <button
                            type="button"
                            aria-label={`Compartilhar ${p.name}`}
                            title="Compartilhar"
                            onClick={() => setSharingId(p.projectId)}
                            className="w-9 h-9 rounded grid place-items-center text-ink-2 hover:bg-raised hover:text-ink"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        )}
                        {signedIn && cloud[p.projectId] && (
                          <button
                            type="button"
                            aria-label={`Versões anteriores de ${p.name}`}
                            title="Versões anteriores"
                            onClick={() => setVersionsOf(p)}
                            className="w-9 h-9 rounded grid place-items-center text-ink-2 hover:bg-raised hover:text-ink"
                          >
                            <History className="w-4 h-4" />
                          </button>
                        )}
                        {signedIn && !cloud[p.projectId] && (
                          <button
                            type="button"
                            aria-label={`Guardar ${p.name} na conta`}
                            title="Guardar na conta"
                            onClick={() => void useCloudStore.getState().uploadLocal([p.projectId])}
                            className="w-9 h-9 rounded grid place-items-center text-ink-2 hover:bg-raised hover:text-ink"
                          >
                            <CloudUpload className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Duplicar ${p.name}`}
                          title="Duplicar"
                          disabled={busy}
                          onClick={() => void duplicateProject(p.projectId)}
                          className="w-9 h-9 rounded grid place-items-center text-ink-2 hover:bg-raised hover:text-ink"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={teams[p.projectId] === 'member' ? `Sair da equipe de ${p.name}` : `Excluir ${p.name}`}
                          title={teams[p.projectId] === 'member' ? 'Sair da equipe' : 'Excluir'}
                          onClick={() => setConfirmingId(p.projectId)}
                          className="w-9 h-9 rounded grid place-items-center text-ink-2 hover:bg-raised hover:text-ink"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {signedIn && <TrashPanel />}
        </section>
        <footer className="mt-10 pt-4 border-t border-line text-[12px] text-ink-2">
          © 2026 João Pedro Neiva e LACOR. Todos os direitos reservados. É proibido copiar ou reproduzir este sistema.
        </footer>
        {versionsOf && <VersionsDialog {...versionsOf} onClose={() => setVersionsOf(null)} />}
        {sharingId && <ShareDialog projectId={sharingId} onClose={() => setSharingId(null)} />}
      </div>
    </div>
  );
}
