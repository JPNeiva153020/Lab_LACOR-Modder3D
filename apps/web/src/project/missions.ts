import type { CircuitPartInstance } from '@lacor/schema';
import type { ErcReport } from '@lacor/circuit-core';
import type { TrackProgress } from '../store/useArenaStore.js';
import type { RobotProgress } from './useRobotProgress.js';
import type { LegoSection } from '@lacor/schema';
import { EMPTY_BLOCKS, defaultLego, portOf, setupCode } from '../lego/config.js';
import type { LegoProgress } from '../store/useLegoStore.js';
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
  /** Só nas missões com `usesStudios`. */
  robot?: RobotProgress | null;
  /** A montagem do aluno está na Arena. */
  ownRobotInArena?: boolean;
  lego?: LegoProgress & { config: LegoSection };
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
  /** Mostra os passos também no CAD e na Montagem. */
  usesStudios?: boolean;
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

const between = (value: number | undefined, min: number, max: number) =>
  value !== undefined && value >= min && value <= max;

/** Furos abertos na peça, contando repetições e espelho. */
const holes = ({ robot }: MissionContext) =>
  (robot?.features ?? [])
    .filter((f) => f.enabled && f.op === 'subtract' && (f.kind === 'cylinder' || f.kind === 'mount_cutout'))
    .reduce(
      (sum, f) =>
        sum +
        (f.kind === 'mount_cutout' ? 2 : 1) *
          (f.pattern && f.pattern.kind !== 'none' ? f.pattern.count : 1) *
          (f.mirrorAxis && f.mirrorAxis !== 'none' ? 2 : 1),
      0,
    );
const mounted = ({ robot }: MissionContext, refId: string) => robot?.parts.some((p) => p.refId === refId) ?? false;

const hasMotors = ({ lego }: MissionContext) =>
  lego !== undefined && Boolean(portOf(lego.config, 'motor_left') && portOf(lego.config, 'motor_right'));
const usedColor = ({ lego }: MissionContext) => lego?.used.some((u) => u.startsWith('color_')) ?? false;
const FAST_LEGO_LAP_SEC = 45;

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
  {
    id: 'mission-own-robot',
    missionId: 'own-robot',
    name: 'Do desenho à pista',
    summary: 'Desenhe a base no CAD, monte o robô em cima dela e complete uma volta.',
    goal: 'Um robô seu, do começo ao fim: base desenhada, peças montadas e volta na pista.',
    category: 'line_follower',
    circuitId: 'preset-line-follower-v2',
    firmwareId: 'fw-line-follower',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
    usesStudios: true,
    steps: [
      {
        id: 'plate',
        title: 'No CAD 3D, crie a base: uma caixa de 80 a 120 mm de largura, 100 a 160 de profundidade e 2 a 6 de altura',
        hint: 'Abra a aba CAD 3D e adicione uma Caixa. Mude largura, altura e profundidade no painel da esquerda.',
        done: ({ robot }) =>
          robot?.features.some(
            (f) =>
              f.enabled &&
              f.kind === 'box' &&
              f.op === 'add' &&
              between(f.params.width, 80, 120) &&
              between(f.params.depth, 100, 160) &&
              between(f.params.height, 2, 6),
          ) ?? false,
      },
      {
        id: 'holes',
        title: 'Abra pelo menos dois furos para os parafusos',
        hint: 'Adicione um Cilindro com raio de 1,6 mm, mais alto que a base, e mude a operação para Cortar. Ctrl+D duplica o furo.',
        done: (ctx) => holes(ctx) >= 2,
      },
      {
        id: 'insert',
        title: 'Na Montagem 3D, insira a peça do CAD',
        hint: 'Clique em “Inserir Peça Atual do CAD 3D”. Depois mude o Y para 12, a altura do eixo das rodas.',
        done: ({ robot }) => robot?.parts.some((p) => p.sourceKind === 'cad_active') ?? false,
      },
      {
        id: 'parts',
        title: 'Monte uma roda de cada lado, a barra de linha e a bateria',
        hint: 'Adicione a peça e clique em Snap: ela encaixa na base. Na segunda roda, ponha um X negativo antes do Snap.',
        done: (ctx) => {
          const wheels = ctx.robot?.parts.filter((p) => p.sourceKind === 'wheel') ?? [];
          return (
            wheels.some((w) => w.positionMm[0] < 0) &&
            wheels.some((w) => w.positionMm[0] > 0) &&
            mounted(ctx, 'sensor.ir.line_5ch') &&
            BATTERIES.some((id) => mounted(ctx, id))
          );
        },
      },
      {
        id: 'inspect',
        title: 'Passe no gabarito Seguidor Pro sem peças se atravessando',
        hint: 'Escolha o gabarito à direita. Se houver colisão, a lista mostra quais peças separar.',
        done: ({ robot }) =>
          robot !== null &&
          robot !== undefined &&
          robot.gaugeId === 'line_follower_pro' &&
          robot.parts.length >= 5 &&
          robot.gaugePassed &&
          robot.collisions === 0,
      },
      {
        id: 'launch',
        title: 'Envie a montagem para a Arena 3D',
        hint: 'O botão azul fica no fim do painel direito da Montagem.',
        done: ({ ownRobotInArena }) => ownRobotInArena ?? false,
      },
      {
        id: 'lap',
        title: 'Ligue o código e complete uma volta com o seu robô',
        hint: 'O peso e o tamanho da sua montagem valem na física. Se o robô escapar da linha, diminua a velocidade no código.',
        done: ({ track, ownRobotInArena }) => Boolean(ownRobotInArena) && track.laps > 0,
      },
    ],
  },
  {
    id: 'mission-lego-moves',
    missionId: 'lego-moves',
    name: 'SPIKE: primeiros movimentos',
    summary: 'Ligue os motores do SPIKE e monte um caminho com blocos.',
    goal: 'Um robô que anda, vira e repete, tudo em blocos.',
    category: 'training',
    lego: () => {
      const base = { ...defaultLego('spike'), ports: {}, mode: 'blocks' as const, blocks: EMPTY_BLOCKS };
      return { ...base, code: `${setupCode(base)}\n` };
    },
    steps: [
      {
        id: 'motors',
        title: 'Ligue o motor esquerdo e o motor direito em duas portas',
        hint: 'No painel da esquerda, escolha Motor esquerdo na porta A e Motor direito na porta B.',
        done: hasMotors,
      },
      {
        id: 'straight',
        title: 'Faça o robô andar pelo menos 200 mm',
        hint: 'Em Movimento, arraste Andar para dentro de “Quando o programa começar”. Depois clique em Rodar.',
        done: ({ lego }) => (lego?.farthestMm ?? 0) >= 190,
      },
      {
        id: 'turn',
        title: 'Junte um bloco Virar e rode de novo',
        hint: 'Positivo vira para a direita; negativo, para a esquerda.',
        done: ({ lego }) => Boolean(lego?.ran) && lego!.farthestMm >= 190 && lego!.config.code.includes('robo.turn('),
      },
      {
        id: 'loop',
        title: 'Coloque andar e virar dentro de um Repetir para fazer um quadrado',
        hint: 'O bloco Repetir fica em Controle. Um quadrado tem 4 lados de 90 graus. Veja o código pronto na aba Python.',
        done: ({ lego }) => Boolean(lego?.ran) && /for _ in range\(\d+\):\s+robo\.(straight|turn)[^\n]*\s+robo\.(straight|turn)/.test(lego!.config.code),
      },
    ],
  },
  {
    id: 'mission-lego-line',
    missionId: 'lego-line',
    name: 'SPIKE: seguidor de linha',
    summary: 'Leia a luz da pista e complete uma volta com blocos ou Python.',
    goal: 'O mesmo raciocínio das provas de robótica, com um sensor de cor.',
    category: 'line_follower',
    lego: () => {
      const base = { ...defaultLego('spike'), ports: { A: 'motor_left' as const, B: 'motor_right' as const } };
      return { ...base, code: `${setupCode(base)}\n\n# Ligue o sensor de cor no painel e escreva seu programa aqui.\n` };
    },
    steps: [
      {
        id: 'sensor',
        title: 'Ligue um sensor de cor no centro',
        hint: 'Escolha a porta C no painel da esquerda.',
        done: ({ lego }) => Boolean(lego && portOf(lego.config, 'color_center')),
      },
      {
        id: 'read',
        title: 'Rode um programa que use o sensor',
        hint: 'Em Python: print(cor.reflection()). Preto dá perto de 0 e branco, perto de 100.',
        done: usedColor,
      },
      {
        id: 'edge',
        title: 'Siga a borda da linha por 500 mm',
        hint: 'Se a luz passou de 50, o sensor saiu para o branco: vire para um lado. Se não, vire para o outro. Repita sem parar.',
        done: (ctx) => usedColor(ctx) && (ctx.lego?.farthestMm ?? 0) >= 500,
      },
      {
        id: 'lap',
        title: 'Complete uma volta',
        hint: 'Se o robô perder a linha nas curvas, diminua a velocidade. O programa pronto “Seguir linha com um sensor” mostra uma solução.',
        done: (ctx) => usedColor(ctx) && (ctx.lego?.laps ?? 0) > 0,
      },
      {
        id: 'fast',
        title: `Faça uma volta em menos de ${FAST_LEGO_LAP_SEC} segundos`,
        hint: 'Vire conforme o tamanho do erro, em vez de sempre o mesmo tanto. Aí dá para aumentar a velocidade.',
        done: ({ lego }) => lego?.bestLapSec != null && lego.bestLapSec < FAST_LEGO_LAP_SEC,
      },
    ],
  },
  {
    id: 'mission-lego-vision',
    missionId: 'lego-vision',
    name: 'Visão computacional: a câmera na pista',
    summary: 'Veja a imagem virar números e dirija só com a câmera.',
    goal: 'Entender o caminho da imagem até a decisão: foto, preto e branco, centro da linha.',
    category: 'line_follower',
    lego: () => {
      const base = { ...defaultLego('spike'), ports: { A: 'motor_left' as const, B: 'motor_right' as const } };
      return { ...base, code: `${setupCode(base)}\n` };
    },
    steps: [
      {
        id: 'camera',
        title: 'Ligue a câmera',
        hint: 'O botão fica no painel da esquerda, embaixo das portas. As imagens aparecem embaixo do programa.',
        done: ({ lego }) => Boolean(lego?.config.camera),
      },
      {
        id: 'print',
        title: 'Escreva na saída a posição da linha que a câmera vê',
        hint: 'Em Python: print(camera.line()). Nos blocos: Escrever, com “câmera: posição da linha”.',
        done: ({ lego }) => Boolean(lego?.used.includes('camera')) && /print\(.*camera\.line\(\)/.test(lego!.config.code),
      },
      {
        id: 'steer',
        title: 'Vire o robô com esse número e ande 500 mm',
        hint: 'robo.drive(100, camera.line()) quase resolve. Quando a linha some da imagem, camera.line() dá None: trate esse caso.',
        done: ({ lego }) => Boolean(lego?.used.includes('camera')) && !lego!.used.some((u) => u.startsWith('color_')) && lego!.farthestMm >= 500,
      },
      {
        id: 'lap',
        title: 'Complete uma volta só com a câmera',
        hint: 'Guarde o último valor da linha para saber para que lado girar quando ela sumir.',
        done: ({ lego }) => Boolean(lego?.used.includes('camera')) && !lego!.used.some((u) => u.startsWith('color_')) && lego!.laps > 0,
      },
    ],
  },
  {
    id: 'mission-lego-rescue',
    missionId: 'lego-rescue',
    name: 'Sala de Resgate: pegar e soltar',
    summary: 'Monte a garra, ache as vítimas com a câmera e entregue cada uma na área certa.',
    goal: 'Juntar tudo de uma prova: sensor, câmera, braço e garra em um programa só.',
    category: 'line_follower',
    lego: () => {
      const base = { ...defaultLego('spike'), track: 'obr_resgate' };
      return { ...base, code: `${setupCode(base)}\n\n# Ligue os motores do braço e da garra no painel e escreva seu programa aqui.\n` };
    },
    steps: [
      {
        id: 'claw',
        title: 'Ligue o motor do braço e o da garra',
        hint: 'Use as portas E e F no painel da esquerda. O braço e a garra aparecem no robô.',
        done: ({ lego }) => Boolean(lego && portOf(lego.config, 'motor_tool') && portOf(lego.config, 'motor_claw')),
      },
      {
        id: 'camera',
        title: 'Ligue a câmera e veja uma vítima com ela',
        hint: 'Com a inclinação em 30°, a câmera enxerga mais longe. Em Python: print(camera.ball()) dá lado, altura, tamanho e cor.',
        done: ({ lego }) => Boolean(lego?.config.camera && lego.used.includes('camera')) && lego!.config.code.includes('camera.ball()'),
      },
      {
        id: 'grab',
        title: 'Pegue uma vítima',
        hint: 'Pare com a esfera entre os dedos, baixe o braço e feche com garra.run_until_stalled(200, then=Stop.HOLD, duty_limit=50).',
        done: ({ lego }) => lego?.held ?? false,
      },
      {
        id: 'deliver',
        title: 'Entregue uma vítima na área certa',
        hint: 'Prateada é viva e vai para o verde. Preta é morta e vai para o vermelho. Só conta com a esfera inteira dentro e solta.',
        done: ({ lego }) => (lego?.rescuedRight ?? 0) >= 1,
      },
      {
        id: 'all',
        title: 'Entregue as três na área certa, na mesma tentativa',
        hint: 'O programa pronto “Resgatar as vítimas” mostra uma solução. Depois clique em Sortear vítimas e veja se ele ainda acerta.',
        done: ({ lego }) => (lego?.rescuedRight ?? 0) >= 3,
      },
    ],
  },
  {
    id: 'mission-event-rehearsal',
    missionId: 'event-rehearsal',
    name: 'Ensaio da prova de resgate',
    summary: 'Pista no estilo OBR: uma volta limpa, depois três seguidas sem encostar no robô.',
    goal: 'Uma volta boa pode ser sorte. Três seguidas mostram que o robô está pronto.',
    category: 'line_follower',
    areas: ['events'],
    circuitId: 'preset-line-follower-sonar',
    cadId: 'cad-line-follower-v2',
    assemblyId: 'asm-line-follower-v2',
    firmwareId: 'fw-obr',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
    arenaConfig: { lineTrackTemplate: 'obr_completa' },
    steps: [
      {
        id: 'lap',
        title: 'Complete uma volta com o código ligado',
        hint: 'Abra a Arena 3D e clique em “Ligar o código”. O robô passa por falhas na linha, cruzamento e obstáculo.',
        done: ({ track }) => track.laps > 0,
      },
      {
        id: 'three',
        title: 'Complete três voltas seguidas, sem voltar à largada',
        hint: 'Se ele falhar na segunda ou na terceira, veja em Voltas em que parte da pista o erro cresce.',
        done: ({ track }) => track.laps >= 3,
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
