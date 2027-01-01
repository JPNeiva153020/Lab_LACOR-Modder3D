import { CATALOG_BY_ID } from '@lacor/catalog';
import type { CircuitPartInstance, ErcIssue, PinRef, Wire } from '@lacor/schema';
import { total, type Link, type Manual, type ManualStep, type PieceRow } from './types.js';

// Manual de ligação da bancada: primeiro as peças, depois a energia e, por último, os sinais.

const COLORS: Array<[name: string, rgb: [number, number, number]]> = [
  ['vermelho', [239, 68, 68]], ['preto', [25, 30, 40]], ['verde', [34, 197, 94]], ['amarelo', [234, 190, 20]], ['azul', [56, 140, 246]],
  ['roxo', [168, 85, 247]], ['laranja', [249, 115, 22]], ['branco', [240, 240, 240]], ['cinza', [140, 145, 150]], ['marrom', [120, 70, 30]], ['rosa', [236, 72, 153]],
];
/** Nome da cor mais parecida, para quem lê e para quem não separa as cores. */
export function colorName(hex: string): string {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  if (rgb.some(Number.isNaN)) return 'qualquer cor';
  return COLORS.reduce((best, c) => (Math.hypot(...c[1].map((v, k) => v - rgb[k])) < Math.hypot(...best[1].map((v, k) => v - rgb[k])) ? c : best))[0];
}

const ROLE: Record<string, { title: string; say: string }> = {
  base: { title: 'A base', say: 'Na protoboard, cada fileira de 5 furos é um fio só. As linhas da borda levam a energia.' },
  mcu: { title: 'O cérebro', say: 'Deixe a placa desligada do computador até o último passo.' },
  sensor: { title: 'Os sensores', say: 'Os sensores contam para a placa o que acontece em volta.' },
  actuator: { title: 'O que se mexe', say: 'Motor puxa muita corrente. Ele nunca vai direto em um pino da placa.' },
  indicator: { title: 'Luzes e sons', say: 'No LED, a perna comprida é o lado positivo.' },
  passive: { title: 'As peças pequenas', say: 'Resistor não tem lado: pode pôr de qualquer jeito.' },
};
const POWER = { title: 'A energia', say: 'Deixe a bateria na mesa, mas com a ponta solta. Ela é a última a ser ligada.' };
const groups = <T,>(list: T[], size: number): T[][] => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

export function circuitManual(parts: CircuitPartInstance[], wires: Wire[], issues: ErcIssue[] = []): Manual {
  const known = parts.filter((p) => CATALOG_BY_ID[p.componentId]);
  const byId = new Map(known.map((p) => [p.instanceId, p]));
  const roleOf = (p: CircuitPartInstance) => (/bateria|pilha/i.test(CATALOG_BY_ID[p.componentId].name) ? POWER : (ROLE[CATALOG_BY_ID[p.componentId].category] ?? ROLE.passive));
  const steps: ManualStep[] = [];

  const twins = (p: CircuitPartInstance) => known.filter((o) => o.componentId === p.componentId).length > 1;
  const nameOf = (p: CircuitPartInstance) => (twins(p) ? p.label : String(p.attrs.model ?? CATALOG_BY_ID[p.componentId].shortName));
  for (const role of [...Object.values(ROLE), POWER]) {
    const mine = known.filter((p) => roleOf(p) === role);
    groups(mine, 3).forEach((some, i) => {
      steps.push({
        title: i === 0 ? role.title : `${role.title}, continuação`,
        text: `Ponha na mesa, no lugar do desenho: ${some.map(nameOf).join(', ')}.`,
        say: role.say,
        rows: total(some.map((p): PieceRow => ({ key: `${p.componentId}${p.attrs.model ?? ''}`, name: String(p.attrs.model ?? CATALOG_BY_ID[p.componentId].name), count: 1, source: 'buy', sample: `part:${p.instanceId}` }))),
        links: [],
        show: some.map((p) => `part:${p.instanceId}`),
      });
    });
  }

  const pin = (ref: PinRef) => CATALOG_BY_ID[byId.get(ref.partId)?.componentId ?? '']?.pins.find((p) => p.id === ref.pinId);
  const end = (ref: PinRef) => `${nameOf(byId.get(ref.partId)!)}, ${pin(ref)?.name ?? ref.pinId}`;
  const valid = wires.filter((w) => byId.has(w.from.partId) && byId.has(w.to.partId));
  const linkOf = (w: Wire): Link => ({ from: end(w.from), to: end(w.to), color: w.color, colorName: colorName(w.color) });
  const typed = (type: string) => (w: Wire) => [w.from, w.to].some((r) => pin(r)?.type === type);
  const ground = valid.filter(typed('ground'));
  const power = valid.filter((w) => !ground.includes(w) && typed('power')(w));
  const signal = valid.filter((w) => !ground.includes(w) && !power.includes(w));
  const wired = (title: string, text: string, say: string, list: Wire[]) =>
    groups(list, 5).forEach((some, i) => steps.push({ title: i === 0 ? title : `${title}, continuação`, text, say, rows: [], links: some.map(linkOf), show: some.map((w) => `wire:${w.id}`) }));
  wired('Os fios do GND', 'Ligue primeiro o negativo de todas as peças. Ele se chama GND e precisa ser o mesmo para todas.', 'Sem um GND em comum, os sinais não fazem sentido e nada funciona direito.', ground);
  wired('Os fios da energia', 'Agora o positivo. Confira a tensão de cada peça antes de encaixar.', 'Energia trocada queima peça. Leia o nome do pino duas vezes!', power);
  // Os sinais de uma mesma peça ficam juntos
  const owner = (w: Wire) => [w.from, w.to].map((r) => byId.get(r.partId)!).find((p) => !['mcu', 'base'].includes(CATALOG_BY_ID[p.componentId].category)) ?? byId.get(w.from.partId)!;
  for (const part of known) {
    const mine = signal.filter((w) => owner(w) === part);
    wired(`Os sinais: ${nameOf(part)}`, 'Ligue cada fio de um nome ao outro, como na lista. A cor é só para você não se perder.', 'Siga cada fio com o dedo, de uma ponta à outra, antes de ir para o próximo.', mine);
  }

  return {
    kind: 'circuit',
    title: 'Circuito da bancada',
    before: [
      'Tire o cabo USB e as baterias. Só ligue a energia depois da conferência.',
      'Trabalhe em uma mesa seca e sem nada de metal solto.',
      'Separe os fios por cor: preto para o GND e vermelho para a energia.',
      'Bateria LiPo pede um adulto por perto. Não fure, não dobre e não use se estiver inchada.',
    ],
    steps,
    pieces: total(steps.flatMap((s) => s.rows)),
    checks: [
      'O positivo e o GND não se encostam em nenhum lugar.',
      'Todo LED tem um resistor no caminho.',
      'Nenhum motor está ligado direto em um pino da placa.',
      'Puxo de leve cada fio e nenhum sai.',
      'Ligo a energia e nada esquenta. Se esquentar, desligo na hora.',
    ],
    warnings: issues.filter((i) => i.severity === 'CRITICAL').slice(0, 4).map((i) => `Não monte ainda. Arrume na bancada: ${i.title}.`),
  };
}
