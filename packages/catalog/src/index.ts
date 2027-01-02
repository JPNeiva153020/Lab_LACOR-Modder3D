import type { CircuitPartInstance, ComponentManifest } from '@lacor/schema';
import { CATALOG_BY_ID } from './components.js';

export { CATALOG_COMPONENTS, CATALOG_BY_ID } from './components.js';
export { CUSTOM_PART_PREFIX, isCustomPart, setCustomParts } from './customParts.js';
export {
  LEADED_PARTS,
  MOTOR_DRIVERS,
  PART_BEHAVIOR,
  isSimulatedBoard,
  ldrOhms,
  type PartBehavior,
  type PartControl,
  type MotorChannelSpec,
} from './partBehavior.js';
export { ALL_MORE_PARTS as MORE_PARTS, FAMILY_GUIDE, FAMILY_PARTS, MECH_SHAPES, type MechShape } from './families.js';
export { CODE_DEVICES, DEVICE_DEFAULTS, DEVICE_INPUTS, DEVICE_OUTPUTS } from './deviceBehavior.js';
export { PART_GATES, PART_SWITCHES, TIMED_CHIPS, type GateOp, type PartSwitch } from './familyBehavior.js';
export { LACOR_PRESETS } from './presets.js';
export {
  getResistorColorBands,
  formatResistance,
  type ResistorBandColor,
} from './resistorColors.js';

export function calculateTotalMassGrams(
  parts: CircuitPartInstance[],
  catalog: Record<string, ComponentManifest> = CATALOG_BY_ID,
): number {
  const total = parts.reduce((sum, part) => {
    const manifest = catalog[part.componentId];
    return sum + (manifest ? manifest.physical.massGrams : 0);
  }, 0);
  return Number(total.toFixed(1));
}
