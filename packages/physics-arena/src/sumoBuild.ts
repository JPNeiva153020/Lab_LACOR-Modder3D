/**
 * Peças de um mini-sumô e o que elas valem na luta. Só contas exatas em qualquer máquina
 * (soma, produto, divisão e raiz): os dois computadores de um duelo precisam chegar ao mesmo número.
 */
import { sumoFront, type SumoFrontId } from './sumoFronts.js';
import { mountProblems, type SumoMounts } from './sumoMounts.js';

export type SumoMotorId = 'hp30' | 'hp50' | 'hp75' | 'hp100' | 'hp150' | 'hp210' | 'comum100' | 'tt';
export type SumoTireId = 'plastico' | 'borracha' | 'espuma' | 'poliuretano' | 'silicone';
export type SumoBatteryId = 'lipo_2s' | 'lipo_2s_mini' | 'nimh_5x' | 'aaa_4x';
export type SumoChassisId = 'aluminio' | 'aco' | 'acrilico' | 'carbono' | 'impresso';
export type SumoBladeId = 'aco' | 'estilete' | 'aluminio' | 'impressa' | 'nenhuma';
export type SumoShellId = 'aberto' | 'capota' | 'grade' | 'aleta';
export type SumoEyeId = 'front' | 'diagonal' | 'side' | 'rear';

export interface SumoBuild {
  chassis: SumoChassisId;
  widthMm: number;
  lengthMm: number;
  motor: SumoMotorId;
  /** Quatro motores movem quatro rodas. */
  motorCount: 2 | 4;
  battery: SumoBatteryId;
  wheelMm: number;
  tire: SumoTireId;
  /** Eixo das rodas a partir do centro, em mm. Positivo fica atrás. */
  axleMm: number;
  /** Material da garra. */
  blade: SumoBladeId;
  /** Formato da garra; sem escolha, reta. */
  front?: SumoFrontId | null;
  bladeDeg: number;
  /** Folga entre a ponta da rampa e o chão. */
  bladeGapMm: number;
  rearBlade: boolean;
  /** Chapas laterais quase no chão. */
  skirts: boolean;
  ballastG: number;
  /** Onde fica o lastro, a partir do centro. Positivo fica atrás. */
  ballastMm: number;
  eyes: Record<SumoEyeId, boolean>;
  eyeRangeCm: number;
  /** Sensores de borda: só na frente ou nos quatro cantos. */
  edges: 2 | 4;
  /** Montagem feita à mão. Com ela, valem estes lugares e pesos no lugar do lastro e dos olhos de cima. */
  mounts?: SumoMounts | null;
  /** Carenagem e pintura. A cor é só aparência; a carenagem pesa. */
  look?: { shell: SumoShellId; color: string } | null;
}

interface MotorPart {
  name: string;
  hint: string;
  /** Sem carga e travado, em 6 V. Valores aproximados dos micromotores vendidos para sumô. */
  rpm: number;
  stallKgCm: number;
  stallA: number;
  grams: number;
}

export const SUMO_MOTORS: Record<SumoMotorId, MotorPart> = {
  hp30: { name: 'N20 HP 30:1', hint: 'Muito rápido, pouca força', rpm: 1000, stallKgCm: 0.57, stallA: 1.6, grams: 10 },
  hp50: { name: 'N20 HP 50:1', hint: 'Rápido', rpm: 630, stallKgCm: 0.86, stallA: 1.6, grams: 10 },
  hp75: { name: 'N20 HP 75:1', hint: 'Equilibrado', rpm: 410, stallKgCm: 1.3, stallA: 1.6, grams: 10 },
  hp100: { name: 'N20 HP 100:1', hint: 'Forte', rpm: 310, stallKgCm: 1.7, stallA: 1.6, grams: 10 },
  hp150: { name: 'N20 HP 150:1', hint: 'Muito forte, lento', rpm: 210, stallKgCm: 2.4, stallA: 1.6, grams: 10 },
  hp210: { name: 'N20 HP 210:1', hint: 'O mais forte e o mais lento', rpm: 150, stallKgCm: 3, stallA: 1.6, grams: 10 },
  comum100: { name: 'N20 comum 100:1', hint: 'Barato, com metade da força do HP', rpm: 220, stallKgCm: 0.94, stallA: 0.67, grams: 10 },
  tt: { name: 'Motor TT amarelo', hint: 'Didático, fraco e pesado', rpm: 140, stallKgCm: 0.8, stallA: 0.8, grams: 30 },
};
export const SUMO_TIRES: Record<SumoTireId, { name: string; hint: string; mu: number; grams: number }> = {
  plastico: { name: 'Plástico duro', hint: 'Escorrega cedo', mu: 0.45, grams: 3 },
  borracha: { name: 'Borracha', hint: 'Boa aderência', mu: 0.8, grams: 5 },
  espuma: { name: 'Espuma', hint: 'Muito leve, agarra um pouco mais que a borracha', mu: 0.9, grams: 2 },
  poliuretano: { name: 'Poliuretano', hint: 'Dura mais, quase igual ao silicone', mu: 1, grams: 8 },
  silicone: { name: 'Silicone moldado', hint: 'Agarra mais, o usual em competição', mu: 1.1, grams: 7 },
};
export const SUMO_BATTERIES: Record<SumoBatteryId, { name: string; hint: string; volts: number; ohm: number; grams: number }> = {
  lipo_2s: { name: 'LiPo 2S (7,4 V)', hint: 'Leve e forte', volts: 7.4, ohm: 0.08, grams: 32 },
  lipo_2s_mini: { name: 'LiPo 2S pequena', hint: 'Metade do peso, perde um pouco de força', volts: 7.4, ohm: 0.18, grams: 17 },
  nimh_5x: { name: '5 NiMH AAA (6 V)', hint: 'Recarregável, estável e pesada', volts: 6, ohm: 0.15, grams: 62 },
  aaa_4x: { name: '4 pilhas AAA (6 V)', hint: 'Cai a tensão quando força', volts: 6, ohm: 0.6, grams: 46 },
};
export const SUMO_CHASSIS: Record<SumoChassisId, { name: string; hint: string; grams: number }> = {
  aluminio: { name: 'Alumínio', hint: 'Pesado e baixo', grams: 95 },
  aco: { name: 'Aço', hint: 'O mais pesado: quase dispensa lastro', grams: 150 },
  acrilico: { name: 'Acrílico', hint: 'Barato e fácil de cortar', grams: 72 },
  carbono: { name: 'Fibra de carbono', hint: 'Leve: sobra peso para o lastro', grams: 48 },
  impresso: { name: 'Impresso em 3D', hint: 'Fácil de fazer', grams: 60 },
};
export const SUMO_BLADES: Record<SumoBladeId, { name: string; hint: string; grams: number; tipMm: number; cap: number }> = {
  aco: { name: 'Lâmina de aço', hint: 'Ponta fina, entra por baixo', grams: 34, tipMm: 0.2, cap: 1 },
  estilete: { name: 'Lâmina de estilete', hint: 'A ponta mais fina, mas entorta e levanta menos', grams: 20, tipMm: 0.1, cap: 0.8 },
  aluminio: { name: 'Chapa de alumínio', hint: 'Mais leve que o aço, ponta um pouco mais grossa', grams: 18, tipMm: 0.4, cap: 0.95 },
  impressa: { name: 'Rampa impressa', hint: 'Leve, ponta mais grossa', grams: 14, tipMm: 0.9, cap: 0.85 },
  nenhuma: { name: 'Sem rampa', hint: 'Não levanta o adversário', grams: 0, tipMm: 6, cap: 0 },
};
export const SUMO_SHELLS: Record<SumoShellId, { name: string; hint: string; grams: number }> = {
  aberto: { name: 'Aberto', hint: 'Peças à mostra', grams: 0 },
  capota: { name: 'Capota', hint: 'Cobertura inclinada, 9 g', grams: 9 },
  grade: { name: 'Gaiola', hint: 'Barras de proteção, 7 g', grams: 7 },
  aleta: { name: 'Aletas', hint: 'Duas aletas atrás, 4 g', grams: 4 },
};
export const SUMO_EYES: Record<SumoEyeId, { name: string; count: number }> = {
  front: { name: 'Frente', count: 2 },
  diagonal: { name: 'Diagonais', count: 2 },
  side: { name: 'Laterais', count: 2 },
  rear: { name: 'Atrás', count: 1 },
};

export const SUMO_LIMITS = {
  widthMm: [70, 100],
  lengthMm: [70, 100],
  wheelMm: [22, 40],
  axleMm: [-10, 30],
  bladeDeg: [15, 60],
  bladeGapMm: [0, 3],
  ballastG: [0, 350],
  ballastMm: [-35, 35],
  eyeRangeCm: [10, 80],
} as const;
export const SUMO_MAX_GRAMS = 500;

export const DEFAULT_SUMO_BUILD: SumoBuild = {
  chassis: 'aluminio',
  widthMm: 100,
  lengthMm: 100,
  motor: 'hp75',
  motorCount: 2,
  battery: 'lipo_2s',
  wheelMm: 32,
  tire: 'silicone',
  axleMm: 14,
  blade: 'aco',
  bladeDeg: 25,
  bladeGapMm: 0.2,
  rearBlade: false,
  skirts: false,
  ballastG: 200,
  ballastMm: 10,
  eyes: { front: true, diagonal: true, side: false, rear: false },
  eyeRangeCm: 60,
  edges: 2,
};

const G = 9.81;
/** Placa, ponte H, módulo de largada, parafusos e fios. */
const ELECTRONICS_G = 45;
/** Com a montagem à mão, a eletrônica se divide entre a placa, a ponte H e o que fica preso no chassi. */
const BOARD_G = 25;
const DRIVER_G = 8;
const EYE_G = 4;
const EDGE_G = 1.5;
const SKIRTS_G = 18;

export interface SumoSpec {
  massG: number;
  /** De onde vem o peso, do maior para o menor. */
  parts: { name: string; grams: number }[];
  /** Centro de massa a partir do centro do robô, em mm; positivo atrás. */
  centerMm: number;
  /** Centro de massa para o lado; positivo à direita. Torto, uma roda agarra mais que a outra. */
  sideOffMm: number;
  /** Parte do peso que cai sobre as rodas; o resto arrasta na rampa ou no apoio de trás. */
  wheelShare: number;
  /** Altura da ponta da rampa, do lado e da traseira. */
  frontMm: number;
  sideMm: number;
  rearMm: number;
  /** De 0 a 1: quanto a rampa consegue levantar. */
  bladeCap: number;
  rearCap: number;
  topSpeedMs: number;
  /** Força das rodas: o que os motores dão e o que o pneu segura. */
  motorN: number;
  gripN: number;
  mu: number;
}

/** massG troca o peso somado das peças: vale para robô que veio de um projeto. */
export function sumoSpec(b: SumoBuild, massG?: number): SumoSpec {
  const motor = SUMO_MOTORS[b.motor];
  const tire = SUMO_TIRES[b.tire];
  const battery = SUMO_BATTERIES[b.battery];
  const blade = SUMO_BLADES[b.blade];
  const front = sumoFront(b);
  const four = b.motorCount === 4;
  const eyes = (Object.keys(SUMO_EYES) as SumoEyeId[]).reduce((n, id) => n + (b.eyes[id] ? SUMO_EYES[id].count : 0), 0);
  const nose = -b.lengthMm / 2;
  const area = (b.widthMm * b.lengthMm) / 10_000;
  const m = b.mounts;
  const pieces: [name: string, grams: number, atMm: number, sideMm?: number][] = [
    ['Chassi', SUMO_CHASSIS[b.chassis].grams * area, 0],
    ['Motores', m && !m.motors ? 0 : motor.grams * b.motorCount, four ? 0 : b.axleMm],
    ['Rodas', m && !m.motors ? 0 : tire.grams * b.motorCount * (b.wheelMm / 32), four ? 0 : b.axleMm],
    ...(m
      ? ([
          ['Bateria', m.battery ? battery.grams : 0, m.battery?.z ?? 0, m.battery?.x],
          ['Placa Arduino', m.board ? BOARD_G : 0, m.board?.z ?? 0, m.board?.x],
          ['Ponte H', m.driver ? DRIVER_G : 0, m.driver?.z ?? 0, m.driver?.x],
          ['Fios e parafusos', ELECTRONICS_G - BOARD_G - DRIVER_G, 0],
        ] satisfies [string, number, number, number?][])
      : ([
          ['Bateria', battery.grams, 8],
          ['Eletrônica', ELECTRONICS_G, 8],
        ] satisfies [string, number, number][])),
    ['Garra', ((blade.grams + front.grams) * b.widthMm) / 100, nose + 12],
    ['Rampa de trás', b.rearBlade ? (blade.grams * b.widthMm) / 100 : 0, -nose - 12],
    ['Chapas laterais', b.skirts ? SKIRTS_G : 0, 0],
    ['Carenagem', b.look ? SUMO_SHELLS[b.look.shell].grams : 0, 0],
    ...(m
      ? [
          ['Sensores de borda', b.edges * EDGE_G, -20] as [string, number, number],
          ...Object.values(m.eyes).flatMap((e): [string, number, number, number][] => (e ? [['Sensor', EYE_G, e.z, e.x]] : [])),
          ...m.weights.map((w): [string, number, number, number] => ['Lastro', w.grams, w.z, w.x]),
        ]
      : [['Sensores', eyes * EYE_G + b.edges * EDGE_G, -20] as [string, number, number], ['Lastro', b.ballastG, b.ballastMm] as [string, number, number]]),
  ];
  const sum = pieces.reduce((n, p) => n + p[1], 0);
  const centerMm = pieces.reduce((n, p) => n + p[1] * p[2], 0) / sum;
  const sideOffMm = pieces.reduce((n, p) => n + p[1] * (p[3] ?? 0), 0) / sum;
  const mass = massG ?? sum;
  // Alavanca entre as rodas e a ponta que encosta no chão
  const wheelShare = four
    ? 1
    : centerMm <= b.axleMm
      ? (centerMm - nose) / (b.axleMm - nose)
      : (-nose - centerMm) / Math.max(8, -nose - b.axleMm);
  // Com quatro rodas o robô não apoia a rampa no chão
  const lifted = four ? 0.9 : 0;
  const cap = blade.cap * (1 - Math.max(0, b.bladeDeg - 20) / 80);
  const radiusM = b.wheelMm / 2000;
  const boost = battery.volts / 6;
  const gripN = tire.mu * (mass / 1000) * G * wheelShare;
  return {
    massG: mass,
    parts: [...pieces.reduce((all, [name, grams]) => all.set(name, (all.get(name) ?? 0) + grams), new Map<string, number>())]
      .filter((p) => p[1] > 0)
      .map(([name, grams]) => ({ name, grams }))
      .sort((x, y) => y.grams - x.grams),
    centerMm,
    sideOffMm,
    wheelShare: Math.max(0.2, Math.min(1, wheelShare)),
    frontMm: blade.tipMm + (blade.cap > 0 ? (b.bladeGapMm + lifted) * (1 - front.follow) + front.upMm : 0),
    sideMm: b.skirts ? 1.2 : 4.5,
    rearMm: b.rearBlade && blade.cap > 0 ? blade.tipMm + b.bladeGapMm + lifted : 4.5,
    bladeCap: cap * front.lift,
    rearCap: b.rearBlade ? cap : 0,
    topSpeedMs: ((motor.rpm * boost) / 60) * 2 * Math.PI * radiusM,
    motorN: (motor.stallKgCm * 0.0980665 * boost * b.motorCount) / radiusM,
    gripN,
    mu: tire.mu,
  };
}

/** O que impede o robô de passar na inspeção. */
export function sumoProblems(b: SumoBuild, spec = sumoSpec(b)): string[] {
  const problems: string[] = [];
  if (spec.massG > SUMO_MAX_GRAMS) {
    problems.push(`Passou ${Math.ceil(spec.massG - SUMO_MAX_GRAMS)} g do limite de ${SUMO_MAX_GRAMS} g. Tire lastro ou troque uma peça.`);
  }
  if (b.motorCount === 4 && b.wheelMm * 2 > b.lengthMm - 12) problems.push('Quatro rodas deste tamanho não cabem no comprimento.');
  if (b.mounts) problems.push(...mountProblems(b, b.mounts));
  return problems;
}

/** Conselhos: o robô luta mesmo assim. */
export function sumoAdvice(b: SumoBuild, spec = sumoSpec(b)): string[] {
  const tips: string[] = [];
  if (spec.massG < 440) tips.push(`Sobram ${Math.floor(SUMO_MAX_GRAMS - spec.massG)} g. Mais lastro dá mais tração.`);
  if (spec.wheelShare < 0.7) tips.push('Pouco peso nas rodas. Aproxime o lastro do eixo.');
  if (spec.motorN < spec.gripN * 1.15) tips.push('O motor trava antes de o pneu escorregar. Use mais redução ou roda menor.');
  if (b.blade === 'nenhuma') tips.push('Sem rampa, qualquer lâmina entra por baixo do robô.');
  else if (spec.frontMm > 1.5) tips.push('A ponta da garra está alta: uma lâmina mais baixa entra por baixo.');
  if (Math.abs(spec.sideOffMm) > 4) tips.push(`O peso está para a ${spec.sideOffMm > 0 ? 'direita' : 'esquerda'}: o robô vai puxar para um lado.`);
  if (!b.eyes.front && !b.eyes.diagonal) tips.push('Sem sensor na frente, o programa não acha o adversário.');
  return tips;
}
