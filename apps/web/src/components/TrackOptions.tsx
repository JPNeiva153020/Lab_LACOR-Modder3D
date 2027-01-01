import { LINE_TRACK_TEMPLATES, TILE_TEMPLATES, TILE_TEMPLATE_GROUPS, type TileTemplateGroup } from '@lacor/physics-arena';

const READY = Object.values(LINE_TRACK_TEMPLATES);

/** As pistas prontas, para dentro de um <select>. */
export function TrackOptions() {
  return (
    <>
      {READY.map((tpl) => (
        <option key={tpl.id} value={tpl.id}>
          {tpl.name}
        </option>
      ))}
      {(Object.keys(TILE_TEMPLATE_GROUPS) as TileTemplateGroup[]).map((g) => (
        <optgroup key={g} label={TILE_TEMPLATE_GROUPS[g]}>
          {TILE_TEMPLATES.filter((t) => t.group === g).map((t) => (
            <option key={t.id} value={t.code}>
              {t.name}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

/** Nome da pista pronta; null se foi desenhada por alguém. */
export const readyTrackName = (track: string): string | null => READY.find((t) => t.id === track)?.name ?? TILE_TEMPLATES.find((t) => t.code === track)?.name ?? null;
