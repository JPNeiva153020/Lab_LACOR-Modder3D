import { create } from 'zustand';
import type { ArenaTelemetry } from '@lacor/physics-arena';
import type { LegoBuild, LegoDevice, LegoPort, LegoSection } from '@lacor/schema';
import { DEFAULT_CAMERA, HUBS, PROGRAMS, defaultLego, devicesFor, rewire, sanitizeLego, type LegoHub, type LegoProgram, type ProgramId } from '../lego/config.js';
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
  update: (patch: Partial<LegoSection>) => void;
  setHub: (hub: LegoHub) => void;
  toggleCamera: () => void;
  /** Muda a montagem: rodas, motores, posição dos sensores. */
  adjust: (patch: LegoBuild) => void;
  /** Uma peça fica em uma porta só; ligar em outra tira da anterior. */
  plug: (port: LegoPort, device: LegoDevice | null) => void;
  loadProgram: (id: ProgramId) => void;
  recordProgress: (t: ArenaTelemetry, start: [number, number], used: ReadonlySet<string>) => void;
}

export const useLegoStore = create<LegoState>((set) => ({
  config: defaultLego(),
  touched: false,
  progress: NO_PROGRESS,
  lastRun: { output: [], error: null },
  toggleCamera: () =>
    set((s) => ({
      config: rewire(s.config, { ...s.config, camera: s.config.camera ? null : { ...DEFAULT_CAMERA } }),
      touched: true,
    })),
  adjust: (patch) =>
    set((s) => {
      const build = { ...s.config.build, ...patch };
      return { config: rewire(s.config, { ...s.config, build }), touched: true };
    }),
  update: (patch) => set((s) => ({ config: { ...s.config, ...patch }, touched: true })),
  setHub: (hub) =>
    set((s) => {
      if (hub === s.config.hub) return s;
      const after = { ...s.config, hub, ports: defaultLego(hub).ports, build: undefined };
      return { config: rewire(s.config, after), touched: true };
    }),
  plug: (port, device) =>
    set((s) => {
      const ports: LegoSection['ports'] = {};
      for (const [key, value] of Object.entries(s.config.ports) as Array<[LegoPort, LegoDevice]>) {
        if (key !== port && value !== device) ports[key] = value;
      }
      if (device && devicesFor(s.config.hub, port).includes(device)) ports[port] = device;
      return { config: rewire(s.config, { ...s.config, ports }), touched: true };
    }),
  loadProgram: (id) =>
    set((s) => {
      const program = PROGRAMS[id];
      const ports = { ...s.config.ports };
      // Liga sozinho o que o programa pede e ainda não está em nenhuma porta
      for (const device of program.needs) {
        if (Object.values(ports).includes(device)) continue;
        const fits = HUBS[s.config.hub].ports.filter((p) => devicesFor(s.config.hub, p).includes(device));
        const free = fits.find((p) => !ports[p]) ?? fits.find((p) => !(program.needs as string[]).includes(ports[p]!));
        if (free) ports[free] = device;
      }
      const { view, track = s.config.track }: LegoProgram = program;
      const config = {
        ...s.config,
        ports,
        track,
        camera: 'camera' in program ? { ...(s.config.camera ?? DEFAULT_CAMERA), ...view } : s.config.camera,
      };
      return { config: { ...config, mode: 'python', code: program.code(config) }, touched: true };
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
    });
  },
  subscribe: (onChange) => {
    useLegoStore.subscribe((s, prev) => {
      if (s.touched && s.config !== prev.config) onChange();
    });
  },
});
