import { useEffect, useState } from 'react';
import { LEGO_PIECES, type LegoPiece } from '@lacor/schema';
import { KIT_NAMES, PIECES, PIECE_GROUPS, type PieceGroup, type PieceKit } from '../lego/pieces.js';
import { LegoKit, buildPiece } from '../scene/legoParts.js';
import { objectThumb } from '../scene/thumbnails.js';

type KitFilter = 'all' | PieceKit;
const FILTERS: Array<[KitFilter, string]> = [
  ['all', 'Todas as peças'],
  ['spike', 'SPIKE e expansão'],
  ['ev3', 'Kit EV3'],
  ['loose', KIT_NAMES.loose],
  ['team', KIT_NAMES.team],
];
/** Peça dos dois kits aparece em qualquer um deles. */
const fits = (filter: KitFilter, kit: PieceKit) => filter === 'all' || kit === filter || (kit === 'both' && (filter === 'spike' || filter === 'ev3'));

/** As cores da LEGO dizem o tamanho; aqui servem só para separar os tipos. */
const TINT: Record<PieceGroup, string> = {
  Vigas: '#0a93b8',
  'Vigas em ângulo': '#f0b90b',
  'Quadros e placas': '#0a93b8',
  Conectores: '#d8442f',
  'Ligar centrais': '#f0b90b',
  Eixos: '#0a93b8',
  Engrenagens: '#0a93b8',
  'Rodas e apoio': '#0a93b8',
  Contrapesos: '#0a93b8',
  'Para a OBR': '#f07a1a',
  Eletrônica: '#1b5fa8',
  'Feitas pela equipe': '#f07a1a',
};

function PieceThumb({ piece }: { piece: LegoPiece }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    void objectThumb(`lego-${piece}`, () => buildPiece(new LegoKit(), piece, TINT[PIECES[piece].group]), 120, 88).then((made) => on && setSrc(made));
    return () => {
      on = false;
    };
  }, [piece]);
  return <span className="block h-11 rounded bg-white/90 overflow-hidden">{src && <img src={src} alt="" className="w-full h-full object-contain" />}</span>;
}

/** Sem acento e sem maiúscula, para a busca achar de qualquer jeito. */
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const decimal = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

/** Caixa de peças: por tipo e por kit, com a foto de cada uma. Um clique põe no robô. */
export function PiecePicker({ hub, full, onPut }: { hub: 'spike' | 'ev3'; full: boolean; onPut: (piece: LegoPiece) => void }) {
  const [group, setGroup] = useState<PieceGroup>('Vigas');
  const [filter, setFilter] = useState<KitFilter>('all');
  const [search, setSearch] = useState('');
  const shown = LEGO_PIECES.filter((id) => fits(filter, PIECES[id].kit));
  const groups = PIECE_GROUPS.filter((g) => shown.some((id) => PIECES[id].group === g));
  const open = groups.includes(group) ? group : groups[0];
  const words = plain(search).split(/\s+/).filter(Boolean);
  const inGroup = (Object.keys(PIECES) as LegoPiece[])
    .filter((id) => shown.includes(id) && (words.length > 0 ? words.every((w) => plain(`${PIECES[id].name} ${PIECES[id].group}`).includes(w)) : PIECES[id].group === open))
    .slice(0, 40);
  const select = 'w-full h-8 bg-input border border-line rounded px-2 text-ink';
  return (
    <div data-testid="piece-picker" className="space-y-1.5">
      <select data-testid="piece-kit" aria-label="De qual kit" value={filter} onChange={(e) => setFilter(e.target.value as KitFilter)} className={select}>
        {FILTERS.map(([id, label]) => (
          <option key={id} value={id}>
            {label} ({LEGO_PIECES.filter((p) => fits(id, PIECES[p].kit)).length})
          </option>
        ))}
      </select>
      <input
        type="search"
        data-testid="piece-search"
        aria-label="Buscar peça"
        placeholder="Buscar: viga, pino, servo…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className={select}
      />
      <select data-testid="piece-group" disabled={words.length > 0} aria-label="Tipo de peça" value={open} onChange={(e) => setGroup(e.target.value as PieceGroup)} className={select}>
        {groups.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
      {words.length > 0 && inGroup.length === 0 && <p className="text-[11px] text-ink-2">Nenhuma peça com esse nome.</p>}
      {words.length === 0 && open === 'Ligar centrais' && <p className="text-[11px] text-ink-2 leading-snug">Chapas e torres que unem duas centrais em um robô só. Vigas comuns também servem.</p>}
      {words.length === 0 && open === 'Eletrônica' && <p className="text-[11px] text-ink-2 leading-snug">Estas peças ocupam lugar e pesam no robô. Para ler sensores no programa, ligue a placa de eletrônica em uma porta.</p>}
      <ul className="grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto pr-0.5">
        {inGroup.map((id) => {
          const { name, grams, estimated, kit } = PIECES[id];
          const other = (kit === 'spike' || kit === 'ev3') && kit !== hub;
          return (
            <li key={id}>
              <button
                type="button"
                data-testid={`piece-${id}`}
                disabled={full}
                title={`Pôr no robô: ${name}`}
                onClick={() => onPut(id)}
                className="w-full h-full p-1 rounded border border-line bg-raised/40 hover:border-accent text-left disabled:opacity-50"
              >
                <PieceThumb piece={id} />
                <span className="block mt-1 text-[11px] leading-tight text-ink">{name}</span>
                <span className="block text-[11px] leading-tight text-ink-2">
                  {estimated ? '≈ ' : ''}
                  {decimal(grams)} g{kit === 'loose' || kit === 'team' || other ? `, ${other ? `do ${KIT_NAMES[kit]}` : KIT_NAMES[kit].toLowerCase()}` : ''}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
