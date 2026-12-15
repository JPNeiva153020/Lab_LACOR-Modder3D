import { useEffect, useRef } from 'react';
import * as Blockly from 'blockly';

interface BlocklyEditorProps {
  onCodeGenerated: (cppCode: string) => void;
}

let blocksRegistered = false;

function registerLacorBlocks(): void {
  if (blocksRegistered) return;
  blocksRegistered = true;

  Blockly.defineBlocksWithJsonArray([
    {
      type: 'lacor_setup_loop',
      message0: 'Ao iniciar (setup) %1 %2 Sempre (loop) %3 %4',
      args0: [
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'SETUP' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'LOOP' },
      ],
      colour: '#0284c7',
      tooltip: 'Estrutura principal do firmware Arduino (setup e loop)',
    },
    {
      type: 'lacor_digital_write',
      message0: 'Pino digital %1 nível %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: [
            ['D13 (LED)', '13'],
            ['D12', '12'],
            ['D11', '11'],
            ['D10', '10'],
            ['D9', '9'],
            ['D8 (Buzzer)', '8'],
            ['D7', '7'],
            ['D6 (L298N IN2)', '6'],
            ['D5 (L298N IN1)', '5'],
            ['D4', '4'],
            ['D3', '3'],
            ['D2', '2'],
          ],
        },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['HIGH (5V)', 'HIGH'],
            ['LOW (0V)', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#16a34a',
      tooltip: 'Define um pino digital como HIGH (5V) ou LOW (0V)',
    },
    {
      type: 'lacor_delay',
      message0: 'Esperar %1 ms',
      args0: [
        {
          type: 'field_number',
          name: 'MS',
          value: 450,
          min: 10,
          max: 5000,
          precision: 10,
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#d97706',
      tooltip: 'Pausa a execução pelo tempo informado em milissegundos',
    },
    {
      type: 'lacor_servo_write',
      message0: 'Mover Servo D9 para %1 °',
      args0: [
        {
          type: 'field_number',
          name: 'ANGLE',
          value: 90,
          min: 0,
          max: 180,
          precision: 1,
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#7c3aed',
      tooltip: 'Move o servo MG995 conectado em D9 para o ângulo desejado (0°–180°)',
    },
    {
      type: 'lacor_serial_println',
      message0: 'Serial.println %1',
      args0: [
        {
          type: 'field_input',
          name: 'TEXT',
          text: '[LACOR] Ola Bancada!',
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Envia uma mensagem de texto pela porta Serial (USART0 9600 bps)',
    },
    {
      type: 'lacor_tone',
      message0: 'Buzzer pino %1 ação %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: [
            ['D8', '8'],
            ['D7', '7'],
            ['D6', '6'],
          ],
        },
        {
          type: 'field_dropdown',
          name: 'MODE',
          options: [
            ['Tocar 2400 Hz', 'ON'],
            ['Silenciar', 'OFF'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#dc2626',
      tooltip: 'Liga ou silencia o Buzzer Piezo ativo no pino selecionado',
    },
  ]);
}

function sanitizeSerialText(raw: string): string {
  return raw.replace(/["\\\r\n]/g, ' ').slice(0, 60);
}

function generateLacorCpp(workspace: Blockly.WorkspaceSvg): string {
  const outputPins = new Set<string>();
  let usesSerial = false;
  let usesServo = false;

  const emitChain = (firstBlock: Blockly.Block | null): string[] => {
    const lines: string[] = [];
    let cur = firstBlock;
    while (cur) {
      switch (cur.type) {
        case 'lacor_digital_write': {
          const pin = cur.getFieldValue('PIN') || '13';
          const state = cur.getFieldValue('STATE') || 'HIGH';
          outputPins.add(pin);
          lines.push(`  digitalWrite(${pin}, ${state});`);
          break;
        }
        case 'lacor_delay': {
          const ms = Math.max(10, Math.min(5000, Number(cur.getFieldValue('MS') ?? 450)));
          lines.push(`  delay(${Math.round(ms)});`);
          break;
        }
        case 'lacor_servo_write': {
          const angle = Math.max(0, Math.min(180, Number(cur.getFieldValue('ANGLE') ?? 90)));
          usesServo = true;
          lines.push(`  lacorServo.write(${Math.round(angle)});`);
          break;
        }
        case 'lacor_serial_println': {
          const text = sanitizeSerialText(String(cur.getFieldValue('TEXT') ?? ''));
          usesSerial = true;
          lines.push(`  Serial.println("${text}");`);
          break;
        }
        case 'lacor_tone': {
          const pin = cur.getFieldValue('PIN') || '8';
          const mode = cur.getFieldValue('MODE') || 'ON';
          outputPins.add(pin);
          if (mode === 'ON') {
            lines.push(`  tone(${pin}, 2400);`);
          } else {
            lines.push(`  noTone(${pin});`);
          }
          break;
        }
      }
      cur = cur.getNextBlock();
    }
    return lines;
  };

  const topBlocks = workspace.getTopBlocks(true);
  const root = topBlocks.find((b) => b.type === 'lacor_setup_loop');
  const setupLines = root ? emitChain(root.getInputTargetBlock('SETUP')) : [];
  const loopLines = root ? emitChain(root.getInputTargetBlock('LOOP')) : [];

  const header: string[] = ['// Gerado via Blocos LACOR (Google Blockly Apache-2.0)'];
  if (usesServo) {
    header.push('#include <Servo.h>', 'Servo lacorServo;', '');
  }

  const autoSetup: string[] = [];
  if (usesSerial) {
    autoSetup.push('  Serial.begin(9600);');
  }
  for (const pin of [...outputPins].sort((a, b) => Number(a) - Number(b))) {
    autoSetup.push(`  pinMode(${pin}, OUTPUT);`);
  }
  if (usesServo) {
    autoSetup.push('  lacorServo.attach(9);');
  }

  return [
    ...header,
    'void setup() {',
    ...autoSetup,
    ...setupLines,
    '}',
    '',
    'void loop() {',
    ...(loopLines.length > 0 ? loopLines : ['  delay(250);']),
    '}',
    '',
  ].join('\n');
}

const LACOR_TOOLBOX = {
  kind: 'flyoutToolbox',
  contents: [
    { kind: 'block', type: 'lacor_digital_write' },
    { kind: 'block', type: 'lacor_delay' },
    { kind: 'block', type: 'lacor_servo_write' },
    { kind: 'block', type: 'lacor_serial_println' },
    { kind: 'block', type: 'lacor_tone' },
  ],
};

const STARTER_STATE = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'lacor_setup_loop',
        x: 18,
        y: 14,
        inputs: {
          SETUP: {
            block: {
              type: 'lacor_serial_println',
              fields: { TEXT: '[BLOCKLY] ATmega328P LACOR Pronto!' },
            },
          },
          LOOP: {
            block: {
              type: 'lacor_digital_write',
              fields: { PIN: '13', STATE: 'HIGH' },
              next: {
                block: {
                  type: 'lacor_servo_write',
                  fields: { ANGLE: 45 },
                  next: {
                    block: {
                      type: 'lacor_serial_println',
                      fields: { TEXT: '[BLOCKLY] D13=HIGH | Servo=45 deg' },
                      next: {
                        block: {
                          type: 'lacor_delay',
                          fields: { MS: 450 },
                          next: {
                            block: {
                              type: 'lacor_digital_write',
                              fields: { PIN: '13', STATE: 'LOW' },
                              next: {
                                block: {
                                  type: 'lacor_servo_write',
                                  fields: { ANGLE: 135 },
                                  next: {
                                    block: {
                                      type: 'lacor_delay',
                                      fields: { MS: 450 },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ],
  },
};

export function BlocklyEditor({ onCodeGenerated }: BlocklyEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCodeRef = useRef(onCodeGenerated);
  onCodeRef.current = onCodeGenerated;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    registerLacorBlocks();

    const darkTheme = Blockly.Theme.defineTheme('lacorDark', {
      name: 'lacorDark',
      base: Blockly.Themes.Classic,
      componentStyles: {
        workspaceBackgroundColour: '#111317',
        toolboxBackgroundColour: '#16191f',
        toolboxForegroundColour: '#e6edf3',
        flyoutBackgroundColour: '#16191f',
        flyoutForegroundColour: '#e6edf3',
        flyoutOpacity: 0.96,
        scrollbarColour: '#323b4a',
        insertionMarkerColour: '#38bdf8',
      },
    });

    const workspace = Blockly.inject(el, {
      toolbox: LACOR_TOOLBOX,
      theme: darkTheme,
      grid: { spacing: 20, length: 3, colour: '#262c36', snap: true },
      zoom: { controls: true, wheel: true, startScale: 0.84, maxScale: 1.4, minScale: 0.5 },
      trashcan: true,
      sounds: false,
    });

    Blockly.serialization.workspaces.load(STARTER_STATE, workspace);
    requestAnimationFrame(() => {
      Blockly.svgResize(workspace);
      workspace.zoomToFit();
    });

    const emitCode = () => {
      const code = generateLacorCpp(workspace);
      onCodeRef.current(code);
    };

    emitCode();
    const changeListener = (ev: Blockly.Events.Abstract) => {
      if (ev.isUiEvent) return;
      emitCode();
    };
    workspace.addChangeListener(changeListener);

    const ro = new ResizeObserver(() => {
      Blockly.svgResize(workspace);
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      workspace.removeChangeListener(changeListener);
      workspace.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="blockly-workspace"
      className="w-full h-full min-h-0 overflow-hidden"
    />
  );
}
