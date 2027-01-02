import type { CircuitPartInstance } from '@lacor/schema';
import { CATALOG_BY_ID, DEVICE_INPUTS, DEVICE_OUTPUTS, MOTOR_DRIVERS, PART_BEHAVIOR, PART_GATES, PART_SWITCHES, isSimulatedBoard, type GateOp, type PartSwitch } from '@lacor/catalog';
import { makePinKey, type ElectricalNet, type NetlistResult } from '@lacor/circuit-core';
import { MUXES } from '@lacor/sim-kernel';
import { dividerVolts, sensorVolts } from './sensorVolts.js';

/** O que o código está fazendo agora. */
export interface BoardState {
  pins: Record<string, boolean>;
  duty: Record<string, number>;
  servos: Record<string, number>;
  /** Saídas das peças que o código comanda por protocolo: `id/PINO` → 0 a 1. */
  devices?: Readonly<Record<string, number>>;
  /** Zero enquanto o código não rodou: os pinos ainda estão soltos. */
  simTimeMs: number;
}

/** Fio comandado por um chip, transistor ou relé. NaN é fio solto. */
export interface Signal {
  level: (board: BoardState) => number;
  /** Onda fixa do 555, em hertz, para os contadores não perderem pulsos entre dois quadros. */
  hz?: () => number;
  /** Peça que manda neste fio. */
  owner?: string;
  /** Saída que pode mandar em um servo, como as do PCA9685. */
  servo?: string;
}
/** De onde vem o nível de um fio: nível fixo, pino da placa ou outra peça. */
export type Source = number | string | Signal | null;

const isSignal = (s: Source | undefined): s is Signal => typeof s === 'object' && s !== null;
const LOOSE = Number.NaN;
const RESISTORS = 'passive.resistor.tht';
/** Oito resistores com um lado em comum. */
const NETWORK = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `R${n}`);

export function rawLevel(source: Source, board: BoardState): number {
  if (source === null) return LOOSE;
  if (typeof source === 'number') return source;
  if (typeof source === 'string') return board.duty[source] ?? (board.pins[source] ? 1 : 0);
  return source.level(board);
}

/** Nível médio de um fio, de 0 a 1. Solto vale 0. */
export const levelOf = (source: Source, board: BoardState): number => rawLevel(source, board) || 0;

const GATES: Record<GateOp, (inputs: boolean[]) => boolean> = {
  not: ([a]) => !a,
  and: (i) => i.every(Boolean),
  nand: (i) => !i.every(Boolean),
  or: (i) => i.some(Boolean),
  nor: (i) => !i.some(Boolean),
  xor: ([a, b]) => a !== b,
};

/** Segmentos de 0 a 9 no CD4026. */
const SEGMENTS = ['ABCDEF', 'BC', 'ABDEG', 'ABCDG', 'BCFG', 'ACDFG', 'ACDEFG', 'ABC', 'ABCDEFG', 'ABCDFG'];

interface ChipIo {
  raw: (pin: string) => number;
  /** Entrada lida como sim ou não; solta, vale `loose`. */
  high: (pin: string, loose?: boolean) => boolean;
  hz: (pin: string) => number;
  timeMs: number;
  board: BoardState;
}
interface Chip {
  out: (pin: string, io: ChipIo) => number;
  step?: (io: ChipIo) => void;
  hz?: (pin: string) => number;
  /** Saídas, quando os pinos do catálogo não são digitais. */
  pins?: string[];
}

/** Conta os pulsos do relógio, um por um, e zera no meio da conta se o reset subir. */
function counter(clock: string, size: number, blocked: (io: ChipIo) => boolean, reset: (io: ChipIo) => boolean) {
  const state = { count: 0 };
  let [last, lastTime, pulses] = [false, 0, 0];
  const step = (io: ChipIo) => {
    if (io.timeMs < lastTime) [state.count, last, pulses] = [0, false, 0];
    const hz = io.hz(clock);
    let edges: number;
    if (hz > 0) {
      const total = Math.floor((io.timeMs / 1000) * hz);
      edges = lastTime === 0 && pulses === 0 ? 0 : Math.max(0, total - pulses);
      pulses = total;
    } else {
      const now = io.high(clock);
      edges = now && !last ? 1 : 0;
      last = now;
    }
    lastTime = io.timeMs;
    if (reset(io)) state.count = 0;
    else if (!blocked(io)) {
      // Sem reset no meio do caminho, muitas voltas dão no mesmo lugar
      for (let i = 0; i < Math.min(edges, 64 * size); i++) {
        state.count = (state.count + 1) % size;
        if (reset(io)) state.count = 0;
      }
    }
  };
  return { state, step };
}

const bit = (on: boolean) => (on ? 1 : 0);

/** Um 555: pisca sozinho, ou dá um pulso só quando TRIG vai a zero. */
function timer555(s: string, timing: () => { hz: number; duty: number; pulseMs: number }): Chip {
  let until = -1;
  return {
    hz: () => timing().hz,
    step: (io) => {
      if (io.timeMs < until - 3_600_000 || io.timeMs === 0) until = -1;
      if (timing().hz === 0 && io.raw(`TRIG${s}`) < 0.34) until = io.timeMs + timing().pulseMs;
    },
    out: (pin, io) => {
      if (pin !== `OUT${s}`) return LOOSE;
      if (!io.high(`RESET${s}`, true)) return 0;
      const { hz, duty } = timing();
      if (hz === 0) return bit(io.timeMs < until);
      // Rápido demais para o olho: vale a média
      return hz > 25 ? duty : bit(((io.timeMs / 1000) * hz) % 1 < duty);
    },
  };
}

/** Segue os fios até uma fonte, um pino da placa ou a saída de outra peça. */
export function benchNets(parts: CircuitPartInstance[], netlist: NetlistResult) {
  const boards = new Set(parts.filter((p) => isSimulatedBoard(p.componentId)).map((p) => p.instanceId));
  const net = (part: CircuitPartInstance, pin: string): ElectricalNet | undefined => netlist.netById[netlist.pinToNetId[makePinKey(part.instanceId, pin)]];

  // ---------- ligações que não dependem do código ----------
  const joined = new Map<string, ElectricalNet[]>();
  const join = (a: ElectricalNet | undefined, b: ElectricalNet | undefined) => {
    if (!a || !b || a === b) return;
    joined.set(a.id, [...(joined.get(a.id) ?? []), b]);
    joined.set(b.id, [...(joined.get(b.id) ?? []), a]);
  };
  for (const part of parts) {
    if (part.componentId === 'input.button.tactile') {
      join(net(part, '1A'), net(part, '1B'));
      join(net(part, '2A'), net(part, '2B'));
      if (part.attrs.pressed) join(net(part, '1A'), net(part, '2A'));
    }
    // Corrente contínua passa direto pela bobina
    if (part.componentId.startsWith('passive.inductor')) join(net(part, 'A'), net(part, 'B'));
    const contacts = PART_BEHAVIOR[part.componentId]?.contacts;
    contacts?.closed(part.attrs).forEach((on, i) => on && join(...(contacts.pairs[i].map((pin) => net(part, pin)) as [ElectricalNet, ElectricalNet])));
  }

  // ---------- saídas das peças ----------
  const drivers = new Map<string, Signal[]>();
  const drive = (part: CircuitPartInstance, pin: string, signal: Signal) => {
    const n = net(part, pin);
    signal.owner = part.instanceId;
    if (n) drivers.set(n.id, [...(drivers.get(n.id) ?? []), signal]);
  };
  /** Um fio que volta para a própria peça lê o último valor em vez de dar voltas sem fim. */
  const guarded = (level: Signal['level'], loop = LOOSE): Signal => {
    let busy = false;
    let last = loop;
    return {
      level: (board) => {
        if (busy) return last;
        busy = true;
        last = level(board);
        busy = false;
        return last;
      },
    };
  };
  const at = (part: CircuitPartInstance, pin: string, board: BoardState) => rawLevel(source(net(part, pin)), board);

  /** Alimentada agora, mesmo que a energia passe por uma chave, um relé ou um transistor. */
  const powered = (part: CircuitPartInstance, board: BoardState): boolean => {
    const pins = CATALOG_BY_ID[part.componentId]?.pins ?? [];
    const grounds = pins.filter((p) => p.type === 'ground');
    return (
      pins.every((p) => p.type !== 'power' || p.nominalVoltageV !== undefined || net(part, p.id)?.hasPower || at(part, p.id, board) > 0.5) &&
      (grounds.length === 0 || grounds.some((p) => net(part, p.id)?.hasGround || at(part, p.id, board) === 0))
    );
  };

  const addSwitch = (part: CircuitPartInstance, { pair, on, low, closed, latch }: PartSwitch) => {
    let held = false;
    const needsPower = CATALOG_BY_ID[part.componentId].pins.some((p) => p.type === 'power');
    const conducts = (board: BoardState): number => {
      let level: number;
      if (typeof on === 'string') {
        const command = at(part, on, board);
        level = Number.isNaN(command) ? 0 : low ? 1 - command : command;
      } else {
        const [a, b] = on.map((pin) => at(part, pin, board));
        level = Number.isNaN(a) || Number.isNaN(b) ? 0 : Math.abs(a - b);
      }
      if (needsPower && !powered(part, board)) level = 0;
      if (latch) {
        held = (held || level > 0.5) && at(part, pair[0], board) > 0.5;
        level = bit(held);
      }
      // Contato de relé não faz meio-termo
      if (closed !== undefined || pair[0].startsWith('COM')) level = bit(level > 0.5);
      return closed ? 1 - level : level;
    };
    for (const [from, to] of [pair, [...pair].reverse()]) {
      drive(part, from, guarded((board) => {
        const share = conducts(board);
        if (share <= 0) return LOOSE;
        const other = at(part, to, board);
        // Com PWM no comando, vale a média: puxa para baixo ou para cima só parte do tempo
        return other === 0 ? 1 - share : other * share;
      }));
    }
  };

  const ohmsBetween = (a: ElectricalNet | undefined, b: ElectricalNet | undefined): number | null => {
    for (const r of parts) {
      if (r.componentId !== RESISTORS || !a || !b) continue;
      const [x, y] = [net(r, 'A')?.id, net(r, 'B')?.id];
      if ((x === a.id && y === b.id) || (x === b.id && y === a.id)) return Math.max(1, Number(r.attrs.resistanceOhms ?? 220));
    }
    return null;
  };
  /** Resistores de um fio para os outros, menos para `except`. */
  const resistorsAt = (n: ElectricalNet | undefined, except: ElectricalNet | undefined) =>
    parts.flatMap((r) => {
      if (r.componentId !== RESISTORS || !n) return [];
      const [a, b] = [net(r, 'A'), net(r, 'B')];
      const other = a === n ? b : b === n ? a : undefined;
      return other && other !== n && other !== except ? [{ other, ohms: Math.max(1, Number(r.attrs.resistanceOhms ?? 220)) }] : [];
    });
  const faradsBetween = (a: ElectricalNet | undefined, b: ElectricalNet | undefined): number =>
    parts.reduce((sum, c) => {
      if (!a || !b || !c.componentId.startsWith('passive.capacitor.')) return sum;
      const ids = (CATALOG_BY_ID[c.componentId]?.pins ?? []).map((p) => net(c, p.id));
      return ids.includes(a) && ids.includes(b) ? sum + Number(c.attrs.capacitanceUf ?? 0) * 1e-6 + Number(c.attrs.capacitanceNf ?? 0) * 1e-9 : sum;
    }, 0);
  /**
   * Amplificador operacional: a realimentação faz as duas entradas ficarem iguais, e daí sai a
   * conta do ganho. Sem realimentação, compara.
   */
  const opamp = (part: CircuitPartInstance, n: string) => {
    const [out, minus] = [net(part, `OUT${n}`), net(part, `IN${n}-`)];
    const back = ohmsBetween(out, minus);
    const branches = resistorsAt(minus, out);
    return (io: ChipIo): number => {
      const plus = io.raw(`IN${n}+`) || 0;
      // O LM741 tem a alimentação em pinos próprios
      if (part.componentId === 'ic.opamp1' && !(io.raw('V+') > 0.5)) return LOOSE;
      if (out && out === minus) return plus;
      if (!back) return bit(plus > (io.raw(`IN${n}-`) || 0));
      const gain = branches.reduce((sum, { other, ohms }) => sum + (plus - levelOf(source(other), io.board)) / ohms, 0);
      return Math.max(0, Math.min(1, plus + back * gain));
    };
  };
  const faradsOn = (n: ElectricalNet | undefined): number =>
    parts.reduce((sum, c) => {
      if (!n || !c.componentId.startsWith('passive.capacitor.')) return sum;
      const ids = (CATALOG_BY_ID[c.componentId]?.pins ?? []).map((p) => net(c, p.id));
      if (!ids.some((x) => x?.id === n.id) || !ids.some((x) => x?.hasGround)) return sum;
      return sum + Number(c.attrs.capacitanceUf ?? 0) * 1e-6 + Number(c.attrs.capacitanceNf ?? 0) * 1e-9;
    }, 0);
  /** Os dois resistores e o capacitor em volta do 555, pela conta do manual. */
  const timing555 = (part: CircuitPartInstance, s: string) => {
    const [vcc, disch, thres, trig] = ['VCC', `DISCH${s}`, `THRES${s}`, `TRIG${s}`].map((pin) => net(part, pin));
    const c = faradsOn(thres);
    const r1 = ohmsBetween(vcc, disch);
    const r2 = ohmsBetween(disch, thres);
    const astable = r1 && r2 && c > 0 && thres?.id === trig?.id;
    return {
      hz: astable ? 1.44 / ((r1 + 2 * r2) * c) : 0,
      duty: astable ? (r1 + r2) / (r1 + 2 * r2) : 0,
      pulseMs: r1 && c > 0 && disch?.id === thres?.id ? 1100 * r1 * c : 0,
    };
  };

  const chipOf = (part: CircuitPartInstance): Chip | null => {
    const gates = PART_GATES[part.componentId];
    if (gates) return { out: (pin, io) => (gates[pin] ? bit(GATES[gates[pin][0]](gates[pin].slice(1).map((i) => io.high(i)))) : LOOSE) };
    switch (part.componentId) {
      case 'ic.ne555': {
        const timing = timing555(part, '');
        return timer555('', () => timing);
      }
      case 'ic.ne556': {
        const halves = ['1', '2'].map((s) => {
          const timing = timing555(part, s);
          return timer555(s, () => timing);
        });
        return {
          hz: (pin) => halves[pin === 'OUT2' ? 1 : 0].hz!(pin),
          step: (io) => halves.forEach((h) => h.step!(io)),
          out: (pin, io) => halves[pin === 'OUT2' ? 1 : 0].out(pin, io),
        };
      }
      case 'ic.cd4017': {
        const { state, step } = counter('CLK', 10, (io) => io.high('INH'), (io) => io.high('RST'));
        return { step, out: (pin) => (pin === 'CO' ? bit(state.count < 5) : bit(pin === `Q${state.count}`)) };
      }
      case 'ic.cd4026': {
        const { state, step } = counter('CLK', 10, (io) => io.high('INH'), (io) => io.high('RST'));
        return {
          step,
          out: (pin, io) => (pin === 'CO' ? bit(state.count < 5) : pin === 'DEO' ? bit(io.high('DEI')) : pin === 'UCS' ? bit(state.count !== 2) : bit(io.high('DEI') && SEGMENTS[state.count].includes(pin))),
        };
      }
      case 'ic.cd4040': {
        const { state, step } = counter('CLK', 4096, () => false, (io) => io.high('RST'));
        return { step, out: (pin) => (state.count >> (Number(pin.slice(1)) - 1)) & 1 };
      }
      case 'ic.74hc74': {
        const q = [false, false];
        const last = [false, false];
        return {
          step: (io) => {
            for (const i of [0, 1]) {
              const clock = io.high(`${i + 1}CLK`);
              if (!io.high(`${i + 1}CLR`, true)) q[i] = false;
              else if (!io.high(`${i + 1}PRE`, true)) q[i] = true;
              else if (clock && !last[i]) q[i] = io.high(`${i + 1}D`);
              last[i] = clock;
            }
          },
          out: (pin) => bit(q[Number(pin[0]) - 1] !== pin.endsWith('N')),
        };
      }
      case 'ic.74hc125':
        return { out: (pin, io) => (io.high(`${pin[0]}OE`, true) ? LOOSE : bit(io.high(`${pin[0]}A`))) };
      case 'ic.74hc138':
        return {
          out: (pin, io) => {
            const on = io.high('G1') && !io.high('G2A', true) && !io.high('G2B', true);
            return bit(!(on && Number(pin.slice(1)) === Number(io.high('A')) + 2 * Number(io.high('B')) + 4 * Number(io.high('C'))));
          },
        };
      case 'ic.opamp1':
      case 'ic.opamp2':
      case 'ic.opamp4': {
        const units = (part.componentId === 'ic.opamp1' ? [''] : part.componentId === 'ic.opamp2' ? ['1', '2'] : ['1', '2', '3', '4']).map((n) => [`OUT${n}`, opamp(part, n)] as const);
        const byPin = new Map<string, (io: ChipIo) => number>(units);
        return { pins: [...byPin.keys()], out: (pin, io) => byPin.get(pin)!(io) };
      }
      case 'ic.comparator2':
      case 'ic.comparator4': {
        // Coletor aberto: só puxa para baixo, e o resistor leva para cima
        const pins = (part.componentId === 'ic.comparator2' ? ['1', '2'] : ['1', '2', '3', '4']).map((n) => `OUT${n}`);
        return { pins, out: (pin, io) => ((io.raw(`IN${pin.slice(3)}+`) || 0) > (io.raw(`IN${pin.slice(3)}-`) || 0) ? LOOSE : 0) };
      }
      case 'ic.lm386':
        return { pins: ['OUT'], out: (_pin, io) => Math.max(0, Math.min(1, 20 * ((io.raw('IN+') || 0) - (io.raw('IN-') || 0)))) };
      case 'ic.inamp': {
        const rg = ohmsBetween(net(part, 'RG1'), net(part, 'RG2'));
        const gain = rg ? 1 + 49_400 / rg : 1;
        return { pins: ['OUT'], out: (_pin, io) => Math.max(0, Math.min(1, (io.raw('REF') || 0) + gain * ((io.raw('IN+') || 0) - (io.raw('IN-') || 0)))) };
      }
      case 'module.audio.amp':
        return { pins: ['L+', 'L-', 'R+', 'R-'], out: (pin, io) => (pin.endsWith('-') ? 0 : Math.min(1, io.raw(pin[0]) || 0)) };
      case 'passive.bridge':
        return {
          pins: ['+', '-'],
          out: (pin, io) => {
            const [a, b] = [io.raw('~1'), io.raw('~2')];
            return Number.isNaN(a) || Number.isNaN(b) || Math.abs(a - b) < 0.1 ? LOOSE : pin === '+' ? Math.max(a, b) : Math.min(a, b);
          },
        };
      case 'ic.cd4060': {
        // Oscilador do próprio chip: f = 1 / (2,3 · R · C)
        const [rtc, ctc] = [net(part, 'RTC'), net(part, 'CTC')];
        const knot = resistorsAt(rtc, undefined).map((r) => ({ ...r, farads: faradsBetween(r.other, ctc) })).find((r) => r.farads > 0);
        const hz = knot ? 1 / (2.3 * knot.ohms * knot.farads) : 0;
        let since = 0;
        return {
          step: (io) => {
            if (io.timeMs < since || io.high('RST')) since = io.timeMs;
          },
          out: (pin, io) => (pin[0] === 'Q' ? Math.floor((((io.timeMs - since) / 1000) * hz) / 2 ** (Number(pin.slice(1)) - 1)) % 2 : LOOSE),
        };
      }
      case 'ic.74hc245':
        return { out: (pin, io) => (io.high('DIR') && !io.high('OE', true) ? bit(io.high(`A${pin.slice(1)}`)) : LOOSE) };
    }
    return null;
  };

  const addChip = (part: CircuitPartInstance, chip: Chip) => {
    let stepping = false;
    let on = false;
    const io = (board: BoardState): ChipIo => ({
      raw: (pin) => at(part, pin, board),
      high: (pin, loose = false) => {
        const v = at(part, pin, board);
        return Number.isNaN(v) ? loose : v > 0.5;
      },
      hz: (pin) => {
        const s = source(net(part, pin));
        return isSignal(s) ? (s.hz?.() ?? 0) : 0;
      },
      timeMs: board.simTimeMs,
      board,
    });
    for (const { id, type, logicVoltageV, logicMaxV } of CATALOG_BY_ID[part.componentId].pins) {
      // Saída tem nível próprio e não tem limite de entrada
      if (chip.pins ? !chip.pins.includes(id) : type !== 'digital' || logicVoltageV === undefined || logicMaxV !== undefined) continue;
      const wave = chip.hz;
      const signal: Signal = {
        ...guarded((board) => {
          if (!stepping) {
            stepping = true;
            on = powered(part, board);
            if (on) chip.step?.(io(board));
            stepping = false;
          }
          return on ? chip.out(id, io(board)) : LOOSE;
        }, 0),
      };
      if (wave) signal.hz = () => wave(id);
      drive(part, id, signal);
    }
  };

  for (const part of parts) {
    for (const spec of PART_SWITCHES[part.componentId] ?? []) addSwitch(part, spec);
    const chip = chipOf(part);
    if (chip) addChip(part, chip);
    if (part.componentId === 'passive.diode') {
      // Só passa do ânodo para o cátodo
      drive(part, 'K', guarded((board) => (at(part, 'A', board) > 0 ? at(part, 'A', board) : LOOSE)));
      drive(part, 'A', guarded((board) => (at(part, 'K', board) === 0 ? 0 : LOOSE)));
    }
    const bridge = MOTOR_DRIVERS[part.componentId];
    for (const { inputs, outputs, enable, pwmDir, awake = [] } of bridge?.channels ?? []) {
      outputs.forEach((pin, i) =>
        drive(part, pin, guarded((board) => {
          const force = enable ? at(part, enable, board) || 0 : 1;
          if (!(at(part, bridge.supply, board) > 0.5) || force <= 0 || awake.some((p) => !(at(part, p, board) > 0.5))) return LOOSE;
          const [a, b] = inputs.map((p) => at(part, p, board) || 0);
          return (pwmDir ? (b > 0.5 === (i === 0) ? a : 0) : [a, b][i]) * force;
        })),
      );
    }
    const volts = sensorVolts(part, 5);
    for (const [pin, v] of Object.entries(volts ?? {})) drive(part, pin, guarded((board) => (powered(part, board) ? Math.max(0, Math.min(1, v / 5)) : LOOSE)));
    for (const pin of DEVICE_OUTPUTS[part.componentId] ?? []) {
      const key = `${part.instanceId}/${pin}`;
      drive(part, pin, { level: (board) => board.devices?.[key] ?? LOOSE, servo: key });
    }
    const mux = MUXES[part.componentId];
    for (const { common, selects, channels } of mux?.sections ?? []) {
      const chosen = (board: BoardState) => (at(part, mux.inhibit, board) > 0.5 || !powered(part, board) ? -1 : selects.reduce((sum, pin, i) => sum + (at(part, pin, board) > 0.5 ? 1 << i : 0), 0));
      drive(part, common, guarded((board) => (channels[chosen(board)] ? at(part, channels[chosen(board)], board) : LOOSE)));
      channels.forEach((pin, i) => drive(part, pin, guarded((board) => (chosen(board) === i ? at(part, common, board) : LOOSE))));
    }
  }
  // Por último: um divisor só vale onde nenhuma peça manda com mais força
  for (const [n, v] of dividerVolts(parts, net)) drivers.set(n.id, [...(drivers.get(n.id) ?? []), { level: () => v / 5 }]);

  // ---------- quem manda em cada fio ----------
  const around = (n: ElectricalNet): ElectricalNet[] => {
    const seen = new Set([n]);
    for (const x of seen) for (const other of joined.get(x.id) ?? []) seen.add(other);
    return [...seen];
  };
  /** Do mais forte para o mais fraco: ligação direta primeiro, depois através de resistores. */
  const candidates = (start: ElectricalNet, skipBoardPin = false): Array<number | string | Signal> => {
    const found: Array<number | string | Signal> = [];
    const seen = new Set<string>();
    let level = around(start);
    for (let hop = 0; hop < 5 && level.length > 0; hop++) {
      for (const n of level) seen.add(n.id);
      for (const n of level) {
        const pin = hop === 0 && skipBoardPin ? undefined : n.pins.find((p) => boards.has(p.partId) && /^[AD]\d+$/.test(p.pinId))?.pinId;
        if (!n.hasPower && !n.hasGround) found.push(...(drivers.get(n.id) ?? []));
        if (pin) return [...found, pin];
        if (n.hasPower || n.hasGround) return [...found, n.hasPower ? 1 : 0];
      }
      level = [
        ...new Set(
          level.flatMap((n) =>
            n.pins.flatMap((p) => {
              const far = p.part.componentId === RESISTORS ? [p.pinId === 'A' ? 'B' : 'A'] : p.part.componentId !== 'passive.resistor.network' ? [] : p.pinId === 'COM' ? NETWORK : ['COM'];
              return far.flatMap((pin) => {
                const other = net(p.part, pin);
                return other ? around(other).filter((x) => !seen.has(x.id)) : [];
              });
            }),
          ),
        ),
      ];
    }
    return found;
  };
  const strongest = (list: Array<number | string | Signal>): Source => {
    if (list.length === 0) return null;
    const [first] = list;
    if (!isSignal(first)) return first;
    return {
      hz: first.hz,
      servo: first.servo,
      level: (board) => {
        for (const s of list) {
          const v = rawLevel(s, board);
          if (!Number.isNaN(v)) return v;
        }
        return LOOSE;
      },
    };
  };
  const known = new Map<string, Source>();
  function source(start: ElectricalNet | undefined): Source {
    if (!start) return null;
    if (!known.has(start.id)) known.set(start.id, strongest(candidates(start)));
    return known.get(start.id)!;
  }

  /** O que uma entrada da placa lê, sem contar a própria placa. */
  const incoming = (n: ElectricalNet): Signal | null => {
    const driven = around(n).some((x) => drivers.has(x.id));
    const s = driven ? strongest(candidates(n, true)) : null;
    return isSignal(s) ? s : null;
  };

  /** Tensão, de 0 a 1, em cada entrada das peças que medem outros fios. O que a própria peça põe no fio não conta. */
  const deviceInputs = parts.flatMap((part) =>
    (DEVICE_INPUTS[part.componentId] ?? []).flatMap((pin) => {
      const n = net(part, pin);
      const from = n ? strongest(candidates(n).filter((s) => !isSignal(s) || s.owner !== part.instanceId)) : null;
      return from === null ? [] : [{ key: `${part.instanceId}/${pin}`, from }];
    }),
  );

  return { net, source, powered, incoming, boards, deviceInputs };
}
