export interface ResistorBandColor {
  name: string;
  hex: string;
}

const DIGIT_COLORS: ResistorBandColor[] = [
  { name: 'Preto', hex: '#141414' },
  { name: 'Marrom', hex: '#7c3f1d' },
  { name: 'Vermelho', hex: '#cc2929' },
  { name: 'Laranja', hex: '#e67e22' },
  { name: 'Amarelo', hex: '#eab308' },
  { name: 'Verde', hex: '#16a34a' },
  { name: 'Azul', hex: '#2563eb' },
  { name: 'Violeta', hex: '#7e22ce' },
  { name: 'Cinza', hex: '#6b7280' },
  { name: 'Branco', hex: '#f3f4f6' },
];

const GOLD: ResistorBandColor = { name: 'Dourado', hex: '#d4af37' };
const SILVER: ResistorBandColor = { name: 'Prata', hex: '#b8c0cc' };

export function getResistorColorBands(ohms: number): [
  ResistorBandColor,
  ResistorBandColor,
  ResistorBandColor,
  ResistorBandColor,
] {
  const safeOhms = Math.max(1, Math.min(99_000_000, ohms));
  const exponent = Math.floor(Math.log10(safeOhms));
  const scaled = Math.round(safeOhms / Math.pow(10, exponent - 1));
  const normalized = scaled >= 100 ? Math.round(scaled / 10) : scaled;
  const adjustedExp = scaled >= 100 ? exponent : exponent - 1;

  const d1 = Math.max(0, Math.min(9, Math.floor(normalized / 10)));
  const d2 = Math.max(0, Math.min(9, normalized % 10));

  let multColor: ResistorBandColor;
  if (adjustedExp === -1) {
    multColor = GOLD;
  } else if (adjustedExp <= -2) {
    multColor = SILVER;
  } else {
    multColor = DIGIT_COLORS[Math.max(0, Math.min(9, adjustedExp))] ?? DIGIT_COLORS[0];
  }

  return [DIGIT_COLORS[d1], DIGIT_COLORS[d2], multColor, GOLD];
}

export function formatResistance(ohms: number): string {
  if (ohms >= 1_000_000) {
    const val = ohms / 1_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1)} MΩ`;
  }
  if (ohms >= 1_000) {
    const val = ohms / 1_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1)} kΩ`;
  }
  return `${Math.round(ohms)} Ω`;
}
