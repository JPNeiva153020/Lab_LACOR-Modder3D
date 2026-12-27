import { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly';
import { injectWorkspace } from '../blocks/workspace.js';
import { DEFAULT_SONAR_PINS, generateLacorCpp, type WheelPins } from '../blocks/generateCpp.js';

const SONAR_PIN_OPTIONS = Array.from({ length: 12 }, (_, i) => [`D${i + 2}`, String(i + 2)]);

const PINS = Array.from({ length: 12 }, (_, i) => [`D${i + 2}`, String(i + 2)]);
const PWM_PINS = ['3', '5', '6', '9', '10', '11'].map((pin) => [`D${pin}`, pin]);
const ANALOG_PINS = Array.from({ length: 6 }, (_, i) => [`A${i}`, `A${i}`]);
const value = (name: string, check = 'Number') => ({ type: 'input_value', name, check });
const SENSOR = { colour: '#0891b2' };
const DECIDE = { colour: '#9333ea', inputsInline: true };
const COUNT = { colour: '#ca8a04', inputsInline: true };
const ACT = { previousStatement: null, nextStatement: null };

/** Blocos que leem qualquer sensor, fazem conta e decidem. */
const GENERAL_BLOCKS = [
  { type: 'lacor_if', message0: 'Se %1 %2 %3 senão %4 %5', args0: [value('COND', 'Boolean'), { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'ELSE' }], ...ACT, colour: '#9333ea', tooltip: 'Faz a parte de cima quando a pergunta é verdadeira e a de baixo quando não é' },
  { type: 'lacor_compare', message0: '%1 %2 %3', args0: [value('A'), { type: 'field_dropdown', name: 'OP', options: [['>', '>'], ['<', '<'], ['=', '=='], ['≠', '!='], ['≥', '>='], ['≤', '<=']] }, value('B')], output: 'Boolean', ...DECIDE, tooltip: 'Compara dois valores' },
  { type: 'lacor_logic', message0: '%1 %2 %3', args0: [value('A', 'Boolean'), { type: 'field_dropdown', name: 'OP', options: [['e', '&&'], ['ou', '||']] }, value('B', 'Boolean')], output: 'Boolean', ...DECIDE, tooltip: 'Junta duas perguntas' },
  { type: 'lacor_not', message0: 'não %1', args0: [value('A', 'Boolean')], output: 'Boolean', ...DECIDE, tooltip: 'Inverte a resposta' },
  { type: 'lacor_analog_read', message0: 'Ler sensor analógico %1', args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }], output: 'Number', ...SENSOR, tooltip: 'Devolve de 0 (0 V) a 1023 (5 V)' },
  { type: 'lacor_digital_read', message0: 'Ler pino digital %1 %2', args0: [{ type: 'field_dropdown', name: 'PIN', options: PINS }, { type: 'field_dropdown', name: 'MODE', options: [['normal', 'INPUT'], ['com resistor interno', 'INPUT_PULLUP']] }], output: 'Number', ...SENSOR, tooltip: 'Devolve 1 com 5 V no pino e 0 sem tensão' },
  { type: 'lacor_distance', message0: 'Distância em cm (TRIG %1 ECHO %2)', args0: [{ type: 'field_dropdown', name: 'TRIG', options: SONAR_PIN_OPTIONS }, { type: 'field_dropdown', name: 'ECHO', options: SONAR_PIN_OPTIONS }], output: 'Number', ...SENSOR, tooltip: 'Lê o HC-SR04' },
  { type: 'lacor_number', message0: '%1', args0: [{ type: 'field_number', name: 'NUM', value: 500, precision: 1 }], output: 'Number', ...COUNT, tooltip: 'Um número' },
  { type: 'lacor_math', message0: '%1 %2 %3', args0: [value('A'), { type: 'field_dropdown', name: 'OP', options: [['+', '+'], ['−', '-'], ['×', '*'], ['÷', '/']] }, value('B')], output: 'Number', ...COUNT, tooltip: 'Faz uma conta com números inteiros' },
  { type: 'lacor_map', message0: 'Converter %1 de %2 a %3 para %4 a %5', args0: [value('VALUE'), value('FROM_LOW'), value('FROM_HIGH'), value('TO_LOW'), value('TO_HIGH')], output: 'Number', ...COUNT, tooltip: 'Muda a escala: por exemplo, de 0 a 1023 para 0 a 180 graus' },
  { type: 'lacor_millis', message0: 'Tempo ligado (ms)', output: 'Number', ...COUNT, tooltip: 'Milissegundos desde que a placa ligou' },
  { type: 'lacor_var_set', message0: 'Guardar em %1 o valor %2', args0: [{ type: 'field_input', name: 'NAME', text: 'valor' }, value('VALUE')], ...ACT, ...COUNT, tooltip: 'Guarda um número para usar depois' },
  { type: 'lacor_var_get', message0: 'Valor de %1', args0: [{ type: 'field_input', name: 'NAME', text: 'valor' }], output: 'Number', ...COUNT, tooltip: 'Usa o número guardado' },
  { type: 'lacor_pwm_write', message0: 'Força no pino %1 = %2', args0: [{ type: 'field_dropdown', name: 'PIN', options: PWM_PINS }, value('VALUE')], ...ACT, inputsInline: true, colour: '#16a34a', tooltip: 'De 0 (desligado) a 255 (força total)' },
  { type: 'lacor_servo_value', message0: 'Servo D9 no ângulo %1', args0: [value('VALUE')], ...ACT, inputsInline: true, colour: '#7c3aed', tooltip: 'De 0 a 180 graus' },
  { type: 'lacor_print_value', message0: 'Mostrar na Serial %1', args0: [value('VALUE')], ...ACT, inputsInline: true, colour: '#0891b2', tooltip: 'Escreve o número no monitor serial' },
];

interface BlocklyEditorProps {
  /** Pinos ligados na bancada: os blocos novos já saem com eles. */
  sonarPins?: { trig: string; echo: string };
  wheelPins?: WheelPins;
  /** Blocos salvos no projeto, em JSON. */
  savedBlocks?: string;
  currentCode: string;
  onCodeGenerated: (code: string, blocks: string) => void;
}

let blocksRegistered = false;

function registerLacorBlocks(): void {
  if (blocksRegistered) return;
  blocksRegistered = true;

  Blockly.defineBlocksWithJsonArray(GENERAL_BLOCKS);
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
    {
      type: 'lacor_if_distance',
      message0: 'Se HC-SR04 (TRIG %1 ECHO %2) %3 %4 cm %5 %6 senão %7 %8',
      args0: [
        { type: 'field_dropdown', name: 'TRIG', options: SONAR_PIN_OPTIONS },
        { type: 'field_dropdown', name: 'ECHO', options: SONAR_PIN_OPTIONS },
        {
          type: 'field_dropdown',
          name: 'OP',
          options: [
            ['menor que (<)', '<'],
            ['maior que (>)', '>'],
          ],
        },
        {
          type: 'field_number',
          name: 'CM',
          value: 30,
          min: 2,
          max: 250,
          precision: 1,
        },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'ELSE' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#9333ea',
      tooltip: 'Decide pela distância. TRIG e ECHO precisam ser os pinos ligados na bancada.',
    },
    {
      type: 'lacor_if_line',
      message0: 'Se sensor de linha %1 vê %2 %3 %4 senão %5 %6',
      args0: [
        {
          type: 'field_dropdown',
          name: 'SENSOR',
          options: [
            ['S2 esquerda (A1)', 'A1'],
            ['S4 direita (A3)', 'A3'],
            ['S3 centro (A2)', 'A2'],
            ['S1 ponta esquerda (A0)', 'A0'],
            ['S5 ponta direita (A4)', 'A4'],
          ],
        },
        {
          type: 'field_dropdown',
          name: 'COLOR',
          options: [
            ['preto', '>'],
            ['branco', '<'],
          ],
        },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'ELSE' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#9333ea',
      tooltip: 'Decide pela barra de 5 sensores. Na Arena 3D, lê a pista de verdade.',
    },
    {
      type: 'lacor_wheels',
      message0: 'Rodas: esquerda %1 %% direita %2 %%',
      args0: [
        { type: 'field_number', name: 'LEFT', value: 45, min: -100, max: 100, precision: 5 },
        { type: 'field_number', name: 'RIGHT', value: 45, min: -100, max: 100, precision: 5 },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#16a34a',
      tooltip: 'Força de cada roda pela ponte H. Usa os pinos ligados na bancada; sem ponte H, D5, D6, D9 e D10. Negativo anda para trás.',
    },
    {
      type: 'lacor_repeat',
      message0: 'Repetir %1 vezes %2 %3',
      args0: [
        {
          type: 'field_number',
          name: 'TIMES',
          value: 3,
          min: 1,
          max: 20,
          precision: 1,
        },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#ea580c',
      tooltip: 'Repete os blocos internos um número fixo de vezes (loop for)',
    },
  ]);
}

const num = (n: number) => ({ shadow: { type: 'lacor_number', fields: { NUM: n } } });
const block = (type: string, extra: object = {}) => ({ kind: 'block', type, ...extra });
const group = (name: string, colour: string, contents: object[]) => ({ kind: 'category', name, colour, contents });

const toolbox = (sonar: { trig: string; echo: string }) => ({
  kind: 'categoryToolbox',
  contents: [
    group('Decidir', '#9333ea', [
    block('lacor_if', { inputs: { COND: { block: { type: 'lacor_compare', inputs: { A: { block: { type: 'lacor_analog_read' } }, B: num(500) } } } } }),
    block('lacor_compare', { inputs: { A: num(0), B: num(500) } }),
    block('lacor_logic'),
    block('lacor_not'),
    block('lacor_repeat'),
    ]),
    group('Sensores', '#0891b2', [
    block('lacor_analog_read'),
    block('lacor_digital_read'),
    block('lacor_distance', { fields: { TRIG: sonar.trig, ECHO: sonar.echo } }),
    ]),
    group('Ações', '#2563eb', [
    block('lacor_digital_write'),
    block('lacor_pwm_write', { inputs: { VALUE: num(255) } }),
    block('lacor_tone'),
    block('lacor_servo_write'),
    block('lacor_servo_value', { inputs: { VALUE: num(90) } }),
    block('lacor_delay'),
    block('lacor_serial_println'),
    block('lacor_print_value', { inputs: { VALUE: num(0) } }),
    ]),
    group('Números', '#ca8a04', [
    block('lacor_var_set', { inputs: { VALUE: num(0) } }),
    block('lacor_var_get'),
    block('lacor_number'),
    block('lacor_math', { inputs: { A: num(0), B: num(1) } }),
    block('lacor_map', { inputs: { VALUE: num(0), FROM_LOW: num(0), FROM_HIGH: num(1023), TO_LOW: num(0), TO_HIGH: num(180) } }),
    block('lacor_millis'),
    ]),
    group('Robô', '#16a34a', [
    block('lacor_if_line'),
    block('lacor_wheels'),
    block('lacor_if_distance', { fields: { TRIG: sonar.trig, ECHO: sonar.echo } }),
    ]),
  ],
});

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

/** Projetos antigos têm o bloco de distância sem os pinos: entram os que estão ligados. */
const withSonarPins = (sonar: { trig: string; echo: string }) => (_key: string, value: unknown) => {
  const block = value as { type?: string; fields?: Record<string, unknown> } | null;
  if (block?.type !== 'lacor_if_distance') return value;
  return { ...block, fields: { TRIG: sonar.trig, ECHO: sonar.echo, ...block.fields } };
};

function loadBlocks(
  workspace: Blockly.WorkspaceSvg,
  saved: string | undefined,
  sonar: { trig: string; echo: string },
): void {
  if (saved) {
    try {
      Blockly.serialization.workspaces.load(JSON.parse(saved, withSonarPins(sonar)) as object, workspace);
      return;
    } catch {
      // Blocos de outra versão ou arquivo alterado: começa do exemplo.
      workspace.clear();
    }
  }
  Blockly.serialization.workspaces.load(STARTER_STATE, workspace);
}

export function BlocklyEditor({
  savedBlocks,
  currentCode,
  onCodeGenerated,
  sonarPins = DEFAULT_SONAR_PINS,
  wheelPins,
}: BlocklyEditorProps) {
  const pinsRef = useRef({ sonarPins, wheelPins });
  /** Código escrito à mão só dá lugar ao dos blocos quando a pessoa pede. */
  const [handWritten, setHandWritten] = useState(false);
  const handWrittenRef = useRef(false);
  const emitRef = useRef<() => void>(() => {});
  const initialBlocks = useRef(savedBlocks);
  /** Último código que saiu dos blocos; se o atual é outro, ele foi escrito à mão. */
  const generatedRef = useRef('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCodeRef = useRef(onCodeGenerated);
  onCodeRef.current = onCodeGenerated;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    registerLacorBlocks();

    const { workspace, dispose } = injectWorkspace(el, toolbox(pinsRef.current.sonarPins));

    loadBlocks(workspace, initialBlocks.current, pinsRef.current.sonarPins);
    const generate = () =>
      generateLacorCpp(
        workspace.getTopBlocks(true).find((b) => b.type === 'lacor_setup_loop') ?? null,
        pinsRef.current.wheelPins,
      );
    requestAnimationFrame(() => {
      Blockly.svgResize(workspace);
      workspace.zoomToFit();
    });

    const emitCode = () => {
      if (handWrittenRef.current) return;
      const blocks = JSON.stringify(Blockly.serialization.workspaces.save(workspace));
      generatedRef.current = generate();
      onCodeRef.current(generatedRef.current, blocks);
    };
    emitRef.current = emitCode;
    generatedRef.current = generate();
    const changeListener = (ev: Blockly.Events.Abstract) => {
      // O próprio carregamento também gera eventos; só mudança da pessoa conta.
      if (ev.isUiEvent || ev.type === Blockly.Events.FINISHED_LOADING) return;
      emitCode();
    };
    workspace.addChangeListener(changeListener);

    return () => {
      workspace.removeChangeListener(changeListener);
      dispose();
    };
  }, []);

  useEffect(() => {
    handWrittenRef.current = currentCode !== generatedRef.current;
    setHandWritten(handWrittenRef.current);
  }, [currentCode]);

  return (
    <div className="w-full h-full flex flex-col min-h-0">
      {handWritten && (
        <div className="shrink-0 px-3 py-1.5 bg-raised flex items-center gap-3 text-[12px] text-ink">
          <span className="flex-1">Seu código C++ continua valendo. Os blocos abaixo ainda não estão em uso.</span>
          <button
            type="button"
            data-testid="blocks-take-over"
            onClick={() => {
              handWrittenRef.current = false;
              setHandWritten(false);
              emitRef.current();
            }}
            className="h-7 px-2.5 rounded bg-accent-solid text-white hover:bg-accent-solid/85"
          >
            Trocar pelos blocos
          </button>
        </div>
      )}
      <div
        ref={containerRef}
        data-testid="blockly-workspace"
        className="isolate w-full flex-1 min-h-0 overflow-hidden"
      />
    </div>
  );
}
