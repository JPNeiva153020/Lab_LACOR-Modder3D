/**
 * Peças de um mini-sumô e o que elas valem na luta. Só contas exatas em qualquer máquina
 * (soma, produto, divisão e raiz): os dois computadores de um duelo precisam chegar ao mesmo número.
 */
export type SumoMotorId = 'hp30' | 'hp50' | 'hp75' | 'hp100' | 'hp150' | 'tt';
export type SumoTireId = 'plastico' | 'borracha' | 'silicone';
export type SumoBatteryId = 'lipo_2s' | 'aaa_4x';
export type SumoChassisId = 'aluminio' | 'carbono' | 'impresso';
export type SumoBladeId = 'aco' | 'impressa' | 'nenhuma';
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
  blade: SumoBladeId;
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
  tt: { name: 'Motor TT amarelo', hint: 'Didático, fraco e pesado', rpm: 140, stallKgCm: 0.8, stallA: 0.8, grams: 30 },
};
export const SUMO_TIRES: Record<SumoTireId, { name: string; hint: string; mu: number; grams: number }> = {
  plastico: { name: 'Plástico duro', hint: 'Escorrega cedo', mu: 0.45, grams: 3 },
  borracha: { name: 'Borracha', hint: 'Boa aderência', mu: 0.8, grams: 5 },
  silicone: { name: 'Silicone moldado', hint: 'Agarra mais, o usual em competição', mu: 1.1, grams: 7 },
};
export const SUMO_BATTERIES: Record<SumoBatteryId, { name: string; hint: string; volts: number; ohm: number; grams: number }> = {
  lipo_2s: { name: 'LiPo 2S (7,4 V)', hint: 'Leve e forte', volts: 7.4, ohm: 0.08, grams: 32 },
  aaa_4x: { name: '4 pilhas AAA (6 V)', hint: 'Cai a tensão quando força', volts: 6, ohm: 0.6, grams: 46 },
};
export const SUMO_CHASSIS: Record<SumoChassisId, { name: string; hint: string; grams: number }> = {
  aluminio: { name: 'Alumínio', hint: 'Pesado e baixo', grams: 95 },
  carbono: { name: 'Fibra de carbono', hint: 'Leve: sobra peso para o lastro', grams: 48 },
  impresso: { name: 'Impresso em 3D', hint: 'Fácil de fazer', grams: 60 },
};
export const SUMO_BLADES: Record<SumoBladeId, { name: string; hint: string; grams: number; tipMm: number; cap: number }> = {
  aco: { name: 'Lâmina de aço', hint: 'Ponta fina, entra por baixo', grams: 34, tipMm: 0.2, cap: 1 },
  impressa: { name: 'Rampa impressa', hint: 'Leve, ponta mais grossa', grams: 14, tipMm: 0.9, cap: 0.85 },
  nenhuma: { name: 'Sem rampa', hint: 'Não levanta o adversário', grams: 0, tipMm: 6, cap: 0 },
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
const EYE_G = 4;
const EDGE_G = 1.5;
const SKIRTS_G = 18;

export interface SumoSpec {
  massG: number;
  /** De onde vem o peso, do maior para o menor. */
  parts: { name: string; grams: number }[];
  /** Centro de massa a partir do centro do robô, em mm; positivo atrás. */
  centerMm: number;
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
  const four = b.motorCount === 4;
  const eyes = (Object.keys(SUMO_EYES) as SumoEyeId[]).reduce((n, id) => n + (b.eyes[id] ? SUMO_EYES[id].count : 0), 0);
  const nose = -b.lengthMm / 2;
  const area = (b.widthMm * b.lengthMm) / 10_000;
  const pieces: [name: string, grams: number, atMm: number][] = [
    ['Chassi', SUMO_CHASSIS[b.chassis].grams * area, 0],
    ['Motores', motor.grams * b.motorCount, four ? 0 : b.axleMm],
    ['Rodas', tire.grams * b.motorCount * (b.wheelMm / 32), four ? 0 : b.axleMm],
    ['Bateria', battery.grams, 8],
    ['Eletrônica', ELECTRONICS_G, 8],
    ['Rampa', (blade.grams * b.widthMm) / 100, nose + 12],
    ['Rampa de trás', b.rearBlade ? (blade.grams * b.widthMm) / 100 : 0, -nose - 12],
    ['Chapas laterais', b.skirts ? SKIRTS_G : 0, 0],
    ['Sensores', eyes * EYE_G + b.edges * EDGE_G, -20],
    ['Lastro', b.ballastG, b.ballastMm],
  ];
  const sum = pieces.reduce((n, p) => n + p[1], 0);
  const centerMm = pieces.reduce((n, p) => n + p[1] * p[2], 0) / sum;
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
    parts: pieces
      .filter((p) => p[1] > 0)
      .map(([name, grams]) => ({ name, grams }))
      .sort((x, y) => y.grams - x.grams),
    centerMm,
    wheelShare: Math.max(0.2, Math.min(1, wheelShare)),
    frontMm: blade.tipMm + (blade.cap > 0 ? b.bladeGapMm + lifted : 0),
    sideMm: b.skirts ? 1.2 : 4.5,
    rearMm: b.rearBlade && blade.cap > 0 ? blade.tipMm + b.bladeGapMm + lifted : 4.5,
    bladeCap: cap,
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
  return problems;
}

/** Conselhos: o robô luta mesmo assim. */
export function sumoAdvice(b: SumoBuild, spec = sumoSpec(b)): string[] {
  const tips: string[] = [];
  if (spec.massG < 440) tips.push(`Sobram ${Math.floor(SUMO_MAX_GRAMS - spec.massG)} g. Mais lastro dá mais tração.`);
  if (spec.wheelShare < 0.7) tips.push('Pouco peso nas rodas. Aproxime o lastro do eixo.');
  if (spec.motorN < spec.gripN * 1.15) tips.push('O motor trava antes de o pneu escorregar. Use mais redução ou roda menor.');
  if (b.blade === 'nenhuma') tips.push('Sem rampa, qualquer lâmina entra por baixo do robô.');
  else if (spec.frontMm > 1.5) tips.push('A ponta da rampa está alta: uma lâmina mais baixa entra por baixo.');
  if (!b.eyes.front && !b.eyes.diagonal) tips.push('Sem sensor na frente, o programa não acha o adversário.');
  return tips;
}
