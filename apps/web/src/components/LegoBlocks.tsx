import { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly';
import type { LegoSection } from '@lacor/schema';
import { BLOCK_SENSORS, generateLegoPython } from '../blocks/generatePython.js';
import { isUntouched } from '../lego/config.js';
import { injectWorkspace } from '../blocks/workspace.js';

const SENSOR_OPTIONS = BLOCK_SENSORS.map((id) => [{ color_center: 'centro', color_left: 'esquerda', color_right: 'direita' }[id], id]);
const COLOR_OPTIONS = [
  ['preto', 'BLACK'],
  ['branco', 'WHITE'],
  ['verde', 'GREEN'],
  ['vermelho', 'RED'],
  ['azul', 'BLUE'],
  ['amarelo', 'YELLOW'],
];
const [FLOW, MOVE, SENSE, MATH, SHOW, VISION] = ['#c2570c', '#1d6fd1', '#0e8a6d', '#6d55c9', '#a33a86', '#0b7f98'];

const statement = (type: string, message0: string, args0: object[], colour: string, tooltip: string) => ({
  type, message0, args0, colour, tooltip, previousStatement: null, nextStatement: null,
});
const reporter = (type: string, message0: string, args0: object[], output: 'Number' | 'Boolean', colour: string, tooltip: string) => ({
  type, message0, args0, output, colour, tooltip,
});
const input = (name: string, check: 'Number' | 'Boolean') => ({ type: 'input_value', name, check });
const body = (name: string) => ({ type: 'input_statement', name });
const field = (name: string, value: number, extra: object = {}) => ({ type: 'field_number', name, value, ...extra });
const options = (name: string, list: string[][]) => ({ type: 'field_dropdown', name, options: list });
const line = { type: 'input_dummy' };

let registered = false;
function registerBlocks(): void {
  if (registered) return;
  registered = true;
  Blockly.defineBlocksWithJsonArray([
    { type: 'lego_start', message0: 'Quando o programa começar %1 %2', args0: [line, body('DO')], colour: FLOW, tooltip: 'Os blocos aqui dentro rodam em ordem.' },
    statement('lego_forever', 'Repetir para sempre %1 %2', [line, body('DO')], FLOW, 'Repete sem parar, como em um seguidor de linha.'),
    statement('lego_repeat', 'Repetir %1 vezes %2 %3', [field('TIMES', 4, { min: 1, max: 1000, precision: 1 }), line, body('DO')], FLOW, 'Repete um número certo de vezes.'),
    statement('lego_if', 'Se %1 %2 senão %3 %4', [input('TEST', 'Boolean'), body('DO'), line, body('ELSE')], FLOW, 'Escolhe o que fazer.'),
    statement('lego_wait', 'Esperar %1 ms', [field('MS', 100, { min: 1, max: 60000 })], FLOW, '1000 ms é um segundo.'),
    statement('lego_wait_until', 'Esperar até %1', [input('TEST', 'Boolean')], FLOW, 'Só continua quando for verdade.'),
    statement('lego_straight', 'Andar %1 mm', [field('MM', 200, { min: -3000, max: 3000 })], MOVE, 'Negativo anda para trás.'),
    statement('lego_turn', 'Virar %1 graus', [field('DEG', 90, { min: -3600, max: 3600 })], MOVE, 'Positivo vira para a direita.'),
    { ...statement('lego_drive', 'Dirigir a %1 mm/s virando %2 graus/s', [input('SPEED', 'Number'), input('TURN', 'Number')], MOVE, 'Continua andando até outro comando. Positivo vira para a direita.'), inputsInline: true },
    statement('lego_stop', 'Parar as rodas', [], MOVE, 'Freia os dois motores.'),
    statement('lego_arm', '%1 o braço', [options('MOVE', [['Baixar', 'down'], ['Levantar', 'up']])], MOVE, 'Precisa do motor do braço ligado em uma porta.'),
    statement('lego_claw', '%1 a garra', [options('MOVE', [['Fechar', 'close'], ['Abrir', 'open']])], MOVE, 'Fecha até encostar em algo. Precisa do motor da garra ligado em uma porta.'),
    reporter('lego_reflection', 'luz refletida %1', [options('SENSOR', SENSOR_OPTIONS as string[][])], 'Number', SENSE, '0 é preto e 100 é branco.'),
    reporter('lego_is_color', 'sensor %1 vê %2', [options('SENSOR', SENSOR_OPTIONS as string[][]), options('COLOR', COLOR_OPTIONS)], 'Boolean', SENSE, 'Compara a cor embaixo do sensor.'),
    reporter('lego_distance', 'distância em mm', [], 'Number', SENSE, 'Até o que está na frente. Sem nada, dá 2000.'),
    reporter('lego_heading', 'direção em graus', [], 'Number', SENSE, 'Quanto o robô já girou. Positivo é para a direita.'),
    reporter('lego_camera_line', 'câmera: posição da linha', [], 'Number', VISION, '-100 é a esquerda da imagem e 100 é a direita. Sem linha, dá 0.'),
    reporter('lego_camera_has_line', 'câmera vê a linha', [], 'Boolean', VISION, 'Falso quando a linha sumiu da imagem.'),
    reporter('lego_camera_sees', 'câmera vê %1', [options('COLOR', COLOR_OPTIONS.slice(2))], 'Boolean', VISION, 'Procura uma mancha dessa cor na imagem.'),
    reporter('lego_camera_has_ball', 'câmera vê uma vítima', [], 'Boolean', VISION, 'Esfera prateada (viva) ou preta (morta) da Sala de Resgate.'),
    reporter('lego_camera_ball', 'vítima: %1', [options('AXIS', [['lado', 'x'], ['perto', 'y']])], 'Number', VISION, 'Lado: -100 é a esquerda e 100 é a direita. Perto: 0 é o alto da imagem e 100 é embaixo. Sem vítima, dá 0.'),
    reporter('lego_camera_ball_live', 'a vítima é prateada', [], 'Boolean', VISION, 'Verdadeiro para a vítima viva, que vai para a área verde.'),
    reporter('lego_number', '%1', [field('N', 0)], 'Number', MATH, 'Um número.'),
    { ...reporter('lego_math', '%1 %2 %3', [input('A', 'Number'), options('OP', [['+', '+'], ['−', '-'], ['×', '*'], ['÷', '/']]), input('B', 'Number')], 'Number', MATH, 'Faz uma conta.'), inputsInline: true },
    { ...reporter('lego_compare', '%1 %2 %3', [input('A', 'Number'), options('OP', [['<', '<'], ['>', '>'], ['=', '=='], ['≠', '!=']]), input('B', 'Number')], 'Boolean', MATH, 'Compara dois números.'), inputsInline: true },
    { ...reporter('lego_logic', '%1 %2 %3', [input('A', 'Boolean'), options('OP', [['e', 'and'], ['ou', 'or']]), input('B', 'Boolean')], 'Boolean', MATH, 'Junta duas condições.'), inputsInline: true },
    reporter('lego_not', 'não %1', [input('A', 'Boolean')], 'Boolean', MATH, 'Troca verdadeiro por falso.'),
    statement('lego_set', 'Guardar em %1 o valor %2', [{ type: 'field_input', name: 'NAME', text: 'erro' }, input('VALUE', 'Number')], MATH, 'Cria ou muda uma variável.'),
    reporter('lego_get', 'valor de %1', [{ type: 'field_input', name: 'NAME', text: 'erro' }], 'Number', MATH, 'Lê uma variável. Ela começa em 0.'),
    statement('lego_print', 'Escrever %1 %2', [{ type: 'field_input', name: 'TEXT', text: 'valor' }, { type: 'input_value', name: 'VALUE' }], SHOW, 'Aparece na saída do programa.'),
    statement('lego_screen', 'Mostrar no hub %1', [input('VALUE', 'Number')], SHOW, 'Aparece na tela do hub.'),
    statement('lego_beep', 'Tocar um bipe', [], SHOW, 'O hub toca um som.'),
  ]);
}

const num = (N: number) => ({ shadow: { type: 'lego_number', fields: { N } } });
const block = (type: string, extra: object = {}) => ({ kind: 'block', type, ...extra });
const category = (name: string, colour: string, contents: object[]) => ({ kind: 'category', name, colour, contents });

const toolbox = () => ({
  kind: 'categoryToolbox',
  contents: [
    category('Controle', FLOW, ['lego_forever', 'lego_repeat', 'lego_if', 'lego_wait', 'lego_wait_until'].map((t) => block(t))),
    category('Movimento', MOVE, [
      block('lego_straight'),
      block('lego_turn'),
      block('lego_drive', { inputs: { SPEED: num(110), TURN: num(0) } }),
      block('lego_stop'),
      block('lego_arm'),
      block('lego_claw'),
    ]),
    category('Sensores', SENSE, ['lego_reflection', 'lego_is_color', 'lego_distance', 'lego_heading'].map((t) => block(t))),
    category('Câmera', VISION, ['lego_camera_line', 'lego_camera_has_line', 'lego_camera_sees', 'lego_camera_has_ball', 'lego_camera_ball', 'lego_camera_ball_live'].map((t) => block(t))),
    category('Contas', MATH, [
      block('lego_number'),
      block('lego_math', { inputs: { A: num(0), B: num(1) } }),
      block('lego_compare', { inputs: { A: num(0), B: num(50) } }),
      block('lego_logic'),
      block('lego_not'),
      block('lego_set', { inputs: { VALUE: num(0) } }),
      block('lego_get'),
    ]),
    category('Mostrar', SHOW, [block('lego_print', { inputs: { VALUE: num(0) } }), block('lego_screen', { inputs: { VALUE: num(1) } }), block('lego_beep')]),
  ],
});

/** Seguidor de linha com um sensor: vira conforme a luz refletida. */
const STARTER = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'lego_start',
        x: 16,
        y: 14,
        inputs: {
          DO: {
            block: {
              type: 'lego_forever',
              inputs: {
                DO: {
                  block: {
                    type: 'lego_if',
                    inputs: {
                      TEST: {
                        block: {
                          type: 'lego_compare',
                          fields: { OP: '<' },
                          inputs: { A: { block: { type: 'lego_reflection', fields: { SENSOR: 'color_center' } } }, B: num(50) },
                        },
                      },
                      DO: { block: { type: 'lego_drive', inputs: { SPEED: num(70), TURN: num(70) } } },
                      ELSE: { block: { type: 'lego_drive', inputs: { SPEED: num(70), TURN: num(-70) } } },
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

interface Props {
  config: LegoSection;
  /** code é null enquanto vale o Python escrito à mão. */
  onChange: (code: string | null, blocks: string) => void;
}

/** Blocos da oficina EV3 e SPIKE. O Python gerado aparece na outra aba. */
export default function LegoBlocks({ config, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const latest = useRef({ config, onChange });
  latest.current = { config, onChange };
  const emitRef = useRef<(takeOver?: boolean) => void>(() => {});
  const [handWritten, setHandWritten] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    registerBlocks();
    const { workspace, dispose } = injectWorkspace(el, toolbox() as Blockly.utils.toolbox.ToolboxDefinition, 0.78);
    const { load, save } = Blockly.serialization.workspaces;
    try {
      load(JSON.parse(latest.current.config.blocks ?? '') as object, workspace);
    } catch {
      // Sem blocos salvos, ou de outra versão: começa do exemplo
      workspace.clear();
      load(STARTER, workspace);
    }
    const generate = () =>
      generateLegoPython(workspace.getTopBlocks(true).find((b) => b.type === 'lego_start') ?? null, latest.current.config);
    let byHand = latest.current.config.blocks !== undefined && latest.current.config.code !== generate();
    // Projeto novo: o exemplo em Python dá lugar ao dos blocos; código escrito pela pessoa, não
    if (latest.current.config.blocks === undefined) byHand = !isUntouched(latest.current.config);
    setHandWritten(byHand);
    const emit = (takeOver = false) => {
      if (takeOver) byHand = false;
      setHandWritten(byHand);
      latest.current.onChange(byHand ? null : generate(), JSON.stringify(save(workspace)));
    };
    emitRef.current = emit;
    emit();
    workspace.addChangeListener((ev) => {
      if (!ev.isUiEvent && ev.type !== Blockly.Events.FINISHED_LOADING) emit();
    });
    return dispose;
  }, []);

  // Trocar uma porta ou o hub muda o começo do programa
  const { hub, ports, camera, build } = config;
  const hasCamera = camera !== null;
  useEffect(() => emitRef.current(), [hub, ports, hasCamera, build]);

  return (
    <div className="w-full h-full flex flex-col">
      {handWritten && (
        <div className="shrink-0 px-3 py-1.5 bg-raised flex items-center gap-3 text-[12px] text-ink">
          <span className="flex-1">Seu Python continua valendo. Os blocos abaixo ainda não estão em uso.</span>
          <button
            type="button"
            data-testid="lego-blocks-take-over"
            onClick={() => emitRef.current(true)}
            className="h-7 px-2.5 rounded bg-accent-solid text-white hover:bg-accent-solid/85"
          >
            Trocar pelos blocos
          </button>
        </div>
      )}
      <div ref={containerRef} data-testid="lego-blocks" className="isolate w-full flex-1 min-h-0 overflow-hidden" />
    </div>
  );
}
