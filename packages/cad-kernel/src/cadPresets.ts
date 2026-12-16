import type { CadPreset } from './types.js';

export const LACOR_CAD_PRESETS: CadPreset[] = [
  {
    id: 'cad-servo-bracket',
    name: 'Suporte Servo MG995 (Braço LACOR)',
    description:
      'Suporte estrutural em PLA com recorte real do corpo MG995 (41,2×20,2 mm + folga 0,3 mm) e 4 furos M4 das abas de fixação.',
    visualDoc: {
      id: 'cad-servo-bracket',
      name: 'Suporte Servo MG995 (Braço LACOR)',
      description: 'Suporte paramétrico com encaixe real do MG995 e reforço estrutural em L.',
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 35,
      previewComponentId: 'actuator.servo.mg995',
      previewOffsetMm: [0, -21.5, 2],
      slice: {
        enabled: false,
        axis: 'x',
        offsetMm: 0,
        explodeMm: 10,
      },
      features: [
        {
          id: 'feat_plate',
          name: 'Mesa Superior de Fixação',
          kind: 'box',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 64, height: 6, depth: 32 },
        },
        {
          id: 'feat_backwall',
          name: 'Aba Vertical de Ancoragem',
          kind: 'box',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, -13],
          rotationDeg: [0, 0, 0],
          params: { width: 64, height: 22, depth: 6 },
        },
        {
          id: 'feat_rib_l',
          name: 'Nervura Lateral Esq.',
          kind: 'ramp',
          enabled: true,
          op: 'add',
          positionMm: [-29, 6, -2],
          rotationDeg: [0, 0, 0],
          params: { width: 4, height: 14, depth: 16 },
        },
        {
          id: 'feat_rib_r',
          name: 'Nervura Lateral Dir.',
          kind: 'ramp',
          enabled: true,
          op: 'add',
          positionMm: [29, 6, -2],
          rotationDeg: [0, 0, 0],
          params: { width: 4, height: 14, depth: 16 },
        },
        {
          id: 'feat_mg995_cutout',
          name: 'Encaixe + 4 Furos MG995',
          kind: 'mount_cutout',
          enabled: true,
          op: 'subtract',
          positionMm: [0, 3, 2],
          rotationDeg: [0, 0, 0],
          params: {
            componentId: 'actuator.servo.mg995',
            cutHeightMm: 18,
            toleranceMm: 0.3,
            includeHoles: true,
            holesOnly: false,
          },
        },
        {
          id: 'feat_anchor_l',
          name: 'Furo M4 Ancoragem Esq.',
          kind: 'cylinder',
          enabled: true,
          op: 'subtract',
          positionMm: [-20, 14, -13],
          rotationDeg: [90, 0, 0],
          params: { radius: 2.2, height: 14, segments: 24 },
        },
        {
          id: 'feat_anchor_r',
          name: 'Furo M4 Ancoragem Dir.',
          kind: 'cylinder',
          enabled: true,
          op: 'subtract',
          positionMm: [20, 14, -13],
          rotationDeg: [90, 0, 0],
          params: { radius: 2.2, height: 14, segments: 24 },
        },
      ],
    },
    codeSource: `// Suporte Servo MG995 — LACOR Code-CAD Paramétrico
const largura = param("largura", 64, { min: 56, max: 84, step: 2, label: "Largura", unit: "mm" });
const espessura = param("espessura", 6, { min: 3, max: 12, step: 1, label: "Espessura Base", unit: "mm" });
const alturaAba = param("alturaAba", 22, { min: 14, max: 36, step: 2, label: "Altura Aba", unit: "mm" });
const folga = param("folga", 0.3, { min: 0.1, max: 0.8, step: 0.1, label: "Folga Impressão", unit: "mm" });

const mesa = cad.box(largura, espessura, 32);
const aba = cad.box(largura, alturaAba, 6).move(0, 0, -13);
const nervL = cad.ramp(4, alturaAba - espessura - 2, 16).move(-(largura / 2 - 3), espessura, -2);
const nervR = cad.ramp(4, alturaAba - espessura - 2, 16).move(largura / 2 - 3, espessura, -2);

// Recorte automático + 4 furos M4 puxados do manifesto do MG995
const encaixeMg995 = cad
  .mountCutout("actuator.servo.mg995", { cutHeightMm: espessura + 12, toleranceMm: folga, includeHoles: true })
  .move(0, espessura / 2, 2);

const furoL = cad.cylinder(2.2, 14, 24, true).rotate(90, 0, 0).move(-20, alturaAba * 0.65, -13);
const furoR = cad.cylinder(2.2, 14, 24, true).rotate(90, 0, 0).move(20, alturaAba * 0.65, -13);

return mesa.add(aba).add(nervL).add(nervR).cut(encaixeMg995).cut(furoL).cut(furoR);
`,
  },
  {
    id: 'cad-uno-tray',
    name: 'Base Protetora Arduino Uno R3',
    description:
      'Bandeja em PETG com paredes protetoras, recorte lateral USB-B/DC e os 4 furos M3 assimétricos exatos do Arduino Uno R3.',
    visualDoc: {
      id: 'cad-uno-tray',
      name: 'Base Protetora Arduino Uno R3',
      description: 'Base protetora com furação assimétrica real do Arduino Uno R3.',
      materialId: 'petg',
      wallMm: 1.6,
      infillPct: 30,
      previewComponentId: 'board.arduino.uno',
      previewOffsetMm: [0, 3.2, 0],
      slice: {
        enabled: false,
        axis: 'x',
        offsetMm: 0,
        explodeMm: 10,
      },
      features: [
        {
          id: 'uno_outer',
          name: 'Corpo Externo da Bandeja',
          kind: 'box',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 76, height: 10, depth: 61 },
        },
        {
          id: 'uno_cavity',
          name: 'Cavidade Interna PCB',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [0, 3, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 70, height: 10, depth: 55 },
        },
        {
          id: 'uno_usb_slot',
          name: 'Abertura USB-B + Jack DC',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [-36, 3.5, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 10, height: 10, depth: 44 },
        },
        {
          id: 'uno_m3_holes',
          name: '4 Furos M3 Assimétricos Uno',
          kind: 'mount_cutout',
          enabled: true,
          op: 'subtract',
          positionMm: [0, 2, 0],
          rotationDeg: [0, 0, 0],
          params: {
            componentId: 'board.arduino.uno',
            cutHeightMm: 12,
            toleranceMm: 0.25,
            includeHoles: true,
            holesOnly: true,
          },
        },
      ],
    },
    codeSource: `// Base Protetora Arduino Uno R3 — Furação Assimétrica Real
const parede = param("parede", 3.5, { min: 2, max: 6, step: 0.5, label: "Parede Lateral", unit: "mm" });
const baseH = param("baseH", 3.0, { min: 2, max: 6, step: 0.5, label: "Espessura Fundo", unit: "mm" });
const bordaH = param("bordaH", 10, { min: 6, max: 18, step: 1, label: "Altura Borda", unit: "mm" });

const externa = cad.box(69.2 + parede * 2, bordaH, 54.0 + parede * 2);
const cavidade = cad.box(69.8, bordaH, 54.6).move(0, baseH, 0);
const recorteUsb = cad.box(parede + 6, bordaH, 44).move(-(34.6 + parede / 2), baseH, 0);

// 4 furos M3 assimétricos lidos diretamente do catálogo do Arduino Uno R3
const furosM3 = cad
  .mountCutout("board.arduino.uno", { cutHeightMm: baseH + 8, toleranceMm: 0.25, holesOnly: true })
  .move(0, baseH / 2, 0);

return externa.cut(cavidade).cut(recorteUsb).cut(furosM3);
`,
  },
  {
    id: 'cad-sumo-chassis',
    name: 'Chassi Mini-Sumô 500g (Rampa + Lastro)',
    description:
      'Chassi de competição Mini-Sumô (100×100 mm) com lâmina frontal inclinada, cavidade de eletrônica e arcos de roda para análise de massa e CoM.',
    visualDoc: {
      id: 'cad-sumo-chassis',
      name: 'Chassi Mini-Sumô 500g (Rampa + Lastro)',
      description: 'Chassi Mini-Sumô 100×100 mm com lâmina frontal e cavidade de bateria.',
      materialId: 'steel',
      wallMm: 2.0,
      infillPct: 100,
      slice: {
        enabled: false,
        axis: 'x',
        offsetMm: 0,
        explodeMm: 12,
      },
      features: [
        {
          id: 'sumo_core',
          name: 'Bloco Principal do Chassi',
          kind: 'box',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, -14],
          rotationDeg: [0, 0, 0],
          params: { width: 96, height: 24, depth: 66 },
        },
        {
          id: 'sumo_blade',
          name: 'Lâmina Frontal Inclinada',
          kind: 'ramp',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, 34],
          rotationDeg: [0, 0, 0],
          params: { width: 96, height: 24, depth: 30 },
        },
        {
          id: 'sumo_bay',
          name: 'Cavidade Bateria & Eletrônica',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [0, 5, -14],
          rotationDeg: [0, 0, 0],
          params: { width: 62, height: 22, depth: 54 },
        },
        {
          id: 'sumo_wheel_l',
          name: 'Arco de Roda Esquerdo',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [-43, 0, -16],
          rotationDeg: [0, 0, 0],
          params: { width: 14, height: 18, depth: 38 },
        },
        {
          id: 'sumo_wheel_r',
          name: 'Arco de Roda Direito',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [43, 0, -16],
          rotationDeg: [0, 0, 0],
          params: { width: 14, height: 18, depth: 38 },
        },
      ],
    },
    codeSource: `// Chassi Mini-Sumô 500g (Regra 100×100 mm) — Análise de Massa e CoM
const largura = param("largura", 96, { min: 76, max: 100, step: 2, label: "Largura", unit: "mm" });
const altura = param("altura", 24, { min: 16, max: 36, step: 2, label: "Altura", unit: "mm" });
const rampaD = param("rampaD", 30, { min: 16, max: 42, step: 2, label: "Comp. Rampa", unit: "mm" });
const piso = param("piso", 5, { min: 2, max: 10, step: 1, label: "Espessura Piso", unit: "mm" });

const corpoD = 96 - rampaD;
const corpo = cad.box(largura, altura, corpoD).move(0, 0, -rampaD / 2);
const lamina = cad.ramp(largura, altura, rampaD).move(0, 0, corpoD / 2);

const cavidade = cad.box(largura - 34, altura, corpoD - 12).move(0, piso, -rampaD / 2);
const rodaL = cad.box(14, altura - 6, 38).move(-(largura / 2 - 5), 0, -rampaD / 2 - 2);
const rodaR = cad.box(14, altura - 6, 38).move(largura / 2 - 5, 0, -rampaD / 2 - 2);

return corpo.add(lamina).cut(cavidade).cut(rodaL).cut(rodaR);
`,
  },
  {
    id: 'cad-mnr-coldchain',
    name: 'Case Cadeia de Frio MNR (Heltec V3 + SHT31)',
    description:
      'Gabinete técnico para monitoramento térmico MNR: abriga a Heltec WiFi LoRa 32 V3 e o sensor Sensirion SHT31 com janela USB-C e ventilação dedicada.',
    visualDoc: {
      id: 'cad-mnr-coldchain',
      name: 'Case Cadeia de Frio MNR (Heltec V3 + SHT31)',
      description: 'Gabinete PETG para Heltec V3 + SHT31 na Cadeia de Frio MNR.',
      materialId: 'petg',
      wallMm: 2.4,
      infillPct: 30,
      previewComponentId: 'board.heltec.lora32_v3',
      previewOffsetMm: [-12, 4, 0],
      slice: {
        enabled: false,
        axis: 'x',
        offsetMm: 0,
        explodeMm: 10,
      },
      features: [
        {
          id: 'mnr_shell',
          name: 'Corpo Externo do Case MNR',
          kind: 'box',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 92, height: 22, depth: 46 },
        },
        {
          id: 'mnr_cavity',
          name: 'Cavidade Heltec V3 + SHT31',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [0, 3.2, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 84, height: 20, depth: 38 },
        },
        {
          id: 'mnr_usbc',
          name: 'Recorte USB-C + Antena LoRa',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [-44, 6, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 10, height: 11, depth: 18 },
        },
        {
          id: 'mnr_vent',
          name: 'Janela Ventilação SHT31',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [44, 6, 0],
          rotationDeg: [0, 0, 0],
          params: { width: 10, height: 10, depth: 20 },
        },
      ],
    },
    codeSource: `// Case Cadeia de Frio MNR — Heltec LoRa 32 V3 + SHT31 (PETG)
const larg = param("larg", 92, { min: 76, max: 130, step: 2, label: "Largura", unit: "mm" });
const prof = param("prof", 46, { min: 34, max: 70, step: 2, label: "Profundidade", unit: "mm" });
const alt = param("alt", 22, { min: 16, max: 36, step: 2, label: "Altura", unit: "mm" });
const parede = param("parede", 4, { min: 2, max: 6, step: 0.5, label: "Parede", unit: "mm" });

const corpo = cad.box(larg, alt, prof);
const cavidade = cad.box(larg - parede * 2, alt, prof - parede * 2).move(0, 3.2, 0);
const usbc = cad.box(parede + 8, 11, 18).move(-(larg / 2 - parede / 2), 6, 0);
const ventSht31 = cad.box(parede + 8, 10, 20).move(larg / 2 - parede / 2, 6, 0);

return corpo.cut(cavidade).cut(usbc).cut(ventSht31);
`,
  },
];
