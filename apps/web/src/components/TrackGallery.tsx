import { useMemo, useState } from 'react';
import { Dices, Save, Trash2, X } from 'lucide-react';
import { DRAW_LEVELS, TILE_TEMPLATES, TILE_TEMPLATE_GROUPS, decodeTiles, drawTiles, maxTilePoints, tileRoute, type DrawLevel, type TileBoard, type TileTemplateGroup } from '@lacor/physics-arena';
import { TrackPicture } from './TileArt.js';
import { MAX_SAVED_TRACKS, readTracks, saveTracks, savedOf, type SavedTrack } from './trackShelf.js';

type Tab = TileTemplateGroup | 'minhas';
const TABS: [Tab, string][] = [['treino', 'Treinos'], ['facil', 'Fáceis'], ['medio', 'Médias'], ['dificil', 'Difíceis'], ['resgate', 'Com resgate'], ['volta', 'Em voltas'], ['minhas', 'Minhas pistas']];

function Card({ name, code, onPick, onRemove }: { name: string; code: string; onPick: (board: TileBoard) => void; onRemove?: () => void }) {
  const board = useMemo(() => decodeTiles(code)!, [code]);
  return (
    <div className="relative">
      <button type="button" data-testid="gallery-track" onClick={() => onPick(board)} className="group w-full rounded-lg border border-line bg-raised hover:border-accent text-left overflow-hidden focus-visible:border-accent">
        <span className="block aspect-[4/3] bg-[#dfe5ec] p-1 transition-transform duration-300 group-hover:scale-[1.03]">
          <TrackPicture board={board} />
        </span>
        <span className="block px-2.5 py-2">
          <strong className="block font-medium text-ink leading-tight">{name}</strong>
          <span className="text-[11px] text-ink-2">
            {tileRoute(board).steps.length} ladrilhos, até {maxTilePoints(board)} pontos
          </span>
        </span>
      </button>
      {onRemove && (
        <button type="button" aria-label={`Apagar ${name}`} onClick={onRemove} className="absolute top-1.5 right-1.5 p-1.5 rounded bg-panel text-ink-2 hover:text-danger-ink">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/** Coleção de pistas: prontas, sorteadas na hora e as que a pessoa guardou. */
export function TrackGallery({ current, onPick, onEmpty, onClose }: { current: TileBoard | null; onPick: (board: TileBoard) => void; onEmpty: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('treino');
  const [mine, setMine] = useState<SavedTrack[]>(readTracks);
  const [name, setName] = useState('');
  const keep = (tracks: SavedTrack[]) => {
    setMine(tracks);
    saveTracks(tracks);
  };
  const tabs = (on: boolean) => `min-h-8 px-3 rounded-full ${on ? 'bg-accent-solid text-white' : 'bg-raised text-ink-2 hover:text-ink'}`;
  return (
    <div role="dialog" aria-label="Pistas prontas" data-testid="track-gallery" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }} className="absolute inset-0 z-10 bg-panel p-3 flex flex-col gap-3 overflow-y-auto">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[14px] font-medium text-ink mr-auto">Escolha uma pista</h2>
        <button type="button" onClick={onEmpty} className="min-h-8 px-3 rounded bg-raised text-ink">Começar do zero</button>
        <button type="button" autoFocus aria-label="Fechar" onClick={onClose} className="min-h-8 px-2 rounded bg-raised text-ink"><X className="w-4 h-4" /></button>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 p-2.5">
        <p className="mr-auto text-ink"><strong className="font-medium">Pista surpresa.</strong> Como na prova, ninguém viu antes.</p>
        {(Object.keys(DRAW_LEVELS) as DrawLevel[]).map((level) => (
          <button key={level} type="button" data-testid={`draw-${level}`} onClick={() => onPick(drawTiles(level, Math.floor(Math.random() * 2 ** 31)))} className="min-h-8 px-3 rounded bg-accent-solid hover:bg-accent-solid/85 text-white inline-flex items-center gap-1.5">
            <Dices className="w-3.5 h-3.5" /> {DRAW_LEVELS[level]}
          </button>
        ))}
      </div>
      <div role="tablist" aria-label="Grupos de pistas" className="flex flex-wrap gap-1.5">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" data-testid={`gallery-${id}`} aria-selected={tab === id} onClick={() => setTab(id)} className={tabs(tab === id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'minhas' ? (
        <form
          className="flex flex-wrap gap-2 items-center"
          onSubmit={(e) => {
            e.preventDefault();
            if (current) keep([savedOf(name, current), ...mine]);
            setName('');
          }}
        >
          <input data-testid="gallery-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Nome da pista" aria-label="Nome da pista" className="flex-1 min-w-40 max-w-xs h-8 bg-input border border-line rounded px-2 text-ink" />
          <button type="submit" data-testid="gallery-save" disabled={!current || mine.length >= MAX_SAVED_TRACKS} className="min-h-8 px-3 rounded bg-raised text-ink inline-flex items-center gap-1.5 disabled:opacity-50">
            <Save className="w-3.5 h-3.5" /> Guardar a pista da mesa
          </button>
          <span className="text-ink-2">{current ? 'Ficam guardadas neste aparelho.' : 'Termine a pista da mesa para poder guardar.'}</span>
        </form>
      ) : (
        <p className="text-ink-2">{TILE_TEMPLATE_GROUPS[tab]}</p>
      )}
      <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
        {tab === 'minhas'
          ? mine.map((t, i) => <Card key={`${i}${t.code}`} name={t.name} code={t.code} onPick={onPick} onRemove={() => keep(mine.filter((_, k) => k !== i))} />)
          : TILE_TEMPLATES.filter((t) => t.group === tab).map((t) => <Card key={t.id} name={t.name} code={t.code} onPick={onPick} />)}
      </div>
    </div>
  );
}
