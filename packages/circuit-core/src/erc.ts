import type {
  CircuitPartInstance,
  ComponentManifest,
  ErcIssue,
  ProjectDocument,
  Wire,
} from '@lacor/schema';
import { CATALOG_BY_ID, MORE_PARTS, MOTOR_DRIVERS, PART_BEHAVIOR, calculateTotalMassGrams, isCustomPart } from '@lacor/catalog';
import {
  buildNetlist,
  makePinKey,
  type ElectricalNet,
  type NetlistResult,
} from './netlist.js';

export type PartAlertKind = 'none' | 'warning' | 'critical' | 'burn';

export interface LedEvalState {
  currentMa: number;
  brightness: number; // 0..1
  burning: boolean;
  seriesResistanceOhms: number;
}

export interface ErcReport {
  issues: ErcIssue[];
  summary: {
    critical: number;
    warning: number;
    info: number;
  };
  netlist: NetlistResult;
  partAlerts: Record<string, PartAlertKind>;
  wireAlerts: Record<string, 'warning' | 'critical'>;
  ledStates: Record<string, LedEvalState>;
}

const RANGE_CHECKED = new Set(MORE_PARTS.map((p) => p.id));
/** Motores e bobinas de dois fios. */
const MOTORS = new Set(Object.values(CATALOG_BY_ID).filter((c) => c.pins.some((p) => p.id === 'M_POS')).map((c) => c.id));

function getNetForPin(
  netlist: NetlistResult,
  partId: string,
  pinId: string,
): ElectricalNet | undefined {
  const netId = netlist.pinToNetId[makePinKey(partId, pinId)];
  return netId ? netlist.netById[netId] : undefined;
}

interface ResistorEdge {
  part: CircuitPartInstance;
  resistanceOhms: number;
  netA: string;
  netB: string;
}

function findSeriesResistanceToSource(
  startNetId: string,
  netlist: NetlistResult,
  resistors: ResistorEdge[],
  targetPredicate: (net: ElectricalNet) => number | null,
): { voltageV: number; resistanceOhms: number } | null {
  const startNet = netlist.netById[startNetId];
  if (!startNet) return null;

  const direct = targetPredicate(startNet);
  if (direct !== null) {
    return { voltageV: direct, resistanceOhms: 0 };
  }

  // BFS through series resistors (up to 4 hops)
  const queue: Array<{ netId: string; totalR: number; depth: number }> = [
    { netId: startNetId, totalR: 0, depth: 0 },
  ];
  const visited = new Set<string>([startNetId]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.depth >= 4) continue;

    for (const r of resistors) {
      const nextNetId =
        r.netA === curr.netId ? r.netB : r.netB === curr.netId ? r.netA : null;
      if (!nextNetId || visited.has(nextNetId)) continue;
      visited.add(nextNetId);

      const nextNet = netlist.netById[nextNetId];
      if (!nextNet) continue;

      const totalR = curr.totalR + r.resistanceOhms;
      const foundV = targetPredicate(nextNet);
      if (foundV !== null) {
        return { voltageV: foundV, resistanceOhms: totalR };
      }

      queue.push({ netId: nextNetId, totalR, depth: curr.depth + 1 });
    }
  }

  return null;
}

export function runErc(
  parts: CircuitPartInstance[],
  wires: Wire[],
  catalog: Record<string, ComponentManifest> = CATALOG_BY_ID,
): ErcReport {
  const netlist = buildNetlist(parts, wires, catalog);
  const issues: ErcIssue[] = [];
  const partAlerts: Record<string, PartAlertKind> = {};
  const wireAlerts: Record<string, 'warning' | 'critical'> = {};
  const ledStates: Record<string, LedEvalState> = {};

  const markPart = (partId: string, kind: PartAlertKind) => {
    const rank: Record<PartAlertKind, number> = {
      none: 0,
      warning: 1,
      critical: 2,
      burn: 3,
    };
    const curr = partAlerts[partId] ?? 'none';
    if (rank[kind] > rank[curr]) {
      partAlerts[partId] = kind;
    }
  };

  const markWire = (wireId: string, sev: 'warning' | 'critical') => {
    if (wireAlerts[wireId] !== 'critical') {
      wireAlerts[wireId] = sev;
    }
  };

  let issueCounter = 1;
  const pushIssue = (issue: Omit<ErcIssue, 'id'>) => {
    issues.push({ id: `erc_${issueCounter++}`, ...issue });
    const sevKind = issue.severity === 'CRITICAL' ? 'critical' : 'warning';
    for (const pid of issue.affectedPartIds) {
      if (issue.code === 'ERC_LED_NO_RESISTOR') {
        markPart(pid, 'burn');
      } else {
        markPart(pid, sevKind);
      }
    }
    for (const wid of issue.affectedWireIds) {
      markWire(wid, sevKind);
    }
  };

  // 1. Short circuit VCC <-> GND and direct power rail voltage conflict (e.g. 5V <-> 3.3V)
  for (const net of netlist.nets) {
    if (net.hasPower && net.hasGround) {
      const partIds = [...new Set(net.pins.map((p) => p.partId))];
      pushIssue({
        code: 'ERC_SHORT_POWER_GND',
        severity: 'CRITICAL',
        title: 'Curto-circuito direto entre Alimentação e GND',
        message: `O nó ${net.id} conecta diretamente uma fonte (${net.powerVoltages.join('V, ')}V) ao terra (GND).`,
        suggestion:
          'Desconecte a ponte direta entre alimentação e GND antes de energizar a placa via USB.',
        affectedPartIds: partIds,
        affectedWireIds: net.wireIds,
        affectedPins: net.pins.map((p) => ({ partId: p.partId, pinId: p.pinId })),
      });
    } else if (net.hasPower && net.powerVoltages.length > 1) {
      const partIds = [...new Set(net.pins.map((p) => p.partId))];
      pushIssue({
        code: 'ERC_POWER_RAIL_CONFLICT',
        severity: 'CRITICAL',
        title: `Conflito direto entre trilhos ${net.powerVoltages.join('V ↔ ')}V`,
        message: `O nó ${net.id} une diretamente duas saídas de alimentação de tensões diferentes (${net.powerVoltages.join('V e ')}V), com risco de queima do regulador.`,
        suggestion:
          'Nunca interligue saídas 5V e 3,3V diretamente; mantenha trilhos separados e una apenas o GND comum.',
        affectedPartIds: partIds,
        affectedWireIds: net.wireIds,
        affectedPins: net.pins.map((p) => ({ partId: p.partId, pinId: p.pinId })),
      });
    }
  }

  // 2. Reversed polarity on non-MCU active parts
  for (const part of parts) {
    const manifest = catalog[part.componentId];
    if (!manifest || manifest.category === 'mcu' || manifest.category === 'base') continue;

    for (const pin of manifest.pins) {
      const net = getNetForPin(netlist, part.instanceId, pin.id);
      if (!net || net.wireIds.length === 0) continue;

      if (pin.type === 'ground' && net.hasPower && !net.hasGround) {
        pushIssue({
          code: 'ERC_POLARITY_REVERSED',
          severity: 'CRITICAL',
          title: `Polaridade invertida em ${part.label}`,
          message: `O pino ${pin.name} (GND) de ${part.label} está conectado a uma linha de alimentação (${net.maxSupplyVoltageV}V).`,
          suggestion: `Conecte ${part.label}:${pin.id} ao barramento GND comum da placa.`,
          affectedPartIds: [part.instanceId],
          affectedWireIds: net.wireIds,
          affectedPins: [{ partId: part.instanceId, pinId: pin.id }],
        });
      }

      if (pin.type === 'power' && net.hasGround && !net.hasPower) {
        pushIssue({
          code: 'ERC_POLARITY_REVERSED',
          severity: 'CRITICAL',
          title: `Alimentação ligada ao GND em ${part.label}`,
          message: `O pino de alimentação ${pin.name} de ${part.label} está ligado diretamente ao GND.`,
          suggestion: `Verifique a polaridade e conecte ${part.label}:${pin.id} à tensão correta.`,
          affectedPartIds: [part.instanceId],
          affectedWireIds: net.wireIds,
          affectedPins: [{ partId: part.instanceId, pinId: pin.id }],
        });
      }
    }
  }

  // 3. Logic level mismatch (5V vs 3.3V) — Heltec V3 & SHT31 datasheet rule (VDD + 0.3V)
  for (const net of netlist.nets) {
    if (net.maxLogicVoltageV >= 4.5 || net.maxSupplyVoltageV >= 4.5) {
      const highV = Math.max(net.maxLogicVoltageV, net.maxSupplyVoltageV);
      for (const entry of net.pins) {
        if (
          entry.spec.logicMaxV !== undefined &&
          entry.spec.logicMaxV <= 3.6 &&
          entry.spec.type !== 'power' &&
          entry.spec.type !== 'ground'
        ) {
          pushIssue({
            code: 'ERC_LOGIC_LEVEL_MISMATCH',
            severity: 'CRITICAL',
            title: `Conflito de nível lógico 5V ↔ 3,3V em ${entry.part.label}:${entry.spec.id}`,
            message: `${entry.part.label} opera em lógica máxima de ${entry.spec.logicMaxV}V, mas o nó ${net.id} recebe sinal de ${highV}V.`,
            suggestion:
              'Use um conversor bidirecional de nível lógico (5V ↔ 3,3V) ou conecte a uma placa 3,3V.',
            affectedPartIds: [entry.partId],
            affectedWireIds: net.wireIds,
            affectedPins: [{ partId: entry.partId, pinId: entry.pinId }],
          });
        }
      }
    }
  }

  // Specific Sensirion SHT31 rule: SDA/SCL max = VDD + 0.3V
  for (const part of parts) {
    if (part.componentId !== 'sensor.sht31') continue;
    const vinNet = getNetForPin(netlist, part.instanceId, 'VIN');
    const vinV = vinNet?.maxSupplyVoltageV ?? 0;
    if (vinV > 0 && vinV <= 3.6) {
      for (const busPinId of ['SDA', 'SCL']) {
        const busNet = getNetForPin(netlist, part.instanceId, busPinId);
        if (busNet && busNet.maxLogicVoltageV >= 4.5) {
          pushIssue({
            code: 'ERC_LOGIC_LEVEL_MISMATCH',
            severity: 'CRITICAL',
            title: `SHT31 em 3,3V conectado a barramento I²C de 5V (${busPinId})`,
            message: `${part.label} está alimentado em ${vinV}V (VIN), mas ${busPinId} está ligado diretamente a sinais de ${busNet.maxLogicVoltageV}V (limite absoluto Sensirion: VDD + 0,3V = ${(vinV + 0.3).toFixed(1)}V).`,
            suggestion:
              'Use a Heltec V3 (3,3V) em GPIO4/GPIO5, ou insira um conversor bidirecional I²C 5V↔3,3V ao testar no Arduino Uno.',
            affectedPartIds: [part.instanceId],
            affectedWireIds: busNet.wireIds,
            affectedPins: [{ partId: part.instanceId, pinId: busPinId }],
          });
        }
      }
    }
  }

  // 4. Reserved pins & IOREF misuse
  for (const wire of wires) {
    for (const end of [wire.from, wire.to]) {
      const part = parts.find((p) => p.instanceId === end.partId);
      if (!part) continue;
      const manifest = catalog[part.componentId];
      const spec = manifest?.pins.find((p) => p.id === end.pinId);
      if (!spec?.reservedReason) continue;

      if (part.componentId === 'board.arduino.uno' && spec.id === 'IOREF') {
        pushIssue({
          code: 'ERC_IOREF_MISUSE',
          severity: 'WARNING',
          title: `Uso incomum do pino IOREF em ${part.label}`,
          message: spec.reservedReason,
          suggestion:
            'Confirme se o fio não deveria estar conectado ao pino 3.3V ou 5V.',
          affectedPartIds: [part.instanceId],
          affectedWireIds: [wire.id],
          affectedPins: [{ partId: part.instanceId, pinId: spec.id }],
        });
      } else {
        pushIssue({
          code: 'ERC_RESERVED_PIN',
          severity: 'WARNING',
          title: `Pino reservado/sensível usado: ${part.label}:${spec.id}`,
          message: spec.reservedReason,
          suggestion:
            'Troque para um GPIO livre recomendado (ex.: GPIO4/GPIO5 para I²C na Heltec V3).',
          affectedPartIds: [part.instanceId],
          affectedWireIds: [wire.id],
          affectedPins: [{ partId: part.instanceId, pinId: spec.id }],
        });
      }
    }
  }

  // 5. High-current actuator (e.g. MG995) powered from MCU 5V/3V3 regulator
  for (const part of parts) {
    const manifest = catalog[part.componentId];
    if (!manifest || (manifest.electrical.stallCurrentMa ?? 0) < 500) continue;

    const vccNet = getNetForPin(netlist, part.instanceId, 'VCC');
    if (vccNet?.hasMcuPowerSource) {
      pushIssue({
        code: 'ERC_HIGH_CURRENT_ON_MCU',
        severity: 'WARNING',
        title: `Alta corrente (${manifest.electrical.stallCurrentMa} mA) ligada ao regulador do MCU`,
        message: `${part.label} pode drenar até ${manifest.electrical.stallCurrentMa} mA em stall, causando queda de tensão (brown-out reset) ou dano ao regulador da placa.`,
        suggestion:
          'Alimente o atuador com fonte externa 5–6V / Buck dedicado e mantenha o GND comum com o microcontrolador.',
        affectedPartIds: [part.instanceId],
        affectedWireIds: vccNet.wireIds,
        affectedPins: [{ partId: part.instanceId, pinId: 'VCC' }],
      });
    }
  }

  // 5b. DC Motor (TT or FA-130) connected directly to MCU GPIO (without L298N H-Bridge)
  for (const part of parts) {
    if (!MOTORS.has(part.componentId)) continue;
    const stallMa = catalog[part.componentId]?.electrical.stallCurrentMa ?? 800;
    for (const pinId of ['M_POS', 'M_NEG']) {
      const motorNet = getNetForPin(netlist, part.instanceId, pinId);
      if (!motorNet) continue;
      const hasDriver = motorNet.pins.some((p) => p.part.componentId in MOTOR_DRIVERS);
      if (motorNet.hasMcuDigitalSource && !hasDriver) {
        pushIssue({
          code: 'ERC_MOTOR_DIRECT_GPIO',
          severity: 'CRITICAL',
          title: `Motor DC ligado diretamente ao pino GPIO da MCU (${part.label}:${pinId})`,
          message: `${part.label} exige até ${stallMa} mA em stall e gera picos indutivos (back-EMF) que queimam pinos GPIO (limite 40 mA).`,
          suggestion:
            'Use uma Ponte H L298N (saídas OUT1/OUT2 ou OUT3/OUT4) ou driver MOSFET com fonte externa (LiPo 2S / 4×AA) para acionar o motor.',
          affectedPartIds: [part.instanceId],
          affectedWireIds: motorNet.wireIds,
          affectedPins: [{ partId: part.instanceId, pinId }],
        });
      }
    }
  }

  // 5d. High-RPM Mini Motor FA-130 (Drone) without decoupling capacitor (100nF ceramic / 470uF electrolytic)
  const fa130Motors = parts.filter((p) => p.componentId === 'actuator.motor.fa130');
  if (fa130Motors.length > 0) {
    const hasDecouplingCap = parts.some(
      (p) =>
        p.componentId === 'passive.capacitor.ceramic' ||
        p.componentId === 'passive.capacitor.electrolytic',
    );
    if (!hasDecouplingCap) {
      pushIssue({
        code: 'ERC_MOTOR_NO_DECOUPLING_CAP',
        severity: 'WARNING',
        title: `Mini Motor FA-130 sem capacitor de desacoplamento/filtro`,
        message: `Motores FA-130 de alta rotação geram forte ruído de escovas e picos de corrente que reiniciam o microcontrolador em voo.`,
        suggestion:
          'Adicione capacitores cerâmicos de 100 nF em paralelo nos terminais dos motores e um eletrolítico de 470 µF no barramento da bateria.',
        affectedPartIds: fa130Motors.map((m) => m.instanceId),
        affectedWireIds: [],
        affectedPins: fa130Motors.map((m) => ({ partId: m.instanceId, pinId: 'M_POS' })),
      });
    }
  }

  // 5c. Ultrasonic HC-SR04 ECHO (5V output) connected directly to 3.3V MCU GPIO
  for (const part of parts) {
    if (part.componentId !== 'sensor.hcsr04') continue;
    const echoNet = getNetForPin(netlist, part.instanceId, 'ECHO');
    if (!echoNet) continue;
    for (const entry of echoNet.pins) {
      if (
        entry.manifest.category === 'mcu' &&
        entry.spec.type !== 'power' &&
        entry.spec.type !== 'ground' &&
        ((entry.spec.logicMaxV !== undefined && entry.spec.logicMaxV <= 3.6) ||
          (entry.manifest.electrical.logicLevelV !== undefined &&
            entry.manifest.electrical.logicLevelV <= 3.3))
      ) {
        pushIssue({
          code: 'ERC_HCSR04_ECHO_3V3',
          severity: 'CRITICAL',
          title: `Pino ECHO (5V) do HC-SR04 ligado diretamente a GPIO 3,3V (${entry.part.label}:${entry.spec.id})`,
          message: `${part.label}:ECHO entrega pulso lógico de 5V, excedendo o limite de 3,3V de ${entry.part.label}:${entry.spec.id}.`,
          suggestion:
            'Use um divisor resistivo (1 kΩ + 2 kΩ) ou um Conversor Lógico 5V↔3,3V no pino ECHO antes de ligar ao ESP32/Heltec.',
          affectedPartIds: [part.instanceId, entry.partId],
          affectedWireIds: echoNet.wireIds,
          affectedPins: [
            { partId: part.instanceId, pinId: 'ECHO' },
            { partId: entry.partId, pinId: entry.pinId },
          ],
        });
      }
    }
  }

  // 6. LED without series resistor & real current estimation
  const resistors: ResistorEdge[] = [];
  for (const part of parts) {
    if (part.componentId !== 'passive.resistor.tht') continue;
    const netA = netlist.pinToNetId[makePinKey(part.instanceId, 'A')];
    const netB = netlist.pinToNetId[makePinKey(part.instanceId, 'B')];
    if (netA && netB) {
      const rVal = Number(part.attrs.resistanceOhms ?? 220);
      resistors.push({
        part,
        resistanceOhms: Math.max(1, rVal),
        netA,
        netB,
      });
    }
  }

  for (const part of parts) {
    if (part.componentId !== 'indicator.led.5mm') continue;
    const manifest = catalog[part.componentId];
    const vf = manifest?.electrical.forwardVoltageV ?? 2.0;

    const anodeNetId = netlist.pinToNetId[makePinKey(part.instanceId, 'ANODE')];
    const cathodeNetId = netlist.pinToNetId[makePinKey(part.instanceId, 'CATHODE')];
    if (!anodeNetId || !cathodeNetId) {
      ledStates[part.instanceId] = {
        currentMa: 0,
        brightness: 0,
        burning: false,
        seriesResistanceOhms: 0,
      };
      continue;
    }

    const posPath = findSeriesResistanceToSource(anodeNetId, netlist, resistors, (net) => {
      const v = Math.max(net.maxSupplyVoltageV, net.maxLogicVoltageV);
      return v > 0 ? v : null;
    });

    const gndPath = findSeriesResistanceToSource(cathodeNetId, netlist, resistors, (net) =>
      net.hasGround ? 0 : null,
    );

    if (posPath && gndPath) {
      const totalR = posPath.resistanceOhms + gndPath.resistanceOhms;
      const vDrop = Math.max(0, posPath.voltageV - vf);
      if (totalR === 0 && vDrop > 0) {
        const estMa = Math.round((vDrop / 25) * 1000); // ~25 ohm internal pin resistance
        ledStates[part.instanceId] = {
          currentMa: estMa,
          brightness: 1,
          burning: true,
          seriesResistanceOhms: 0,
        };
        const affectedWires = [
          ...(netlist.netById[anodeNetId]?.wireIds ?? []),
          ...(netlist.netById[cathodeNetId]?.wireIds ?? []),
        ];
        pushIssue({
          code: 'ERC_LED_NO_RESISTOR',
          severity: 'CRITICAL',
          title: `LED sem resistor limitador em ${part.label}`,
          message: `${part.label} está conectado diretamente entre ${posPath.voltageV}V e GND sem resistor em série (corrente estimada ~${estMa} mA, acima do limite de 20 mA).`,
          suggestion:
            'Insira um resistor de 220 Ω a 330 Ω em série com o anodo ou catodo do LED.',
          affectedPartIds: [part.instanceId],
          affectedWireIds: affectedWires,
          affectedPins: [
            { partId: part.instanceId, pinId: 'ANODE' },
            { partId: part.instanceId, pinId: 'CATHODE' },
          ],
        });
      } else {
        const currentMa = Number(((vDrop / Math.max(1, totalR)) * 1000).toFixed(1));
        const brightness = Math.max(0, Math.min(1, currentMa / 15));
        const overCurrent = currentMa > 25;
        ledStates[part.instanceId] = {
          currentMa,
          brightness,
          burning: overCurrent,
          seriesResistanceOhms: totalR,
        };
        if (overCurrent) {
          pushIssue({
            code: 'ERC_LED_OVERCURRENT',
            severity: 'WARNING',
            title: `Corrente elevada no LED ${part.label} (${currentMa} mA)`,
            message: `Com ${totalR} Ω em série a ${posPath.voltageV}V, a corrente estimada é ${currentMa} mA (recomendado ≤ 20 mA).`,
            suggestion: 'Aumente o resistor para pelo menos 220 Ω.',
            affectedPartIds: [part.instanceId],
            affectedWireIds: [],
            affectedPins: [{ partId: part.instanceId, pinId: 'ANODE' }],
          });
        }
      }
    } else {
      ledStates[part.instanceId] = {
        currentMa: 0,
        brightness: 0,
        burning: false,
        seriesResistanceOhms: 0,
      };
    }
  }

  // LEDs sem resistor na placa: cada cor ou segmento precisa do seu
  for (const part of parts) {
    const behavior = PART_BEHAVIOR[part.componentId];
    if (!behavior?.common || !behavior.lamps) continue;
    const grounded = behavior.common.some((pin) => getNetForPin(netlist, part.instanceId, pin)?.hasGround);
    const bare = Object.values(behavior.lamps).filter((pin) => {
      const net = getNetForPin(netlist, part.instanceId, pin);
      return net && (net.hasMcuDigitalSource || net.hasPower);
    });
    if (!grounded || bare.length === 0) continue;
    pushIssue({
      code: 'ERC_LED_NO_RESISTOR',
      severity: 'CRITICAL',
      title: `${part.label} sem resistor`,
      message: `${bare.join(', ')} ${bare.length > 1 ? 'recebem' : 'recebe'} tensão direto, sem nada que limite a corrente.`,
      suggestion: 'Ponha um resistor de 220 Ω em série com cada cor ou segmento.',
      affectedPartIds: [part.instanceId],
      affectedWireIds: bare.flatMap((pin) => getNetForPin(netlist, part.instanceId, pin)?.wireIds ?? []),
      affectedPins: bare.map((pinId) => ({ partId: part.instanceId, pinId })),
    });
  }

  // Regulador entrega tensão só se receber
  for (const part of parts) {
    if (!part.componentId.startsWith('power.regulator.')) continue;
    const input = part.componentId.endsWith('lm2596') ? 'IN+' : 'VIN';
    const output = getNetForPin(netlist, part.instanceId, input === 'IN+' ? 'OUT+' : 'OUT');
    if (!output?.wireIds.length || getNetForPin(netlist, part.instanceId, input)?.hasPower) continue;
    pushIssue({
      code: 'ERC_REGULATOR_NO_INPUT',
      severity: 'WARNING',
      title: `${part.label} sem energia na entrada`,
      message: `A saída está ligada, mas nada alimenta o pino ${input}.`,
      suggestion: `Ligue a bateria em ${input} e una os GNDs.`,
      affectedPartIds: [part.instanceId],
      affectedWireIds: [],
      affectedPins: [{ partId: part.instanceId, pinId: input }],
    });
  }

  // Peças com faixa de tensão conhecida: a tensão de alimentação precisa caber na faixa informada
  for (const net of netlist.nets) {
    if (!net.hasPower) continue;
    for (const pin of net.pins) {
      const { vccMinV, vccMaxV } = pin.manifest.electrical;
      if (pin.spec.type !== 'power' || pin.spec.nominalVoltageV !== undefined || !(isCustomPart(pin.manifest.id) || RANGE_CHECKED.has(pin.manifest.id))) continue;
      const volts = net.maxSupplyVoltageV;
      const over = vccMaxV !== undefined && volts > vccMaxV;
      const under = vccMinV !== undefined && volts < vccMinV;
      if (!over && !under) continue;
      const [v, limit] = [volts, over ? vccMaxV : vccMinV].map((n) => String(n).replace('.', ','));
      pushIssue({
        code: 'ERC_SUPPLY_RANGE',
        severity: over ? 'CRITICAL' : 'WARNING',
        title: over ? `Tensão alta demais em ${pin.part.label}` : `Tensão baixa demais em ${pin.part.label}`,
        message: `${pin.spec.name} recebe ${v} V, e o ${over ? 'máximo' : 'mínimo'} da peça é ${limit} V.`,
        suggestion: over
          ? 'Ligue a peça em uma fonte menor ou use um regulador de tensão.'
          : 'Ligue a peça em uma fonte com a tensão certa.',
        affectedPartIds: [pin.partId],
        affectedWireIds: net.wireIds,
        affectedPins: [{ partId: pin.partId, pinId: pin.pinId }],
      });
    }
  }

  const summary = {
    critical: issues.filter((i) => i.severity === 'CRITICAL').length,
    warning: issues.filter((i) => i.severity === 'WARNING').length,
    info: issues.filter((i) => i.severity === 'INFO').length,
  };

  return {
    issues,
    summary,
    netlist,
    partAlerts,
    wireAlerts,
    ledStates,
  };
}

export function generatePrePowerChecklist(
  project: ProjectDocument,
  report: ErcReport,
  catalog: Record<string, ComponentManifest> = CATALOG_BY_ID,
): string {
  const mass = calculateTotalMassGrams(project.circuit.parts, catalog);
  const lines: string[] = [
    `# Checklist Pré-Energização — ${project.name}`,
    ``,
    `- **Componentes:** ${project.circuit.parts.length} · **Fios:** ${project.circuit.wires.length} · **Massa estimada:** ${mass} g`,
    `- **Status ERC:** ${report.summary.critical} Crítico(s) · ${report.summary.warning} Aviso(s)`,
    ``,
    `## Verificações Obrigatórias Antes de Ligar o USB / Bateria`,
    `- [ ] Confirmar ausência de curto entre VCC (5V / 3,3V) e GND com multímetro (tudo desligado).`,
    `- [ ] Conferir polaridade de alimentação (vermelho = VCC, preto/marrom = GND) em cada módulo.`,
    `- [ ] Verificar compatibilidade de nível lógico (5V vs 3,3V) em barramentos I²C/UART.`,
    `- [ ] Confirmar GND comum entre microcontrolador e fontes externas de servos/motores.`,
  ];

  if (report.issues.length > 0) {
    lines.push(``, `## Achados do Motor ERC (${report.issues.length})`);
    for (const issue of report.issues) {
      lines.push(
        `- [ ] **[${issue.severity}] ${issue.title}** — ${issue.message} *Ação:* ${issue.suggestion}`,
      );
    }
  } else {
    lines.push(``, `## Achados do Motor ERC`, `- [x] Nenhum erro elétrico estático detectado. Prossiga com inspeção visual na bancada física.`);
  }

  return lines.join('\n');
}
