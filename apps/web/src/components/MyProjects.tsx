import { useState } from 'react';
import { Cloud, CloudUpload, Copy, History, Search, Share2, Trash2, Users } from 'lucide-react';
import { useProjectStore } from '../project/useProjectStore.js';
import { matches } from '../project/textSearch.js';
import { useCloudStore, type SyncState } from '../cloud/useCloudStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { CATEGORY_ICONS } from './categoryIcons.js';
import { TrashPanel, VersionsDialog } from './HistoryPanels.js';
import { JoinForm } from './JoinForm.js';
import { ShareDialog } from './ShareDialog.js';
import { Thumb } from './Thumb.js';

/** Quantos aparecem no Início. */
const RECENT = 4;
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });


const SYNC_LABEL: Record<SyncState, { text: string; tone: string }> = {
  synced: { text: 'Conta em dia', tone: 'text-ink-2' },
  syncing: { text: 'Sincronizando…', tone: 'text-ink-2' },
  offline: { text: 'Sem conexão. Salvo neste computador.', tone: 'text-warn-ink' },
  problem: { text: 'Algo não subiu. Veja em Minha conta.', tone: 'text-warn-ink' },
};

/** Os projetos da pessoa: a lista completa, ou só os últimos na tela de início. */
export function MyProjects({ full }: { full: boolean }) {
  const projects = useProjectStore((s) => s.projects);
  const cloud = useProjectStore((s) => s.cloud);
  const teams = useProjectStore((s) => s.teams);
  const hiddenCount = useProjectStore((s) => s.hiddenCount);
  const busy = useProjectStore((s) => s.busy);
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  const sync = useCloudStore((s) => s.sync);
  const { openProject, duplicateProject, deleteProject } = useProjectStore.getState();
  const [query, setQuery] = useState('');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [versionsOf, setVersionsOf] = useState<{ projectId: string; name: string } | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const visible = full ? projects.filter((p) => matches(p.name, query)) : projects.slice(0, RECENT);

  return (
    <section aria-labelledby="meus" className={full ? '' : 'mt-8'}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="meus" className={full ? 'text-[22px] font-semibold tracking-tight' : 'text-[14px] font-medium'}>
          {full ? 'Meus projetos' : 'Continuar de onde parou'}
        </h2>
        {full && signedIn && <JoinForm />}
        <div className="flex-1" />
        {full && signedIn && (
          <span data-testid="sync-status" role="status" className={`text-[12px] ${SYNC_LABEL[sync].tone}`}>
            {SYNC_LABEL[sync].text}
          </span>
        )}
        {full && projects.length > 0 && (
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
            const Icon = CATEGORY_ICONS[p.category];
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
      {!full && projects.length > RECENT && (
        <button type="button" onClick={() => useUiStore.getState().setHomeArea('projects')} className="mt-2 h-9 px-2 rounded text-[13px] text-accent-ink hover:bg-panel">
          Ver todos os {projects.length} projetos
        </button>
      )}
      {full && signedIn && <TrashPanel />}
      {versionsOf && <VersionsDialog {...versionsOf} onClose={() => setVersionsOf(null)} />}
      {sharingId && <ShareDialog projectId={sharingId} onClose={() => setSharingId(null)} />}
    </section>
  );
}
