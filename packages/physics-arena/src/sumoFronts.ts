import type { SumoBuild } from './sumoBuild.js';

/**
 * Formatos da garra: a parte da frente, onde um robô encontra o outro. O contorno daqui é o que se
 * desenha e o que encosta, então cunha desvia, boca segura e dente entra em vão porque a forma manda.
 */
export const SUMO_FRONT_IDS = [
  'reta', 'chanfrada', 'diagonal', 'quilha', 'proa',
  'boca', 'concha', 'garra', 'cacamba',
  'dupla', 'tripla', 'garfo', 'tridente', 'pente',
  'articulada', 'mola', 'degrau',
  'escudo', 'parachoque', 'rolete',
  'bracos', 'bandeiras',
] as const;
export type SumoFrontId = (typeof SUMO_FRONT_IDS)[number];
export type SumoFrontKind = 'reta' | 'segura' | 'dentes' | 'chao' | 'defesa' | 'abre';

/** Um ponto do contorno: de -1 (esquerda) a 1 (direita), e quantos mm atrás da linha da frente. */
export type FrontPoint = readonly [k: number, backMm: number];

export interface SumoFront {
  name: string;
  kind: SumoFrontKind;
  hint: string;
  /** Contra o que ela sofre. */
  weak: string;
  /** Peso a mais ou a menos que o da rampa reta. */
  grams: number;
  outline: readonly FrontPoint[];
  /** Quanto levanta, comparada com a rampa reta. */
  lift: number;
  /** Rapidez para entrar por baixo, comparada com a rampa reta. */
  rate: number;
  /** De 0 a 1: quanto a ponta encosta sozinha no chão, sem depender da folga e do ajuste. */
  follow: number;
  /** Quanto do levantamento do outro passa quando ele entra de frente. Placa em pé barra quase tudo. */
  guard: number;
  /** Altura da ponta a mais, em mm. */
  upMm: number;
  /** Parte do peso do outro que passa para as rodas deste. */
  carry: number;
  /** Atrito e devolução na batida. */
  friction: number;
  bounce: number;
}

const FLAT: readonly FrontPoint[] = [[-1, 0], [1, 0]];
const BASE = { grams: 0, outline: FLAT, lift: 1, rate: 1, follow: 0, guard: 1, upMm: 0, carry: 0.35, friction: 0.12, bounce: 0.05 };

export const SUMO_FRONT_KINDS: Record<SumoFrontKind, string> = {
  reta: 'Lisas',
  segura: 'Que seguram',
  dentes: 'Divididas e com dentes',
  chao: 'Que buscam o chão',
  defesa: 'De defesa',
  abre: 'Que abrem na largada',
};

export const SUMO_FRONTS: Record<SumoFrontId, SumoFront> = {
  reta: { ...BASE, name: 'Reta', kind: 'reta', hint: 'A clássica: usa a largura toda e levanta bem.', weak: 'Batida de lado, que escapa da ponta.' },
  chanfrada: { ...BASE, name: 'Chanfrada', kind: 'reta', hint: 'Cantos cortados: gira perto do outro sem enroscar.', weak: 'Cantos recuados: pega menos quem vem torto.', grams: -2, outline: [[-1, 12], [-0.6, 0], [0.6, 0], [1, 12]], lift: 1, rate: 1.35 },
  diagonal: { ...BASE, name: 'Diagonal', kind: 'reta', hint: 'Um lado chega antes e faz o outro virar de lado.', weak: 'Empurra torto: precisa corrigir o rumo.', outline: [[-1, 0], [1, 14]], lift: 0.97 },
  quilha: { ...BASE, name: 'Quilha em V', kind: 'reta', hint: 'Bico no meio: desvia quem vem de frente.', weak: 'Toca num ponto só e deixa o outro escorregar.', outline: [[-1, 18], [0, 0], [1, 18]], lift: 0.95, rate: 1.3, friction: 0.06, guard: 0.6 },
  proa: { ...BASE, name: 'Proa redonda', kind: 'reta', hint: 'Curva para fora: não tem canto para o outro pegar.', weak: 'Não segura ninguém no empurrão longo.', outline: [[-1, 15], [-0.75, 7], [-0.4, 1.8], [0, 0], [0.4, 1.8], [0.75, 7], [1, 15]], lift: 0.96, rate: 1.1, friction: 0.08, guard: 0.7 },

  boca: { ...BASE, name: 'Boca em V', kind: 'segura', hint: 'Funil: leva o outro para o meio e não deixa escapar.', weak: 'De frente, só as duas pontas entram por baixo.', grams: 3, outline: [[-1, 0], [0, 16], [1, 0]], lift: 0.9, friction: 0.25 },
  concha: { ...BASE, name: 'Concha', kind: 'segura', hint: 'Curva para dentro: abraça de leve e empurra reto.', weak: 'Um pouco mais pesada.', grams: 4, outline: [[-1, 0], [-0.7, 4.5], [-0.35, 8], [0.35, 8], [0.7, 4.5], [1, 0]], lift: 0.95, friction: 0.2 },
  garra: { ...BASE, name: 'Pinça', kind: 'segura', hint: 'Dois dedos compridos: prendem a quina e o outro não gira.', weak: 'Dedos finos levantam menos.', grams: 6, outline: [[-1, 0], [-0.74, 0], [-0.6, 20], [0.6, 20], [0.74, 0], [1, 0]], lift: 0.78, friction: 0.4 },
  cacamba: { ...BASE, name: 'Caçamba', kind: 'segura', hint: 'Fundo curvo: parte do peso do outro vai para as suas rodas.', weak: 'Pesada e lenta para entrar.', grams: 12, outline: [[-1, 2], [-0.8, 0], [0.8, 0], [1, 2]], rate: 0.75, carry: 0.6, friction: 0.2 },

  dupla: { ...BASE, name: 'Dupla', kind: 'dentes', hint: 'Duas lâminas curtas: cada uma encosta melhor no chão.', weak: 'O vão do meio, onde um dente entra.', grams: -4, outline: [[-1, 0], [-0.2, 0], [-0.2, 12], [0.2, 12], [0.2, 0], [1, 0]], lift: 0.95, follow: 0.35 },
  tripla: { ...BASE, name: 'Tripla', kind: 'dentes', hint: 'Três lâminas soltas: uma pedra no dojô não levanta todas.', weak: 'Dois vãos e mais parafusos.', grams: 3, outline: [[-1, 0], [-0.42, 0], [-0.42, 9], [-0.3, 9], [-0.3, 0], [0.3, 0], [0.3, 9], [0.42, 9], [0.42, 0], [1, 0]], lift: 0.92, follow: 0.4 },
  garfo: { ...BASE, name: 'Garfo', kind: 'dentes', hint: 'Dois dentes longos e finos: entram muito rápido.', weak: 'Rampa inteira passa entre os dentes.', grams: -6, outline: [[-1, 20], [-0.68, 20], [-0.68, 0], [-0.32, 0], [-0.32, 20], [0.32, 20], [0.32, 0], [0.68, 0], [0.68, 20], [1, 20]], lift: 0.84, rate: 1.5, follow: 0.4 },
  tridente: { ...BASE, name: 'Tridente', kind: 'dentes', hint: 'O dente do meio chega antes e abre caminho.', weak: 'Os lados ficam atrás e demoram a pegar.', grams: -3, outline: [[-1, 5], [-0.6, 5], [-0.6, 14], [-0.24, 14], [-0.24, 0], [0.24, 0], [0.24, 14], [0.6, 14], [0.6, 5], [1, 5]], lift: 0.97, rate: 1.5, follow: 0.3 },
  pente: { ...BASE, name: 'Pente', kind: 'dentes', hint: 'Cinco dentes: sempre tem um por baixo, mesmo torto.', weak: 'Quatro vãos, onde os dentes do outro entram.', grams: -5, outline: [[-1, 0], [-0.8, 0], [-0.8, 9], [-0.56, 9], [-0.56, 0], [-0.34, 0], [-0.34, 9], [-0.11, 9], [-0.11, 0], [0.11, 0], [0.11, 9], [0.34, 9], [0.34, 0], [0.56, 0], [0.56, 9], [0.8, 9], [0.8, 0], [1, 0]], lift: 0.97, rate: 1.25, follow: 0.35, friction: 0.12 },

  articulada: { ...BASE, name: 'Articulada', kind: 'chao', hint: 'Presa por dobradiça: o próprio peso a deixa colada no chão.', weak: 'A dobradiça cede e levanta menos.', grams: 8, lift: 0.8, follow: 0.85 },
  mola: { ...BASE, name: 'Com mola', kind: 'chao', hint: 'Duas molas apertam a ponta no chão e amortecem a batida.', weak: 'A mola recua no empurrão e levanta menos.', grams: 7, lift: 0.9, rate: 1, follow: 0.7, bounce: 0.12 },
  degrau: { ...BASE, name: 'Dois andares', kind: 'chao', hint: 'Rampa baixa e depois outra: quem sobe na primeira não desce.', weak: 'Pesa na ponta e tira apoio das suas rodas.', grams: 9, lift: 1.2, rate: 1, carry: 0.5 },

  escudo: { ...BASE, name: 'Escudo', kind: 'defesa', hint: 'Placa em pé até o chão: quase ninguém entra por baixo.', weak: 'Levanta pouco: ganha na força das rodas.', grams: 10, lift: 0.55, follow: 0.8, friction: 0.3, guard: 0.1 },
  parachoque: { ...BASE, name: 'Para-choque', kind: 'defesa', hint: 'Borracha grossa: gruda no outro e aguenta a pancada.', weak: 'Ponta grossa: de frente, demora a erguer alguém.', grams: 5, lift: 0.7, upMm: 0.1, friction: 0.9, bounce: 0.15, guard: 0.2 },
  rolete: { ...BASE, name: 'Roletes', kind: 'defesa', hint: 'Rolinhos na frente: o empurrão do outro escorrega para o lado.', weak: 'Também não segura quem ela empurra.', grams: 6, outline: [[-1, 6], [-0.8, 0], [0.8, 0], [1, 6]], lift: 0.85, upMm: 0.1, friction: 0, guard: 0.6 },

  bracos: { ...BASE, name: 'Braços', kind: 'abre', hint: 'Abrem na largada: a frente passa de 10 para 16 cm.', weak: 'Batida na ponta do braço faz o robô girar.', grams: 14, lift: 0.94 },
  bandeiras: { ...BASE, name: 'Bandeiras', kind: 'abre', hint: 'Abrem dos lados e enganam o sensor: o outro ataca o pano.', weak: 'Contra quem já está colado, não ajudam.', grams: 5, lift: 1 },
};

/** Depois da largada, quando as partes móveis começam a abrir e quanto demoram. */
export const FRONT_OPEN_AT_SEC = 0.1;
export const FRONT_OPEN_SEC = 0.25;
/** Quanto cada braço passa do corpo, e o pano da bandeira. */
export const ARM_MM = { reach: 30, thick: 6, height: 20 } as const;
export const FLAG_MM = { from: 10, width: 46, height: 24, backMm: 22 } as const;

/** Sem rampa não há onde prender a garra. */
export const sumoFrontId = (b: Pick<SumoBuild, 'blade' | 'front'>): SumoFrontId => (b.blade === 'nenhuma' ? 'reta' : (b.front ?? 'reta'));
export const sumoFront = (b: Pick<SumoBuild, 'blade' | 'front'>): SumoFront => SUMO_FRONTS[sumoFrontId(b)];

/** Quantos mm atrás da linha da frente está o contorno neste ponto. Num degrau vale o lado de fora do corpo mais à frente. */
export function frontBackMm(outline: readonly FrontPoint[], k: number): number {
  let best = Infinity;
  for (let i = 1; i < outline.length; i++) {
    const [k0, b0] = outline[i - 1];
    const [k1, b1] = outline[i];
    if (k < k0 || k > k1) continue;
    best = Math.min(best, k1 === k0 ? Math.min(b0, b1) : b0 + ((b1 - b0) * (k - k0)) / (k1 - k0));
  }
  return best === Infinity ? outline[k < 0 ? 0 : outline.length - 1][1] : best;
}
export const frontDepthMm = (outline: readonly FrontPoint[]): number => outline.reduce((n, p) => Math.max(n, p[1]), 0);
/** No fundo de um vão entre dentes não há ponta: só a chapa, mais alta. */
export const GAP_HEIGHT_MM = 3;
