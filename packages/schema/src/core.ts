import { z } from 'zod';

export const Vec2Schema = z.tuple([z.number(), z.number()]);
export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const PinTypeSchema = z.enum([
  'power',
  'ground',
  'digital',
  'analog',
  'i2c_sda',
  'i2c_scl',
  'uart_tx',
  'uart_rx',
  'pwm',
  'passive',
  'special',
]);

export const PinSpecSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: PinTypeSchema,
  nominalVoltageV: z.number().optional(),
  logicVoltageV: z.number().optional(),
  logicMaxV: z.number().optional(),
  maxCurrentMa: z.number().optional(),
  reservedReason: z.string().optional(),
  posMm: Vec3Schema,
  breadboardGroup: z.string().optional(),
});

export const MountHoleSchema = z.object({
  id: z.string().min(1),
  posMm: Vec3Schema,
  diameterMm: z.number().positive(),
});

export const CadCutoutSchema = z.object({
  type: z.enum(['rect', 'circle']),
  widthMm: z.number().positive(),
  depthMm: z.number().positive(),
  toleranceMm: z.number().nonnegative().default(0.3),
});

export const MechanicalActuatorSchema = z.object({
  kind: z.enum(['rotary_servo', 'dc_motor']),
  minAngleDeg: z.number().optional(),
  maxAngleDeg: z.number().optional(),
  stallTorqueKgCmAt6V: z.number().positive(),
  speedSecPer60DegAt6V: z.number().positive().optional(),
  shaftOriginMm: Vec3Schema,
  shaftAxis: Vec3Schema,
});

export const PhysicalSpecSchema = z.object({
  dimensionsMm: z.object({
    width: z.number().positive(),
    depth: z.number().positive(),
    height: z.number().positive(),
  }),
  massGrams: z.number().nonnegative(),
  centerOfMassMm: Vec3Schema,
  mountHoles: z.array(MountHoleSchema).default([]),
  cadCutoutProfile: CadCutoutSchema.optional(),
});

export const ElectricalSpecSchema = z.object({
  vccMinV: z.number().optional(),
  vccMaxV: z.number().optional(),
  logicLevelV: z.number().optional(),
  stallCurrentMa: z.number().optional(),
  forwardVoltageV: z.number().optional(),
  maxCurrentMa: z.number().optional(),
});

export const ComponentCategorySchema = z.enum([
  'mcu',
  'base',
  'sensor',
  'actuator',
  'indicator',
  'passive',
]);

export const PlanTierSchema = z.enum(['free', 'pro']);

export const ComponentManifestSchema = z.object({
  id: z.string().min(1),
  version: z.string().default('1.0.0'),
  name: z.string().min(1),
  shortName: z.string().min(1),
  description: z.string().default(''),
  category: ComponentCategorySchema,
  tier: PlanTierSchema,
  physical: PhysicalSpecSchema,
  electrical: ElectricalSpecSchema,
  pins: z.array(PinSpecSchema).min(1),
  defaultAttrs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
  mechanicalActuator: MechanicalActuatorSchema.optional(),
});

export const RotationDegSchema = z.union([
  z.literal(0),
  z.literal(90),
  z.literal(180),
  z.literal(270),
]);

export const CircuitPartInstanceSchema = z.object({
  instanceId: z.string().min(1),
  componentId: z.string().min(1),
  label: z.string().min(1),
  positionMm: Vec2Schema,
  rotationDeg: RotationDegSchema.default(0),
  attrs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
});

export const PinRefSchema = z.object({
  partId: z.string().min(1),
  pinId: z.string().min(1),
});

export const WireSchema = z.object({
  id: z.string().min(1),
  from: PinRefSchema,
  to: PinRefSchema,
  color: z.string().min(1),
  waypoints: z.array(Vec2Schema).optional(),
});

export const ErcSeveritySchema = z.enum(['CRITICAL', 'WARNING', 'INFO']);

export const ErcIssueSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  severity: ErcSeveritySchema,
  title: z.string().min(1),
  message: z.string().min(1),
  suggestion: z.string().min(1),
  affectedPartIds: z.array(z.string()),
  affectedWireIds: z.array(z.string()),
  affectedPins: z.array(PinRefSchema),
});

export const ProjectDocumentSchema = z.object({
  schemaVersion: z.literal('1.0').default('1.0'),
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  circuit: z.object({
    parts: z.array(CircuitPartInstanceSchema),
    wires: z.array(WireSchema),
  }),
});

export const AssemblyJointKindSchema = z.enum([
  'fixed',
  'revolute_motor',
  'revolute_servo',
  'thruster_prop',
  'caster',
]);

export const AssemblyGaugeIdSchema = z.enum([
  'none',
  'mini_sumo_500g',
  'line_follower_pro',
  'drone_250mm',
]);

export const AssemblyPartSourceKindSchema = z.enum([
  'cad_preset',
  'cad_active',
  'catalog',
  'wheel',
  'propeller',
]);

export const AssemblyPartNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  sourceKind: AssemblyPartSourceKindSchema,
  refId: z.string().min(1),
  positionMm: Vec3Schema,
  rotationDeg: Vec3Schema.default([0, 0, 0]),
  massGrams: z.number().nonnegative(),
  dimensionsMm: Vec3Schema,
  colorHex: z.string().optional(),
  thrustGrams: z.number().nonnegative().optional(),
  spinDirection: z.enum(['CW', 'CCW']).optional(),
  locked: z.boolean().optional(),
});

export const AssemblyMateSchema = z.object({
  id: z.string().min(1),
  parentPartId: z.string().min(1),
  childPartId: z.string().min(1),
  jointKind: AssemblyJointKindSchema,
  anchorMm: Vec3Schema,
  axis: Vec3Schema.default([0, 1, 0]),
  channelLabel: z.string().optional(),
});

export const RobotAssemblyDocumentSchema = z.object({
  schemaVersion: z.literal('1.0').default('1.0'),
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  gaugeId: AssemblyGaugeIdSchema.default('none'),
  parts: z.array(AssemblyPartNodeSchema),
  mates: z.array(AssemblyMateSchema).default([]),
});

export type Vec2 = z.infer<typeof Vec2Schema>;
export type Vec3 = z.infer<typeof Vec3Schema>;
export type PinType = z.infer<typeof PinTypeSchema>;
export type PinSpec = z.infer<typeof PinSpecSchema>;
export type MountHole = z.infer<typeof MountHoleSchema>;
export type CadCutout = z.infer<typeof CadCutoutSchema>;
export type MechanicalActuator = z.infer<typeof MechanicalActuatorSchema>;
export type PhysicalSpec = z.infer<typeof PhysicalSpecSchema>;
export type ElectricalSpec = z.infer<typeof ElectricalSpecSchema>;
export type ComponentCategory = z.infer<typeof ComponentCategorySchema>;
export type PlanTier = z.infer<typeof PlanTierSchema>;
export type ComponentManifest = z.infer<typeof ComponentManifestSchema>;
export type RotationDeg = z.infer<typeof RotationDegSchema>;
export type CircuitPartInstance = z.infer<typeof CircuitPartInstanceSchema>;
export type PinRef = z.infer<typeof PinRefSchema>;
export type Wire = z.infer<typeof WireSchema>;
export type ErcSeverity = z.infer<typeof ErcSeveritySchema>;
export type ErcIssue = z.infer<typeof ErcIssueSchema>;
export type ProjectDocument = z.infer<typeof ProjectDocumentSchema>;
export type AssemblyJointKind = z.infer<typeof AssemblyJointKindSchema>;
export type AssemblyGaugeId = z.infer<typeof AssemblyGaugeIdSchema>;
export type AssemblyPartSourceKind = z.infer<typeof AssemblyPartSourceKindSchema>;
export type AssemblyPartNode = z.infer<typeof AssemblyPartNodeSchema>;
export type AssemblyMate = z.infer<typeof AssemblyMateSchema>;
export type RobotAssemblyDocument = z.infer<typeof RobotAssemblyDocumentSchema>;

