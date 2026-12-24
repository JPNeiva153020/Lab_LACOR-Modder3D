import type { CircuitPartInstance } from '@lacor/schema';
import type { ErcReport } from '@lacor/circuit-core';
import type { TrackProgress } from '../store/useArenaStore.js';
import type { ProjectTemplate } from './templates.js';

/** O que uma missão pode observar. A correção é feita só com isso, sem gabarito fixo. */
export interface MissionContext {
  parts: CircuitPartInstance[];
  erc: ErcReport;
  simTimeMs: number;
  /** Código da placa em uso. */
  code: string;
  /** Só conta quando o código do aluno dirige o robô. */
  track: TrackProgress;
}

export interface MissionStep {
  id: string;
  title: string;
  hint: string;
  done: (ctx: MissionContext) => boolean;
}

export interface Mission extends ProjectTemplate {
  missionId: string;
  goal: string;
  steps: MissionStep[];
}

const UNO = 'board.arduino.uno';
const LED = 'indicator.led.5mm';
const RESISTOR = 'passive.resistor.tht';
const SERVO = 'actuator.servo.mg995';
const SONAR = 'sensor.hcsr04';
const DRIVER = 'driver.l298n';
const MOTOR = 'actuator.motor.tt';
const BATTERIES = ['power.battery.lipo2s', 'power.battery.4xaa'];

const DIGITAL = /^D\d+$/;
const GROUND = /^GND/;

const has = (ctx: MissionContext, componentId: string) =>
  ctx.parts.some((p) => p.componentId === componentId);

type PinMatch = [componentId: string | string[], pin: RegExp];

/** Há uma mesma rede elétrica que toca os dois lados, direto ou pela protoboard. */
function linked(ctx: MissionContext, a: PinMatch, b: PinMatch): boolean {
  const touches = ([ids, pin]: PinMatch, componentId: string, pinId: string) =>
    (Array.isArray(ids) ? ids.includes(componentId) : ids === componentId) && pin.test(pinId);
  return ctx.erc.netlist.nets.some(
    (net) =>
      net.pins.some((p) => touches(a, p.part.componentId, p.pinId)) &&
      net.pins.some((p) => touches(b, p.part.componentId, p.pinId)),
  );
}

const hasIssue = (ctx: MissionContext, ...codes: string[]) =>
  ctx.erc.issues.some((i) => codes.includes(i.code));

const litSafely = (ctx: MissionContext) =>
  Object.values(ctx.erc.ledStates).some(
    (led) => led.currentMa > 0 && !led.burning && led.seriesResistanceOhms > 0,
  );

/** Baixo de propósito: em computador lento, o tempo simulado anda bem mais devagar que o relógio. */
export const MIN_SIM_MS = 60;
const simulated = (ctx: MissionContext) => ctx.simTimeMs >= MIN_SIM_MS;

const FAST_LAP_SEC = 8;
const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

export const MISSIONS: Mission[] = [
  {
    id: 'mission-first-led',
    missionId: 'first-led',
    name: 'Acenda o primeiro LED',
    summary: 'Do zero: Arduino, resistor e LED ligados do jeito certo.',
    goal: 'Ligue um LED ao pino D13 com um resistor e veja-o piscar.',
    category: 'training',
    steps: [
      {
        id: 'board',
        title: 'Coloque um Arduino Uno na bancada',
        hint: 'Clique no + ao lado de “Arduino Uno R3” no catálogo à esquerda.',
        done: (ctx) => has(ctx, UNO),
      },
      {
        id: 'parts',
        title: 'Adicione um LED e um resistor',
        hint: 'O resistor limita a corrente. Sem ele, o LED queima.',
        done: (ctx) => has(ctx, LED) && has(ctx, RESISTOR),
      },
      {
        id: 'signal',
        title: 'Ligue o pino D13 ao resistor',
        hint: 'Aperte W para o modo fio, clique no pino D13 e depois em uma ponta do resistor.',
        done: (ctx) => linked(ctx, [UNO, /^D13$/], [RESISTOR, /./]),
      },
      {
        id: 'circuit',
        title: 'Feche o circuito: resistor → LED (+) e LED (−) → GND',
        hint: 'A corrente entra pelo anodo (+) e sai pelo catodo (−). Qualquer GND do Arduino serve.',
        done: litSafely,
      },
      {
        id: 'run',
        title: 'Simule e veja o LED piscar',
        hint: 'Clique em Simular. O código de piscar o D13 já vem pronto.',
        done: (ctx) => litSafely(ctx) && simulated(ctx),
      },
    ],
  },
  {
    id: 'mission-find-fault',
    missionId: 'find-fault',
    name: 'Encontre o erro',
    summary: 'Um LED queimando e um servo derrubando a placa. Conserte os dois.',
    goal: 'Este circuito tem dois problemas reais. Corrija sem remover o LED nem o servo.',
    category: 'training',
    circuitId: 'preset-led-burn',
    steps: [
      {
        id: 'resistor',
        title: 'Proteja o LED',
        hint: 'Corte um fio do LED e refaça a ligação passando por um resistor de 220 Ω.',
        done: litSafely,
      },
      {
        id: 'supply',
        title: 'Alimente o servo por uma bateria, não pelo 5V do Arduino',
        hint: 'Adicione o Suporte 4× Pilhas AA e ligue o +6V ao VCC do servo.',
        done: (ctx) =>
          linked(ctx, ['power.battery.4xaa', /^VCC/], [SERVO, /^VCC$/]) &&
          !hasIssue(ctx, 'ERC_HIGH_CURRENT_ON_MCU', 'ERC_POWER_RAIL_CONFLICT'),
      },
      {
        id: 'ground',
        title: 'Una o GND da bateria ao GND do Arduino',
        hint: 'Sem um GND comum, o sinal do D9 não tem referência e o servo treme.',
        done: (ctx) =>
          linked(ctx, ['power.battery.4xaa', GROUND], [UNO, GROUND]) &&
          linked(ctx, [SERVO, GROUND], [UNO, GROUND]),
      },
      {
        id: 'approved',
        title: 'Deixe o ERC sem nenhum erro crítico',
        hint: 'Abra a aba Motor ERC à direita: cada item diz o que está errado e como resolver.',
        done: (ctx) => ctx.erc.summary.critical === 0 && has(ctx, LED) && has(ctx, SERVO),
      },
    ],
  },
  {
    id: 'mission-sonar',
    missionId: 'sonar',
    name: 'Meça distâncias',
    summary: 'Ligue um sensor ultrassônico para o robô enxergar obstáculos.',
    goal: 'Conecte o HC-SR04 ao Arduino e leia a distância na Serial.',
    category: 'training',
    steps: [
      {
        id: 'parts',
        title: 'Adicione um Arduino Uno e um ultrassônico HC-SR04',
        hint: 'Use Ctrl+K e digite o nome da peça para adicionar mais rápido.',
        done: (ctx) => has(ctx, UNO) && has(ctx, SONAR),
      },
      {
        id: 'power',
        title: 'Alimente o sensor: VCC no 5V e GND no GND',
        hint: 'O HC-SR04 precisa de 5V. No 3,3V ele falha ou mede errado.',
        done: (ctx) =>
          linked(ctx, [UNO, /^5V$/], [SONAR, /^VCC$/]) && linked(ctx, [UNO, GROUND], [SONAR, GROUND]),
      },
      {
        id: 'signals',
        title: 'Ligue TRIG e ECHO a dois pinos digitais diferentes',
        hint: 'TRIG dispara o som e ECHO devolve o tempo. D2 e D3 são boas escolhas.',
        done: (ctx) =>
          linked(ctx, [UNO, DIGITAL], [SONAR, /^TRIG$/]) &&
          linked(ctx, [UNO, DIGITAL], [SONAR, /^ECHO$/]) &&
          !linked(ctx, [SONAR, /^TRIG$/], [SONAR, /^ECHO$/]),
      },
      {
        id: 'approved',
        title: 'Confira: nenhum erro crítico no ERC',
        hint: 'Se aparecer algo em vermelho, abra a aba Motor ERC para ver a correção.',
        done: (ctx) => has(ctx, SONAR) && ctx.erc.summary.critical === 0,
      },
      {
        id: 'measure',
        title: 'Escolha o exemplo “Medir distância (HC-SR04)” e simule',
        hint: 'Os números de TRIG e ECHO no código precisam ser os pinos que você ligou. Mude a distância no Inspetor e veja a Serial acompanhar.',
        done: (ctx) => has(ctx, SONAR) && /\bpulseIn\s*\(/.test(withoutComments(ctx.code)) && simulated(ctx),
      },
    ],
  },
  {
    id: 'mission-motor',
    missionId: 'motor',
    name: 'Mova um motor sem queimar a placa',
    summary: 'Ponte H, bateria e GND comum: a base de todo robô móvel.',
    goal: 'O Arduino manda o sinal e a ponte H entrega a força.',
    category: 'robot',
    steps: [
      {
        id: 'parts',
        title: 'Reúna Arduino Uno, ponte H L298N, motor TT e uma bateria',
        hint: 'Serve a LiPo 2S ou o suporte de 4 pilhas AA.',
        done: (ctx) =>
          has(ctx, UNO) && has(ctx, DRIVER) && has(ctx, MOTOR) && BATTERIES.some((id) => has(ctx, id)),
      },
      {
        id: 'motor',
        title: 'Ligue os dois fios do motor em OUT1 e OUT2',
        hint: 'Nunca ligue o motor direto no Arduino: ele puxa até 800 mA e o pino aguenta 40 mA.',
        done: (ctx) =>
          linked(ctx, [DRIVER, /^OUT1$/], [MOTOR, /^M_/]) && linked(ctx, [DRIVER, /^OUT2$/], [MOTOR, /^M_/]),
      },
      {
        id: 'supply',
        title: 'Alimente a ponte H: bateria (+) no 12V',
        hint: 'O borne se chama 12V, mas aceita de 5 a 12V.',
        done: (ctx) => linked(ctx, [BATTERIES, /^VCC/], [DRIVER, /^V12$/]),
      },
      {
        id: 'ground',
        title: 'Una os três GND: bateria, ponte H e Arduino',
        hint: 'O GND comum é o erro mais frequente em robôs que “não obedecem”.',
        done: (ctx) =>
          linked(ctx, [BATTERIES, GROUND], [DRIVER, GROUND]) && linked(ctx, [UNO, GROUND], [DRIVER, GROUND]),
      },
      {
        id: 'control',
        title: 'Ligue IN1 e IN2 a pinos digitais, sem erro crítico no ERC',
        hint: 'Use D5 e D6. A combinação dos dois define o sentido do giro.',
        done: (ctx) =>
          linked(ctx, [UNO, DIGITAL], [DRIVER, /^IN1$/]) &&
          linked(ctx, [UNO, DIGITAL], [DRIVER, /^IN2$/]) &&
          ctx.erc.summary.critical === 0,
      },
    ],
  },
  {
    id: 'mission-line',
    missionId: 'line',
    name: 'Ensine o robô a seguir a linha',
    summary: 'O robô está montado, mas o código só anda reto. Complete-o e corra na pista.',
    goal: 'Leia os sensores, corrija o rumo e complete uma volta com o seu código.',
    category: 'line_follower',
    circuitId: 'preset-line-follower-v2',
    cadId: 'cad-line-follower-v2',
    assemblyId: 'asm-line-follower-v2',
    firmwareId: 'fw-line-start',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
    steps: [
      {
        id: 'try',
        title: 'Na Arena 3D, ligue o código e veja o robô sair da pista',
        hint: 'Abra a aba Arena 3D e clique em “Ligar o código”.',
        done: ({ track }) => track.leftLine || track.laps > 0,
      },
      {
        id: 'read',
        title: 'Leia os sensores do lado esquerdo e do direito',
        hint: 'Em “Editar o código”, dentro do loop: int esquerda = analogRead(A1); int direita = analogRead(A3);',
        done: ({ code }) => /\banalogRead\s*\(/.test(withoutComments(code)),
      },
      {
        id: 'lap',
        title: 'Vire para o lado que vê a linha e complete uma volta',
        hint: 'O preto lê perto de 900 e o branco perto de 80. Se esquerda > 500, deixe a roda esquerda mais lenta que a direita. Se direita > 500, faça o contrário.',
        done: ({ track }) => track.laps > 0,
      },
      {
        id: 'fast',
        title: `Faça uma volta em menos de ${FAST_LAP_SEC} segundos`,
        hint: 'Corrija na medida do erro: quanto mais longe do centro, mais forte a curva. O exemplo “Seguidor de linha” mostra como.',
        done: ({ track }) => track.bestLapSec !== null && track.bestLapSec < FAST_LAP_SEC,
      },
    ],
  },
];

export const findMission = (missionId: string | null | undefined): Mission | undefined =>
  MISSIONS.find((m) => m.missionId === missionId);

const DONE_KEY = 'lacor_missions_done';

export function readCompletedMissions(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function markMissionCompleted(missionId: string): void {
  const done = readCompletedMissions();
  if (done.includes(missionId)) return;
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify([...done, missionId]));
  } catch {
    // Sem localStorage a missão funciona igual; só o selo de concluída não fica.
  }
}
