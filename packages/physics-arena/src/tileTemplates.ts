import type { DrawLevel } from './tileDraw.js';

export type TileTemplateGroup = 'treino' | 'facil' | 'medio' | 'dificil' | 'resgate' | 'volta';
export const TILE_TEMPLATE_GROUPS: Record<TileTemplateGroup, string> = {
  treino: 'Treinos, uma habilidade por vez',
  facil: 'Provas fáceis',
  medio: 'Provas médias',
  dificil: 'Provas difíceis',
  resgate: 'Provas completas, com Sala de Resgate',
  volta: 'Treino em voltas',
};
/** Que sorteio combina com cada grupo. */
export const GROUP_DRAW: Partial<Record<TileTemplateGroup, DrawLevel>> = { facil: 'facil', medio: 'medio', dificil: 'dificil', resgate: 'completa' };

export interface TileTemplate {
  id: string;
  group: TileTemplateGroup;
  name: string;
  code: string;
}

export const tileTemplate = (id: string): TileTemplate => TILE_TEMPLATES.find((t) => t.id === id)!;

/** Pistas prontas. O robô de exemplo completa todas: tests/pista-ladrilhos.test.ts. */
export const TILE_TEMPLATES: TileTemplate[] = [
  { id: 'treino-curvas', group: 'treino', name: 'Curvas de todo tipo', code: 'obr5x5/15 A5p0 A4r0 A3w0 A2r0* A1c0 B1di1 B2r2 B3b2 B4r2* B5cc3 C5cc2* C4co0 C3r0 C2r0* C1q0 D1cd1 D2r2 D3d2 D4r2* D5vl3 E5c2 E4w0 E3r0 E2r0 E1f0' },
  { id: 'treino-zigue', group: 'treino', name: 'Zigue-zagues e escadas', code: 'obr5x5/15 A5p0 A4zl0 A3r0* A2z0 A1c0 B1c1 B2r2 B3es2 B4r2* B5q3 C5q2 C4e0 C3r0 C2st0 C1c0 D1c1 D2r2* D3v2 D4r2 D5q3 E5q2 E4mu0 E3r0* E2sq0 E1f0' },
  { id: 'treino-gaps', group: 'treino', name: 'Gaps de 5 a 15 cm', code: 'obr5x5/15 A5p0 A4ga0 A3r0* A2g0 A1c0 B1c1 B2r2 B3gf2 B4r2* B5c3 C5c2 C4h0 C3r0 C2gt0 C1q0 D1q1 D2r2* D3gb2 D4r2 D5c3 E5c2 E4r0 E3gb0 E2r0* E1f0' },
  { id: 'treino-verdes', group: 'treino', name: 'Marcas verdes e cruzamentos', code: 'obr5x5/15 A5p0 A4r0 A3x0 A2r0* A1x0:2 B1q1 B2r2 B3r2 B4r2* B5x2:4 C5c2 C4r0 C3x0 C2r0 C1x0:2 D1c1* D2r2* D3r2 D4x2 D5x2:4 E5q2 E4r0 E3r0* E2r0 E1f0' },
  { id: 'treino-rotatoria', group: 'treino', name: 'Rotatórias', code: 'obr5x5/15 A5p0 A4r0 A3r0 A2r0* A1ra0 B1c1 B2r2 B3rb2 B4r2* B5c3* C5rc2 C4r0 C3r0 C2r0 C1c0 D1c1 D2r2* D3rb2 D4r2 D5c3 E5c2 E4r0 E3rb0 E2r0 E1f0' },
  { id: 'treino-lombadas', group: 'treino', name: 'Lombadas e gangorra', code: 'obr5x5/15 A5p0 A4l0 A3r0* A2m0 A1c0 B1c1 B2r2 B3i2 B4r2* B5k3 C5k2 C4r0* C3lt0 C2r0 C1c0 D1c1 D2r2* D3s2 D4r2 D5k3 E5c2 E4l0 E3r0* E2m0 E1f0' },
  { id: 'treino-altura', group: 'treino', name: 'Rampas e pista no alto', code: 'obr5x5/15 A5p0 A4u0 A3r0 A2u2 A1c0 B1c1 B2r2* B3ug2 B4r2 B5c3 C5c2* C4r0 C3ug2 C2r0* C1c0 D1c1 D2u2 D3r2 D4u0 D5c3 E5c2 E4r0* E3l0 E2r0 E1f0' },
  { id: 'treino-obstaculo', group: 'treino', name: 'Obstáculos e passagens', code: 'obr5x5/15 A5p0 A4r0 A3o0 A2r0* A1c0 B1c1 B2a2 B3r2 B4o2 B5c3 C5c2 C4r0* C3r0 C2a0 C1c0 D1c1 D2r2 D3o2 D4r2* D5c3 E5c2 E4a0 E3r0 E2r0 E1f0' },
  { id: 'treino-duplos', group: 'treino', name: 'Ladrilhos de duas linhas', code: 'obr3x6/15 B6p0 B5r0 B4l0 B3dc0 C3c2 C2r0* C1c1 B1c0 B2r2* A3c0 A4gf2 A5r2* A6f2' },
  { id: 'treino-duplos2', group: 'treino', name: 'Duas linhas na diagonal', code: 'obr3x6/15 B6p0 B5g0 B4r0* B3dm0 C3c2 C2l0 C1c1* B1c0 B2r2 A3cc0 A4r2* A5ga2 A6f2' },
  { id: 'facil', group: 'facil', name: 'Gaps, lombadas e curvas', code: 'obr7x5/15 A5p0 A4g0 A3l0 A2r0* A1q0 B1r1 C1z1 D1q1 D2r0 D3q3 E3g1 F3r1* G3q1 G4l0 G5f2' },
  { id: 'facil-2', group: 'facil', name: 'Prova fácil 2', code: 'obr6x5/15 A1q0* B1g3 C1r3 D1l3 E1p3 A2r2 A3x2 A4r2 E4f3 F4c1 A5cc3* B5l1 C5r1 D5r1 E5l1 F5q2*' },
  { id: 'facil-3', group: 'facil', name: 'Prova fácil 3', code: 'obr6x5/15 E1cc0* F1cc1 E2d2 F2x0 E3l2 F3r0 A4p1 B4c1 C4f3 D4r3* E4c2 F4r0* B5cc3 C5r1* D5r1 E5ga1 F5q2' },
  { id: 'facil-4', group: 'facil', name: 'Prova fácil 4', code: 'obr6x5/15 C1c0 D1g3 E1p3 C2cc3* D2r1 E2r1 F2c1 E3c0 F3q2* A4f0 E4r2 A5c3 B5x3 C5r3* D5l3 E5c2' },
  { id: 'facil-5', group: 'facil', name: 'Prova fácil 5', code: 'obr6x5/15 A1c0 B1r1* C1q1 A2g0 C2q3 D2r1 E2c1* A3p0 B3x3:4 C3r3 D3l3 E3cc2 A4f0 B4r2* A5cc3 B5q2' },
  { id: 'medio', group: 'medio', name: 'Rampa, marca verde e gangorra', code: 'obr7x5/15 A5p0 A4u0 A3r0 A2u2 A1c0 B1r1* C1o1 D1t0:4 D2s0 D3r0* D4g0 D5q3 E5l1 F5w1 G5q2 G4r0 G3f0' },
  { id: 'curvas', group: 'medio', name: 'Serra, meia-lua e curva em V', code: 'obr7x5/15 A5p0 A4e0 A3b0 A2v0 A1j0 B1r1* C1k1 C2i0 C3n0 C4y0 C5c3 D5r1* E5k2 E4g0 E3b2 E2e0 E1f0' },
  { id: 'medio-3', group: 'medio', name: 'Prova média 3', code: 'obr7x6/15 A1cc0 B1gf3 C1r3* D1x3 E1r3 F1s3 G1p3 A2r2 B2cc0* C2q1 A3x2 B3z2 C3m0 A4r2* B4f2 C4cd3 D4q1* A5g2 D5u2 A6cc3 B6r1 C6u1 D6q2' },
  { id: 'medio-4', group: 'medio', name: 'Prova média 4', code: 'obr7x6/15 A1q0 B1r1 C1u3 D1r1* E1i1 F1r1 G1cc1 A2r0 D2q0 E2x3 F2r3 G2cc2* A3u0 D3x2 F3c0 G3q1* A4r0 D4cc3* E4s1 F4cd2 G4f2 A5p0' },
  { id: 'medio-5', group: 'medio', name: 'Prova média 5', code: 'obr7x6/15 A1c0 B1f1 A2r0* A3u2 C3p1 D3o1 E3r1 F3o1 G3cd1* A4q3 B4r3 C4u3 D4r3* E4r3 F4q1 G4l2 F5r0 G5r2 F6q3* G6x2:2' },
  { id: 'medio-6', group: 'medio', name: 'Prova média 6', code: 'obr7x6/15 A1q0 B1s3 C1cc1 A2r2 C2cc3* D2x0:4 A3q3* B3f1 C3c0 D3q2 B4x0:2 C4cc2* E4p2 A5q0 B5c2 E5g2 A6cd3* B6u1 C6r3 D6u3 E6c2' },
  { id: 'dificil', group: 'dificil', name: 'Passagem, beco sem saída e obstáculo', code: 'obr8x6/20 A6p0 A5u0 A4l0 A3r0 A2u2 A1q0 B1h1 C1a1 D1r1* E1t0:4 E2s0 E3x0 E4r0* E5x0:2 E6t2:6 F5o1 G5r1* H5q2 H4g0 H3w0 H2r0* H1f0' },
  { id: 'armadilhas', group: 'dificil', name: 'Detritos e corredor no alto', code: 'obr8x6/20 A6p0 A5i0 A4u0 A3r0* A2n0 A1q0 B1y1 C1u3 D1r1* E1k1 E2e0 E3m0 E4j3 F4i1 G4r1* H4q2 H3s0 H2r0* H1f0' },
  { id: 'dificil-3', group: 'dificil', name: 'Prova difícil 3', code: 'obr9x7/20 B1q0 C1rb1 D1di1* B2r0 D2r2 E2c0* F2r1 G2r1 H2u1 I2q1 A3q0* B3x1:4 D3x2:4 E3q2 I3r2 A4zf0 E4cd0 F4p3 I4u0 A5r0 E5r2 H5c0 I5c2* A6a0 E6x2 F6di0* G6o3 H6vl2 A7di3* B7s3 C7r3 D7x3 E7c2* F7q3 G7f1' },
  { id: 'dificil-4', group: 'dificil', name: 'Prova difícil 4', code: 'obr9x7/20 A1q0 B1u3 C1q1 D1q0 E1q1* F1c0 G1r3* H1q1 A2q3 B2q1 C2r0* D2x2 E2x3:2 F2c2 H2s0 A3f0 B3u0 C3x3:2 D3q2 G3c0* H3q2 A4di3 B4vl2* G4r0 A5q0 B5x1:2 G5lt0 A6p0 B6q3* C6u1 D6r1 E6u3 F6r1* G6c2' },
  { id: 'dificil-5', group: 'dificil', name: 'Prova difícil 5', code: 'obr9x7/20 A1q0 B1m1 C1f1 H1di0 I1x0:4 A2a0 D2q0 E2di1 G2x3:4 H2q2 I2r0* A3r0* D3r2 E3r0* G3r2* I3g0 A4o0 D4r2* E4u2 G4q3 H4vl1 I4r0 A5r0 D5u2 E5q3 F5u3 G5r3* H5q2 I5p0 A6cd3 B6c1 D6r2 B7cd3* C7u1 D7q2' },
  { id: 'dificil-6', group: 'dificil', name: 'Prova difícil 6', code: 'obr9x7/20 B1p1 C1u1 D1r1 E1q1 H1vl0 I1c1* A2q0 B2gt3 C2r3* D2u1 E2q2 F2c0* G2r1 H2vl2 I2u2 A3q3 B3q1* F3r0 I3r2 B4r2 F4x0 I4u0 B5gt2 F5r0 G5q0 H5x3 I5q2* B6c3 C6x1:2 E6q0 F6q2* G6f2 C7c3* D7r1 E7cd2' },
  { id: 'resgate', group: 'resgate', name: 'Percurso e Sala de Resgate', code: 'obr8x5/15 A5p0 A4g0 A3l0 A2r0* A1q0 B1o1 C1r1 D1r1* E1r1 E4r1* D4l1 C4g1 B4f3 R5,0,0' },
  { id: 'resgate-2', group: 'resgate', name: 'Prova completa 2', code: 'obr9x6/15 A1q0 B1u3 C1cc1* A2u0 B2q0 C2q2 E2x0:2 F2r1 A3r0 B3l2 E3c3 F3cc1 A4o0 B4c3* C4x1 D4r1 E4m1 F4q2* A5r0* D5q0 E5r3 F5a3 A6q3 B6o3 C6p3 D6f2 R6,1,0' },
  { id: 'resgate-3', group: 'resgate', name: 'Prova completa 3', code: 'obr9x6/15 C1cc0 D1q1* A2c0* B2x1 C2q2 D2u2 E2cc0* F2s1 A3r0 D3r2 E3r0 A4r0 D4u0 E4es0 A5s0 D5q3* E5cc2 F5cc0 A6cc3* B6r3 C6m3 D6p3 F6q3 G6r1 H6f1 R6,1,0' },
  { id: 'resgate-4', group: 'resgate', name: 'Prova completa 4', code: 'obr9x6/15 A1p1 B1q1 A2c0* B2cc2 C2f3 D2o3 E2r3 F2m3 A3r2 B3q0 C3u3 D3r1* E3cc1 A4g2 B4q3 C4u3 D4q1 E4b2 A5r2 B5x0:2 C5r1 D5c2* E5cc3 F5s1 A6q3* B6c2 R6,1,1' },
  { id: 'resgate-5', group: 'resgate', name: 'Prova completa 5', code: 'obr9x6/15 C1f3 D1s3 E1r3 F1o3 A2q0 B2u3 C2c1 D2c0 E2q1* A3r2 B3q0 C3c2* D3r0 E3r2 A4u0 B4cc3 C4p3 D4r0 E4c3 F4r1 A5r2* B5cc0 C5r1 D5c2* A6x2:4 B6c2 R6,0,1' },
  { id: 'volta', group: 'volta', name: 'Volta simples', code: 'obr5x4/15 A3p0 A2r0 A1c0 B1r1 C1g1 D1l1 E1c1 E2r0 E3s0 E4c2 D4z1 C4r1 B4d1 A4c3' },
  { id: 'volta-dificil', group: 'volta', name: 'Volta com lombadas', code: 'obr5x4/15 A3p0 A2e0 A1c0 B1i1 C1r1 D1m1 E1k1 E2b0 E3r0 E4c2 D4v1 C4n1 B4r1 A4c3' },
];
