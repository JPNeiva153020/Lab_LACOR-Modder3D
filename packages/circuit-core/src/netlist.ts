import type {
  CircuitPartInstance,
  ComponentManifest,
  PinSpec,
  Wire,
} from '@lacor/schema';
import { UnionFind } from './unionFind.js';

export function makePinKey(partId: string, pinId: string): string {
  return `${partId}:${pinId}`;
}

export interface NetPinEntry {
  partId: string;
  pinId: string;
  key: string;
  part: CircuitPartInstance;
  manifest: ComponentManifest;
  spec: PinSpec;
}

export interface ElectricalNet {
  id: string;
  pins: NetPinEntry[];
  wireIds: string[];
  hasGround: boolean;
  hasPower: boolean;
  powerVoltages: number[];
  maxSupplyVoltageV: number;
  maxLogicVoltageV: number;
  hasMcuPowerSource: boolean;
  hasMcuDigitalSource: boolean;
  isFloating: boolean;
}

export interface NetlistResult {
  nets: ElectricalNet[];
  netById: Record<string, ElectricalNet>;
  pinToNetId: Record<string, string>;
}

export function buildNetlist(
  parts: CircuitPartInstance[],
  wires: Wire[],
  catalog: Record<string, ComponentManifest>,
): NetlistResult {
  const uf = new UnionFind();
  const pinEntryMap = new Map<string, NetPinEntry>();
  const bbGroupFirstKey = new Map<string, string>();

  for (const part of parts) {
    const manifest = catalog[part.componentId];
    if (!manifest) continue;

    for (const spec of manifest.pins) {
      const key = makePinKey(part.instanceId, spec.id);
      uf.add(key);
      pinEntryMap.set(key, {
        partId: part.instanceId,
        pinId: spec.id,
        key,
        part,
        manifest,
        spec,
      });

      if (spec.breadboardGroup) {
        const groupKey = `${part.instanceId}::${spec.breadboardGroup}`;
        const existing = bbGroupFirstKey.get(groupKey);
        if (existing) {
          uf.union(existing, key);
        } else {
          bbGroupFirstKey.set(groupKey, key);
        }
      }
    }
  }

  for (const wire of wires) {
    const fromKey = makePinKey(wire.from.partId, wire.from.pinId);
    const toKey = makePinKey(wire.to.partId, wire.to.pinId);
    if (pinEntryMap.has(fromKey) && pinEntryMap.has(toKey)) {
      uf.union(fromKey, toKey);
    }
  }

  const rootToWires = new Map<string, string[]>();
  for (const wire of wires) {
    const fromKey = makePinKey(wire.from.partId, wire.from.pinId);
    if (!pinEntryMap.has(fromKey)) continue;
    const root = uf.find(fromKey);
    const list = rootToWires.get(root);
    if (list) {
      list.push(wire.id);
    } else {
      rootToWires.set(root, [wire.id]);
    }
  }

  const nets: ElectricalNet[] = [];
  const netById: Record<string, ElectricalNet> = {};
  const pinToNetId: Record<string, string> = {};

  let idx = 1;
  for (const [root, keys] of uf.groups().entries()) {
    const entries = keys
      .map((k) => pinEntryMap.get(k))
      .filter((e): e is NetPinEntry => Boolean(e));

    const wireIds = rootToWires.get(root) ?? [];
    // Skip isolated single breadboard pins with no wires to keep netlist compact
    if (wireIds.length === 0 && entries.every((e) => e.manifest.category === 'base')) {
      continue;
    }

    const netId = `NET_${idx++}`;
    let hasGround = false;
    let hasPower = false;
    const powerVoltagesSet = new Set<number>();
    let maxSupplyVoltageV = 0;
    let maxLogicVoltageV = 0;
    let hasMcuPowerSource = false;
    let hasMcuDigitalSource = false;

    for (const entry of entries) {
      pinToNetId[entry.key] = netId;
      const isMcu = entry.manifest.category === 'mcu';

      if (entry.spec.type === 'ground' && isMcu) {
        hasGround = true;
      }

      if (entry.spec.type === 'power' && entry.spec.nominalVoltageV !== undefined && isMcu) {
        hasPower = true;
        hasMcuPowerSource = true;
        powerVoltagesSet.add(entry.spec.nominalVoltageV);
        if (entry.spec.nominalVoltageV > maxSupplyVoltageV) {
          maxSupplyVoltageV = entry.spec.nominalVoltageV;
        }
      }

      if (
        isMcu &&
        (entry.spec.type === 'digital' ||
          entry.spec.type === 'pwm' ||
          entry.spec.type === 'i2c_sda' ||
          entry.spec.type === 'i2c_scl' ||
          entry.spec.type === 'uart_tx')
      ) {
        hasMcuDigitalSource = true;
        const lv = entry.spec.logicVoltageV ?? entry.manifest.electrical.logicLevelV ?? 5.0;
        if (lv > maxLogicVoltageV) {
          maxLogicVoltageV = lv;
        }
      }
    }

    const net: ElectricalNet = {
      id: netId,
      pins: entries,
      wireIds,
      hasGround,
      hasPower,
      powerVoltages: [...powerVoltagesSet].sort((a, b) => a - b),
      maxSupplyVoltageV,
      maxLogicVoltageV,
      hasMcuPowerSource,
      hasMcuDigitalSource,
      isFloating: !hasGround && !hasPower && !hasMcuDigitalSource,
    };

    nets.push(net);
    netById[netId] = net;
  }

  return { nets, netById, pinToNetId };
}
