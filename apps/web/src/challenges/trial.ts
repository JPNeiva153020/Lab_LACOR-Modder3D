import type { CircuitPartInstance, Wire } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { ATMEGA328P_FREQ_HZ, AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { feedBenchInputs } from '../sim/benchInputs.js';
import { lampLevel, levelOf, spinSpeed, wiredOutputs, type BoardState, type PartOutputs } from '../sim/benchOutputs.js';
import { useOf, type PartKey } from './parts.js';
import { spotOf } from './places.js';
import type { Challenge, Phase, Pick, Want } from './types.js';

const STEP_MS = 20;
const SETTLE_S = 0.7;

export interface PhaseResult {
  say: string;
  ok: boolean;
  /** Uma frase por saída que não fez o esperado. */
  problems: string[];
}

export interface TrialFrame {
  /** Situação em andamento. Igual ao número de situações quando o teste acaba. */
  phase: number;
  /** Valor que cada sensor sente agora, já contando o lugar em que está. */
  felt: Array<number | boolean | null>;
  /** Saídas de 0 a 1; para o servo, o ângulo. */
  outputs: Partial<Record<PartKey, number>>;
  results: PhaseResult[];
}

export interface Trial {
  /** Avança o relógio e devolve como está a casa. */
  advance: (ms: number) => TrialFrame;
  readonly frame: TrialFrame;
  readonly done: boolean;
}

export type TrialStart = { ok: true; trial: Trial } | { ok: false; error: string; where: 'bench' | 'code' };

/** Escolhas do cenário que não funcionam, com o motivo. */
export function pickProblems(challenge: Challenge, picks: Pick[]): string[] {
  return challenge.sensors.flatMap((role, i) => {
    const pick = picks[i];
    if (!pick) return [];
    const use = useOf(pick.part);
    if (pick.part !== role.part) return [`${use.label}: ${use.does}. Não responde à pergunta “${role.ask}”`];
    if (!role.spots.includes(pick.spot)) {
      const spot = spotOf(pick.spot);
      return [`${use.label} em “${spot.name}”: este lugar ${spot.trait}. O que você quer medir não chega ali.`];
    }
    return [];
  });
}

const near = (value: number, want: Want): boolean =>
  want === 'on' ? value > 0.15 : want === 'off' ? value < 0.05 : value >= want[0] && value <= want[1];

const describe = (key: PartKey, want: Want, value: number | undefined): string => {
  const { label } = useOf(key);
  if (value === undefined) return `${label}: não está ligado, ou falta um fio.`;
  if (want === 'on') return `${label}: deveria estar ligado e ficou desligado.`;
  if (want === 'off') return `${label}: deveria estar desligado e ficou ligado.`;
  // Só o servo responde em graus. O resto tem força, de 0 a 100%.
  const show = (v: number) => (key === 'servo' ? `${Math.round(v)}°` : `${Math.round(v * 100)}%`);
  return `${label}: ficou em ${show(value)} e o esperado era de ${show(want[0])} a ${show(want[1])}.`;
};

/** Quanto uma peça de saída está fazendo; undefined quando ela não está ligada à placa. */
function readOutput(key: PartKey, parts: CircuitPartInstance[], wired: Record<string, PartOutputs>, board: BoardState): number | undefined {
  const use = useOf(key);
  const same = parts.filter((p) => p.componentId === use.componentId && (!use.attrs?.color || p.attrs.color === use.attrs.color));
  const levels = same.flatMap((p) => {
    const out = wired[p.instanceId];
    if (!out) return [];
    if (out.servo) return board.servos[out.servo] === undefined ? [] : [board.servos[out.servo]];
    if (out.spin) return [Math.abs(spinSpeed(out.spin, board))];
    if (out.sound !== null) return [levelOf(out.sound, board)];
    return out.lamps.map((lamp) => lampLevel(lamp, board));
  });
  return levels.length ? Math.max(...levels) : undefined;
}

/**
 * Põe o circuito e o código da pessoa para viver o cenário. O sensor certo no lugar errado
 * fica parado no primeiro valor, porque o que acontece na casa não chega até ele.
 */
export function startTrial(challenge: Challenge, picks: Pick[], circuit: { parts: CircuitPartInstance[]; wires: Wire[] }, code: string): TrialStart {
  const parts = structuredClone(circuit.parts);
  const erc = runErc(parts, circuit.wires, CATALOG_BY_ID);
  const danger = erc.issues.find((i) => i.severity === 'CRITICAL');
  if (danger) return { ok: false, where: 'bench', error: `Há uma ligação perigosa na bancada: ${danger.title}.` };
  if (!parts.some((p) => p.componentId === 'board.arduino.uno')) return { ok: false, where: 'bench', error: 'O Arduino não está na bancada.' };
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) return { ok: false, where: 'code', error: compiled.error };

  const runner = new AvrSimulationRunner();
  runner.loadWords(compiled.flashWords, compiled.debug.servos);
  const wired = wiredOutputs(parts, erc.netlist);
  const reaches = challenge.sensors.map((role, i) => picks[i]?.part === role.part && role.spots.includes(picks[i].spot));
  const results: PhaseResult[] = [];
  let index = 0;
  let inPhase = 0;
  let samples: Partial<Record<PartKey, { sum: number; count: number }>> = {};
  let frame: TrialFrame = { phase: 0, felt: [], outputs: {}, results };

  const enter = (phase: Phase): TrialFrame['felt'] =>
    challenge.sensors.map((role, i) => {
      const { attr, componentId } = useOf(role.part);
      if (picks[i]?.part !== role.part) return null;
      const value = (reaches[i] ? phase : challenge.phases[0]).read[i];
      for (const p of parts) if (p.componentId === componentId) p.attrs[attr!] = value;
      return value;
    });
  frame.felt = enter(challenge.phases[0]);

  const close = (phase: Phase) => {
    const problems = Object.entries(phase.want).flatMap(([name, want]) => {
      const key = name as PartKey;
      const seen = samples[key];
      const value = seen && seen.sum / seen.count;
      return value !== undefined && near(value, want) ? [] : [describe(key, want, value)];
    });
    results.push({ say: phase.say, ok: problems.length === 0, problems });
  };

  const step = () => {
    const phase = challenge.phases[index];
    feedBenchInputs(runner, parts, erc.netlist);
    const board = runner.stepCycles((ATMEGA328P_FREQ_HZ / 1000) * STEP_MS);
    inPhase += STEP_MS / 1000;
    const outputs: TrialFrame['outputs'] = {};
    for (const { part: key } of challenge.outputs) {
      const value = readOutput(key, parts, wired, board);
      if (value === undefined) continue;
      outputs[key] = value;
      if (inPhase <= (phase.settle ?? SETTLE_S)) continue;
      const seen = (samples[key] ??= { sum: 0, count: 0 });
      seen.sum += value;
      seen.count += 1;
    }
    frame = { ...frame, outputs };
    if (inPhase + 1e-6 < phase.secs) return;
    close(phase);
    index += 1;
    inPhase = 0;
    samples = {};
    frame = { ...frame, phase: index, felt: index < challenge.phases.length ? enter(challenge.phases[index]) : frame.felt };
  };

  let owed = 0;
  return {
    ok: true,
    trial: {
      advance: (ms) => {
        for (owed += ms; owed >= STEP_MS && index < challenge.phases.length; owed -= STEP_MS) step();
        return frame;
      },
      get frame() {
        return frame;
      },
      get done() {
        return index >= challenge.phases.length;
      },
    },
  };
}
