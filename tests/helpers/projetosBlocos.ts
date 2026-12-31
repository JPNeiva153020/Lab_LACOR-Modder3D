import { describe, expect, it } from 'vitest';
import { generateLacorCpp, type BlockLike } from '../../apps/web/src/blocks/generateCpp.js';
import { benchFor, toWires } from '../../apps/web/src/challenges/bench.js';
import type { SceneId } from '../../apps/web/src/challenges/places.js';
import { SCENES } from '../../apps/web/src/challenges/scenes.js';
import { startTrial } from '../../apps/web/src/challenges/trial.js';

/** Bloco como o Blockly entrega ao gerador. */
const b = (type: string, fields: Record<string, unknown> = {}, inputs: Record<string, BlockLike> = {}, next: BlockLike | null = null): BlockLike => ({
  type,
  getFieldValue: (n) => fields[n],
  getInputTargetBlock: (n) => inputs[n] ?? null,
  getNextBlock: () => next,
});
const num = (NUM: number) => b('lacor_number', { NUM });
const analog = (op: string, limit: number) => b('lacor_compare', { OP: op }, { A: b('lacor_analog_read', { PIN: 'A0' }), B: num(limit) });
const when = (COND: BlockLike, DO: BlockLike, ELSE: BlockLike) => b('lacor_setup_loop', {}, { LOOP: b('lacor_if', {}, { COND, DO, ELSE }) });
const tone = (MODE: string) => b('lacor_tone', { PIN: '8', MODE });
const pin = (PIN: string, STATE: string) => b('lacor_digital_write', { PIN, STATE });
const turn = (ANGLE: string) => b('lacor_servo_write', { ANGLE });
const digital = b('lacor_digital_read', { PIN: '2' });

/** Os projetos iniciais sugerem Blocos: eles precisam ter saída só com blocos. */
const SOLVED: Record<string, BlockLike> = {
  'casa-chuva-varal': when(analog('<', 700), tone('ON'), tone('OFF')),
  'casa-luz-noite': when(analog('>', 600), pin('6', 'HIGH'), pin('6', 'LOW')),
  'casa-campainha': when(digital, tone('ON'), tone('OFF')),
  'casa-porta-aberta': when(digital, pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-caixa-cheia': when(analog('>', 600), tone('ON'), tone('OFF')),
  'casa-choro-bebe': when(analog('>', 750), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-geladeira': when(analog('<', 600), tone('ON'), tone('OFF')),
  'casa-correio': when(digital, pin('12', 'HIGH'), pin('12', 'LOW')),
  'casa-pote-vazio': when(analog('<', 360), pin('12', 'HIGH'), pin('12', 'LOW')),
  'casa-remedios': when(digital, tone('ON'), tone('OFF')),
  'casa-fogo-aceso': when(analog('<', 600), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-fumaca': when(analog('>', 512), tone('ON'), tone('OFF')),
  'casa-vidro': when(digital, tone('ON'), tone('OFF')),
  'casa-geladeira-quente': when(analog('>', 20), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-travesseiro': when(digital, pin('13', 'LOW'), pin('13', 'HIGH')),
  'casa-ar-parado': when(analog('>', 425), pin('5', 'HIGH'), pin('5', 'LOW')),
  'casa-escapamento': when(analog('>', 425), tone('ON'), tone('OFF')),
  'casa-piscina': when(digital, tone('ON'), tone('OFF')),
  'casa-goteira': when(analog('<', 800), tone('ON'), tone('OFF')),
  'casa-vaso': when(analog('>', 465), pin('12', 'HIGH'), pin('12', 'LOW')),
  'casa-tv-esquecida': when(analog('>', 531), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-bicicleta': when(digital, tone('OFF'), tone('ON')),
  'casa-lixeira-cheia': when(analog('>', 273), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-painel': when(analog('<', 491), pin('12', 'HIGH'), pin('12', 'LOW')),
  'casa-som-alto': when(analog('>', 831), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-quarto-frio': when(analog('<', 41), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-sol-forte': when(analog('<', 39), pin('12', 'HIGH'), pin('12', 'LOW')),
  'casa-casinha-quente': when(analog('>', 65), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-luz-garagem': when(digital, pin('6', 'HIGH'), pin('6', 'LOW')),
  'casa-carro-em-casa': when(digital, pin('10', 'LOW'), pin('10', 'HIGH')),
  'casa-tonel-cheio': when(analog('>', 614), pin('12', 'HIGH'), pin('12', 'LOW')),
  'casa-ventania': when(digital, tone('ON'), tone('OFF')),
  'casa-chamar-ajuda': when(digital, tone('OFF'), tone('ON')),
  'fazenda-cocho': when(analog('<', 332), pin('12', 'HIGH'), pin('12', 'LOW')),
  'fazenda-raposa': when(digital, tone('ON'), tone('OFF')),
  'hospital-soro': when(analog('<', 297), tone('ON'), tone('OFF')),
  'hospital-gel': when(analog('>', 273), pin('7', 'LOW'), pin('7', 'HIGH')),
  'cidade-alagamento': when(analog('>', 364), pin('11', 'HIGH'), pin('11', 'LOW')),
  'cidade-trem': when(digital, tone('ON'), tone('OFF')),
  'fabrica-prensa': when(digital, pin('7', 'HIGH'), pin('7', 'LOW')),
  'fabrica-etiqueta': when(analog('<', 400), pin('11', 'HIGH'), pin('11', 'LOW')),
  'casa-terra-encharcada': when(analog('<', 325), pin('11', 'HIGH'), pin('11', 'LOW')),
};

/** Nos projetos novos, monta os blocos a partir da solução: a pergunta e o que ela liga. */
function blocksOf(python: string): BlockLike {
  const ask = /(analogRead\(A0\) ([<>]) (\d+)|digitalRead\(2\) == (HIGH|LOW))/.exec(python)!;
  const write = /digitalWrite\((\d+), (HIGH|LOW) if/.exec(python);
  const servo = /write\((\d+) if .* else (\d+)\)/.exec(python);
  const [on, off] = servo ? [turn(servo[1]), turn(servo[2])] : write ? [pin(write[1], write[2]), pin(write[1], write[2] === 'HIGH' ? 'LOW' : 'HIGH')] : [tone('ON'), tone('OFF')];
  if (ask[2]) return when(analog(ask[2], Number(ask[3])), on, off);
  return ask[4] === 'HIGH' ? when(digital, on, off) : when(digital, off, on);
}

/** Sem o delay dos outros projetos, cada volta do programa é simulada: por isso a lista é repartida em arquivos. */
export const testBlocks = (scene: SceneId, part = 0, parts = 1) =>
  describe(`projetos iniciais em Blocos: ${SCENES[scene].name}`, () => {
  for (const c of SCENES[scene].challenges.filter((x) => x.level === 'inicial').filter((_, i) => i % parts === part)) {
    it(c.title, { timeout: 20_000 }, () => {
      const picks = c.sensors.map((s) => ({ part: s.part, spot: s.spots[0] }));
      const { parts, links } = benchFor(c, picks);
      const start = startTrial(c, picks, { parts, wires: toWires(links) }, generateLacorCpp(SOLVED[c.id] ?? blocksOf(c.solution.python)));
      if (!start.ok) throw new Error(start.error);
      while (!start.trial.done) start.trial.advance(200);
      expect(start.trial.frame.results.flatMap((r) => r.problems)).toEqual([]);
    });
  }
});
