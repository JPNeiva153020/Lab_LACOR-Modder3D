import { describe, expect, it } from 'vitest';
import {
  DRAW_LEVELS, TILES, TILE_KINDS, TILE_TEMPLATES, TRY_POINTS, TileRun, decodeTiles, drawTiles, emptySheet, encodeTiles, gapOf, layoutTiles, maxTilePoints,
  ruleWarnings, sheetOf, sheetTotal, tileCenter, tileRoute, tileWarnings, type DrawLevel, type Tile, type TileKind,
} from '@lacor/physics-arena';
import { LACOR_PRESETS } from '@lacor/catalog';
import { codeOf, driveTries } from './helpers/pista.js';

const { parts, wires } = LACOR_PRESETS.find((p) => p.id === 'preset-line-follower-color')!.circuit;
const laps = async (code: string) => (await driveTries(codeOf('fw-obr-completo'), 40, { track: { points: [], tiles: decodeTiles(code)! }, parts, wires })).end.lapCount;
const NEW: TileKind[] = TILE_KINDS.slice(TILE_KINDS.indexOf('sharpS')).filter((k) => k !== 'own' && !TILES[k].ramp);

describe('coleção de pistas da OBR', () => {
  it('cada ladrilho tem um código só dele', () => {
    expect(new Set(TILE_KINDS.map((k) => TILES[k].code)).size).toBe(TILE_KINDS.length);
    expect(new Set(TILE_TEMPLATES.map((t) => t.id)).size).toBe(TILE_TEMPLATES.length);
    expect(new Set(TILE_TEMPLATES.map((t) => t.name)).size).toBe(TILE_TEMPLATES.length);
  });

  it.concurrent.each(NEW)('o robô passa pelo ladrilho novo: %s', async (kind) => {
    const { code, arms } = TILES[kind];
    const turns = arms.includes(1);
    // Nas curvas, para os dois lados; nas retas, nos dois sentidos
    const codes = turns
      ? [`obr4x5/15 A5p0 A4r0 A3${code}0 B3r1 C3r1 D3f1`, `obr4x5/15 D5p0 D4r0 D3${code}1 C3r1 B3r1 A3f3`]
      : [0, 2].map((rot) => `obr3x6/15 B6p0 B5r0 B4${code}${rot} B3r0 B2r0 B1f0`);
    for (const c of codes) expect(await laps(c)).toBe(1);
  }, 60_000);

  it('a rampa com gap e o ladrilho criado também funcionam', async () => {
    expect(await laps('obr3x6/15 A6p0 A5r0 A4ug0 A3r0 A2ug2 A1f0')).toBe(1);
    expect(await laps('obr4x5/15 A5p0 A4r0 A3zz0=1e27e7k B3r1 C3r1 D3f1')).toBe(1);
  }, 30_000);

  it('guarda o ladrilho criado no texto da pista, com o trecho sem linha', () => {
    const own: Tile = { kind: 'own', rot: 1, path: { out: 3, points: [{ x: 0, z: 60, gap: true }, { x: 0, z: -40 }, { x: -140, z: 140 }] } };
    const board = { ...decodeTiles('obr3x3/15 B3p0')!, cells: Array.from({ length: 9 }, (_, i) => (i === 4 ? own : null)) };
    expect(decodeTiles(encodeTiles(board))).toEqual(board);
    expect(gapOf(own)).toBe(100);
  });

  it('o ladrilho duplo leva cada entrada para o seu lado, sem misturar as linhas', () => {
    const board = decodeTiles(TILE_TEMPLATES.find((t) => t.id === 'treino-duplos')!.code)!;
    const twice = tileRoute(board).steps.filter((t) => t.kind === 'twinCurve');
    expect(twice.map((t) => [t.heading, t.out])).toEqual([[0, 1], [2, 3]]);
    // Fora do caminho, as duas linhas aparecem inteiras
    const alone = layoutTiles(decodeTiles('obr3x3/15 A3p0 A2f0 C2dc0')!);
    expect(alone.branches).toHaveLength(16);
  });

  it('só avisa do gap grande e do ladrilho de treino na prova em que não pode', () => {
    const board = decodeTiles('obr3x6/15 A6p0 A5gb0 A4gc0 A3n0 A2r0 A1f0')!;
    expect(ruleWarnings(board, 'livre')).toEqual([]);
    expect(ruleWarnings(board, 'regional1')).toHaveLength(3);
    expect(ruleWarnings(board, 'regional2').join()).toMatch(/A3: Detritos.*A4: gap de 20 cm/);
    expect(ruleWarnings(board, 'nacional2')).toHaveLength(1);
  });

  it.each(Object.keys(DRAW_LEVELS) as DrawLevel[])('sorteio %s: sempre uma pista completa, e a mesma para a mesma semente', (level) => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 150; seed++) {
      const board = drawTiles(level, seed);
      const code = encodeTiles(board);
      expect(tileRoute(board).problem).toBeNull();
      expect(tileWarnings(board)).toEqual([]);
      expect(ruleWarnings(board, 'regional2')).toEqual([]);
      expect(encodeTiles(decodeTiles(code)!)).toBe(code);
      expect(tileRoute(board).steps.some((t) => t.kind === 'room')).toBe(level === 'completa');
      expect(code.length).toBeLessThan(1000);
      seen.add(code);
    }
    expect(seen.size).toBe(150);
    expect(encodeTiles(drawTiles(level, 7))).toBe(encodeTiles(drawTiles(level, 7)));
  });
});

describe('pontos do manual', () => {
  const board = decodeTiles('obr3x6/15 B6p0 B5r0 B4r0* B3g0 B2r0* B1f0')!;
  const walk = (run: TileRun, from: number, to: number) => {
    for (let i = from; i <= to; i++) {
      const { x, z } = tileCenter(board, tileRoute(board).steps[i].cell);
      run.update(x, z, i);
    }
  };

  it('5, 3, 1 ou 0 pontos por ladrilho, conforme a tentativa', () => {
    TRY_POINTS.forEach((each, failures) => {
      const run = new TileRun(board);
      walk(run, 0, 1);
      for (let k = 0; k < failures; k++) {
        run.retry();
        walk(run, 0, 1);
      }
      expect(run.report().attempt).toBe(failures + 1);
      walk(run, 2, 2);
      expect(run.report()).toMatchObject({ tilePoints: 5 + 2 * each, attempt: 1 });
    });
  });

  it('a súmula preenchida pela pista dá o mesmo total que o simulador', () => {
    for (const { code, group } of TILE_TEMPLATES) {
      if (group === 'volta') continue;
      const tiles = decodeTiles(code)!;
      const sheet = { ...sheetOf(tiles), rescued: 0 };
      expect(sheetTotal(sheet).total).toBe(maxTilePoints(tiles));
    }
  });

  it('desconta as falhas da chegada, multiplica o resgate e arredonda para cima', () => {
    const sheet = { ...emptySheet(), start: true, finish: true, sections: [{ tiles: 4, attempt: 2 as const }, { tiles: 3, attempt: 0 as const }], lateFailures: 1, rescued: 2, swapped: 1 };
    sheet.hazards.gap = 1;
    // (5 + 4 × 3 + 10 + 60 − 2 × 5) × 1,3² × 1,1 = 143,14…
    expect(sheetTotal(sheet)).toMatchObject({ failures: 2, tiles: 17, hazards: 10, finish: 50, total: 144 });
    expect(sheetTotal({ ...emptySheet(), start: true, surprise: true }).total).toBe(8);
  });
});
