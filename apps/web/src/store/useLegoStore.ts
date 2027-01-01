import { create } from 'zustand';
import type { ArenaTelemetry } from '@lacor/physics-arena';
import { MAX_LEGO_EXTRAS, type LegoBuild, type LegoDevice, type LegoPort, type LegoSection } from '@lacor/schema';
import { DEFAULT_CAMERA, HUBS, PROGRAMS, defaultLego, devicesFor, rewire, sanitizeLego, withSecond, type Brain, type LegoHub, type LegoProgram, type ProgramId } from '../lego/config.js';
import { DEFAULT_BOARD, beamsAsPieces, bodiesOf, hubLinks, layoutRobot } from '../lego/parts.js';
import { snapAt } from '../lego/joints.js';
import { clampMove, type Pick } from '../lego/freeBuild.js';
import { registerStudio } from '../project/studioRegistry.js';

/** O que o robô EV3 ou SPIKE já fez desde que o projeto abriu, para as missões. */
export interface LegoProgress {
  ran: boolean;
  /** Maior distância da largada, em mm. */
  farthestMm: number;
  /** Peças que o programa usou enquanto rodava. */
  used: string[];
  laps: number;
  bestLapSec: number | null;
  /** Mais vítimas entregues em uma mesma tentativa, e quantas delas na área certa. */
  rescued: number;
  rescuedRight: number;
  /** A garra já segurou uma vítima. */
  held: boolean;
}
const NO_PROGRESS: LegoProgress = { ran: false, farthestMm: 0, used: [], laps: 0, bestLapSec: null, rescued: 0, rescuedRight: 0, held: false };

interface LegoState {
  config: LegoSection;
  /** false enquanto o projeto nunca usou a aba: aí nada vai para o arquivo. */
  touched: boolean;
  progress: LegoProgress;
  /** O que o último programa escreveu e o erro que o parou, para o assistente explicar. */
  lastRun: { output: string[]; error: string | null };
  /** Montagem livre aberta e a peça escolhida nela, para o assistente acompanhar. */
  bench: { building: boolean; pick: Pick | null };
  update: (patch: Partial<LegoSection>) => void;
  setHub: (hub: LegoHub) => void;
  toggleCamera: () => void;
  toggleSecond: () => void;
  /** Liga a placa na primeira porta livre, em qualquer central, ou a desliga. */
  toggleBoard: () => void;
  /** Muda a montagem: rodas, motores, posição dos sensores. */
  adjust: (patch: LegoBuild) => void;
  /** Montagens anteriores e desfeitas. */
  past: Array<LegoBuild | undefined>;
  future: Array<LegoBuild | undefined>;
  undoBuild: () => void;
  redoBuild: () => void;
  /** Leva uma peça da montagem livre para o lado, para cima ou para a frente. Com ímã, ela para no furo mais perto. */
  movePick: (pick: Pick, delta: [number, number, number], magnet?: boolean) => void;
  /** Encaixa a peça solta no furo mais perto; false quando não há nenhum por perto. */
  snapPick: (index: number) => boolean;
  /** Põe vigas entre as duas centrais. */
  fastenHubs: () => void;
  /** Uma peça fica em uma porta só; ligar em outra tira da anterior. */
  plug: (port: LegoPort, device: LegoDevice | null, brain?: Brain) => void;
  loadProgram: (id: ProgramId) => void;
  recordProgress: (t: ArenaTelemetry, start: [number, number], used: ReadonlySet<string>) => void;
}

const MAX_UNDO = 60;
const round = (v: number) => Math.round(Math.min(400, Math.max(-400, v)) * 10) / 10;

export const useLegoStore = create<LegoState>((set, get) => ({
  past: [],
  future: [],
  undoBuild: () =>
    set((s) => {
      if (s.past.length === 0) return s;
      const build = s.past[s.past.length - 1];
      return { past: s.past.slice(0, -1), future: [...s.future, s.config.build], config: rewire(s.config, { ...s.config, build }), touched: true };
    }),
  redoBuild: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const build = s.future[s.future.length - 1];
      return { future: s.future.slice(0, -1), past: [...s.past, s.config.build], config: rewire(s.config, { ...s.config, build }), touched: true };
    }),
  movePick: (pick, delta, magnet) => {
    const { moves = {}, extras = [], bare } = get().config.build ?? {};
    const shifted = (from: [number, number, number]) => from.map((v, k) => round(v + delta[k])) as [number, number, number];
    if (typeof pick === 'number') {
      const { config } = get();
      const { piece, turn, at: from } = extras[pick];
      const at = shifted(from);
      const spot = magnet ? snapAt(piece, at, turn, bodiesOf(layoutRobot(config), config, pick)) : null;
      get().adjust({ extras: extras.map((e, i) => (i === pick ? { ...e, at: spot ?? at } : e)) });
    }
    else get().adjust({ moves: { ...moves, [pick]: clampMove(pick, shifted(clampMove(pick, moves[pick] ?? [0, 0, 0], bare)), bare) } });
  },
  snapPick: (index) => {
    const { config, adjust } = get();
    const extras = config.build?.extras ?? [];
    const { piece, at, turn } = extras[index];
    const spot = snapAt(piece, at, turn, bodiesOf(layoutRobot(config), config, index), 60);
    if (spot && spot.some((v, k) => Math.abs(v - at[k]) > 0.05)) adjust({ extras: extras.map((e, i) => (i === index ? { ...e, at: spot } : e)) });
    return spot !== null;
  },
  fastenHubs: () => {
    const { config, adjust } = get();
    const { extras = [], moves = {}, bare } = config.build ?? {};
    const links = (from: LegoSection) => {
      const [one, two] = ['hub', 'hub2'].map((slot) => layoutRobot(from).parts.find((p) => p.slot === slot)!.at);
      return beamsAsPieces(hubLinks(config.hub, one, two).filter((b) => b.holes > 1));
    };
    const free = MAX_LEGO_EXTRAS - extras.length;
    const made = links(config);
    if (made.length > 0 && made.length <= free) return adjust({ extras: [...extras, ...made] });
    // Longe demais uma da outra: a segunda volta para junto da primeira
    const home = { ...moves };
    delete home.hub2;
    const back = { ...config, build: { ...config.build, moves: home } };
    const again = bare ? links(back).slice(0, Math.max(0, free)) : [];
    adjust({ moves: home, ...(again.length > 0 && { extras: [...extras, ...again] }) });
  },
  config: defaultLego(),
  touched: false,
  progress: NO_PROGRESS,
  lastRun: { output: [], error: null },
  bench: { building: false, pick: null },
  toggleCamera: () =>
    set((s) => ({
      config: rewire(s.config, { ...s.config, camera: s.config.camera ? null : { ...DEFAULT_CAMERA } }),
      touched: true,
    })),
  toggleSecond: () => {
    set((s) => ({
      config: s.config.second ? rewire(s.config, { ...s.config, second: null }) : withSecond(s.config),
      touched: true,
    }));
    // Na montagem do zero não há vigas de fábrica: ela já chega presa à primeira
    const { config, fastenHubs } = get();
    if (config.build?.bare && layoutRobot(config).hub2Held === 0) fastenHubs();
  },
  toggleBoard: () => {
    const { config, plug } = get();
    for (const brain of [1, 2] as const) {
      const ports = brain === 1 ? config.ports : config.second?.ports;
      const on = ports && (Object.keys(ports) as LegoPort[]).find((p) => ports[p] === 'board');
      if (on) return plug(on, null, brain);
    }
    for (const brain of [1, 2] as const) {
      const ports = brain === 1 ? config.ports : config.second?.ports;
      const free = ports && HUBS[config.hub].ports.filter((p) => !ports[p] && devicesFor(config.hub, p).includes('board')).at(-1);
      if (free) return plug(free, 'board', brain);
    }
  },
  adjust: (patch) =>
    set((s) => {
      const build = { ...s.config.build, ...patch };
      return { config: rewire(s.config, { ...s.config, build }), touched: true, past: [...s.past, s.config.build].slice(-MAX_UNDO), future: [] };
    }),
  update: (patch) => set((s) => ({ config: { ...s.config, ...patch }, touched: true })),
  setHub: (hub) =>
    set((s) => {
      if (hub === s.config.hub) return s;
      const after = { ...s.config, hub, ports: defaultLego(hub).ports, build: undefined, second: null };
      return { config: rewire(s.config, after), touched: true, past: [], future: [] };
    }),
  plug: (port, device, brain = 1) =>
    set((s) => {
      const { hub, second } = s.config;
      const without = (from: LegoSection['ports'], here: boolean) => {
        const ports: LegoSection['ports'] = {};
        for (const [key, value] of Object.entries(from) as Array<[LegoPort, LegoDevice]>) {
          if (!(here && key === port) && value !== device) ports[key] = value;
        }
        if (here && device && devicesFor(hub, port).includes(device)) ports[port] = device;
        return ports;
      };
      const next = {
        ...s.config,
        ports: without(s.config.ports, brain === 1),
        ...(second && { second: { ...second, ports: without(second.ports, brain === 2) } }),
        ...(device === 'board' && !s.config.board && { board: DEFAULT_BOARD }),
      };
      return { config: rewire(s.config, next), touched: true };
    }),
  loadProgram: (id) =>
    set((s) => {
      const program: LegoProgram = PROGRAMS[id];
      /** Liga sozinho o que o programa pede e ainda não está em nenhuma porta. */
      const fit = (from: LegoSection['ports'], needs: LegoDevice[], elsewhere: LegoDevice[]) => {
        const ports = Object.fromEntries(Object.entries(from).filter(([, d]) => !elsewhere.includes(d))) as LegoSection['ports'];
        for (const device of needs) {
          if (Object.values(ports).includes(device)) continue;
          const fits = HUBS[s.config.hub].ports.filter((p) => devicesFor(s.config.hub, p).includes(device));
          const free = fits.find((p) => !ports[p]) ?? fits.find((p) => !needs.includes(ports[p]!));
          if (free) ports[free] = device;
        }
        return ports;
      };
      const other = program.second;
      const ports = fit(s.config.ports, program.needs, other?.needs ?? []);
      const second = other || s.config.second ? { code: '', ...s.config.second, ports: fit(s.config.second?.ports ?? {}, other?.needs ?? [], program.needs) } : s.config.second;
      const { view, modules, track = s.config.track } = program;
      const config = {
        ...s.config,
        ports,
        track,
        second,
        ...(modules && { board: { model: s.config.board?.model ?? DEFAULT_BOARD.model, modules: [...new Set([...(s.config.board?.modules ?? []), ...modules])] } }),
        camera: program.camera ? { ...(s.config.camera ?? DEFAULT_CAMERA), ...view } : s.config.camera,
      };
      const wired = { ...config, mode: 'python' as const, code: program.code(config) };
      if (!second) return { config: wired, touched: true };
      // Sem programa próprio, a segunda central fica com o que já tinha, com as portas de agora
      const kept = s.config.second ? rewire(s.config, { ...wired, second: { ...second } }).second!.code : '';
      return { config: { ...wired, second: { ...second, code: other ? other.code(config) : kept } }, touched: true };
    }),
  recordProgress: (t, start, used) =>
    set(({ progress }) => {
      const farthestMm = Math.max(progress.farthestMm, Math.round(Math.hypot(t.posMm[0] - start[0], t.posMm[2] - start[1]) / 10) * 10);
      const saved = t.objects.filter((o) => o.rescued);
      const next: LegoProgress = {
        ran: true,
        farthestMm,
        used: [...new Set([...progress.used, ...used])],
        laps: Math.max(progress.laps, t.lapCount),
        bestLapSec: t.bestLapSec === null ? progress.bestLapSec : Math.min(progress.bestLapSec ?? Infinity, t.bestLapSec),
        rescued: Math.max(progress.rescued, saved.length),
        rescuedRight: Math.max(progress.rescuedRight, saved.filter((o) => (o.kind === 'live') === (o.rescued === 'green')).length),
        held: progress.held || t.objects.some((o) => o.held),
      };
      return JSON.stringify(next) === JSON.stringify(progress) ? {} : { progress: next };
    }),
}));

registerStudio('lego', {
  capture: () => {
    const { config, touched } = useLegoStore.getState();
    return touched ? config : null;
  },
  apply: (lego) => {
    useLegoStore.setState({
      config: lego ? sanitizeLego(lego) : defaultLego(),
      touched: Boolean(lego),
      progress: NO_PROGRESS,
      lastRun: { output: [], error: null },
      past: [],
      future: [],
    });
  },
  subscribe: (onChange) => {
    useLegoStore.subscribe((s, prev) => {
      if (s.touched && s.config !== prev.config) onChange();
    });
  },
});
