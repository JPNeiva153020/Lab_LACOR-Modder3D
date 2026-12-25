import type { LegoSection } from '@lacor/schema';
import { portOf, setupCode } from '../lego/config.js';
import type { BlockLike } from './generateCpp.js';

/** Números de -100000 a 100000; o resto vira o padrão. */
const number = (block: BlockLike, name: string, fallback: number): string => {
  const value = Number(block.getFieldValue(name) ?? fallback);
  return String(Number.isFinite(value) && Math.abs(value) <= 100_000 ? value : fallback);
};
const choice = <T extends string>(block: BlockLike, name: string, allowed: readonly T[]): T => {
  const value = String(block.getFieldValue(name)) as T;
  return allowed.includes(value) ? value : allowed[0];
};
/** Só letras, números e _ : o nome digitado nunca vira outro comando. */
export const variableName = (raw: unknown): string => {
  const name = String(raw ?? '').normalize('NFD').replace(/[^A-Za-z0-9_]/g, '').slice(0, 20).toLowerCase();
  return /^[a-z_]/.test(name) ? `v_${name}` : 'v_valor';
};
const quoted = (raw: unknown) => JSON.stringify(String(raw ?? '').replace(/[\\\r\n"]/g, ' ').slice(0, 60));

export const BLOCK_SENSORS = ['color_center', 'color_left', 'color_right'] as const;
const SENSOR_NAME = { color_center: 'cor', color_left: 'cor_esq', color_right: 'cor_dir' } as const;
const COLORS = ['BLACK', 'WHITE', 'GREEN', 'RED', 'BLUE', 'YELLOW'] as const;

/** Blocos da oficina EV3 e SPIKE → Python, com as portas ligadas no painel. */
export function generateLegoPython(root: BlockLike | null, config: Pick<LegoSection, 'hub' | 'ports' | 'camera' | 'build'>): string {
  const ev3 = config.hub === 'ev3';
  const names = new Set<string>();

  const value = (block: BlockLike | null, fallback: string): string => {
    if (!block) return fallback;
    switch (block.type) {
      case 'lego_number':
        return number(block, 'N', 0);
      case 'lego_math': {
        const op = choice(block, 'OP', ['+', '-', '*', '/']);
        return `(${value(block.getInputTargetBlock('A'), '0')} ${op} ${value(block.getInputTargetBlock('B'), '1')})`;
      }
      case 'lego_compare': {
        const op = choice(block, 'OP', ['<', '>', '==', '!=']);
        return `(${value(block.getInputTargetBlock('A'), '0')} ${op} ${value(block.getInputTargetBlock('B'), '0')})`;
      }
      case 'lego_logic':
        return `(${value(block.getInputTargetBlock('A'), 'False')} ${choice(block, 'OP', ['and', 'or'])} ${value(block.getInputTargetBlock('B'), 'False')})`;
      case 'lego_not':
        return `(not ${value(block.getInputTargetBlock('A'), 'False')})`;
      case 'lego_reflection':
        return `${SENSOR_NAME[choice(block, 'SENSOR', BLOCK_SENSORS)]}.reflection()`;
      case 'lego_is_color':
        return `(${SENSOR_NAME[choice(block, 'SENSOR', BLOCK_SENSORS)]}.color() == Color.${choice(block, 'COLOR', COLORS)})`;
      case 'lego_distance':
        return 'distancia.distance()';
      case 'lego_heading':
        return ev3 ? (portOf(config, 'gyro') ? 'giro.angle()' : 'robo.angle()') : 'hub.imu.heading()';
      case 'lego_camera_line':
        return '(camera.line() or 0)';
      case 'lego_camera_has_line':
        return '(camera.line() is not None)';
      case 'lego_camera_sees':
        return `(camera.blob(Color.${choice(block, 'COLOR', COLORS)}) is not None)`;
      case 'lego_camera_has_ball':
        return '(camera.ball() is not None)';
      case 'lego_camera_ball':
        return `(camera.ball() or (0, 0))[${choice(block, 'AXIS', ['x', 'y']) === 'x' ? 0 : 1}]`;
      case 'lego_camera_ball_live':
        return '((camera.ball() or (0, 0, 0, None))[3] == Color.GRAY)';
      case 'lego_get': {
        const name = variableName(block.getFieldValue('NAME'));
        names.add(name);
        return name;
      }
      default:
        return fallback;
    }
  };

  const body = (first: BlockLike | null, indent: string): string => {
    const lines: string[] = [];
    for (let block = first; block; block = block.getNextBlock()) {
      const inner = (name: string) => body(block!.getInputTargetBlock(name), `${indent}    `);
      const add = (text: string) => lines.push(indent + text);
      switch (block.type) {
        case 'lego_forever':
          add('while True:');
          lines.push(inner('DO'));
          break;
        case 'lego_repeat':
          add(`for _ in range(${Math.max(0, Math.round(Number(number(block, 'TIMES', 4))))}):`);
          lines.push(inner('DO'));
          break;
        case 'lego_if':
          add(`if ${value(block.getInputTargetBlock('TEST'), 'False')}:`);
          lines.push(inner('DO'));
          if (block.getInputTargetBlock('ELSE')) {
            add('else:');
            lines.push(inner('ELSE'));
          }
          break;
        case 'lego_wait':
          add(`wait(${Math.max(0, Number(number(block, 'MS', 100)))})`);
          break;
        case 'lego_wait_until':
          add(`while not ${value(block.getInputTargetBlock('TEST'), 'True')}:`);
          add('    wait(10)');
          break;
        case 'lego_straight':
          add(`robo.straight(${number(block, 'MM', 200)})`);
          break;
        case 'lego_turn':
          add(`robo.turn(${number(block, 'DEG', 90)})`);
          break;
        case 'lego_drive':
          add(`robo.drive(${value(block.getInputTargetBlock('SPEED'), '100')}, ${value(block.getInputTargetBlock('TURN'), '0')})`);
          break;
        case 'lego_stop':
          add('robo.brake()');
          break;
        case 'lego_arm':
          add(choice(block, 'MOVE', ['down', 'up']) === 'down' ? 'braco.run_until_stalled(200, duty_limit=40)' : 'braco.run_target(300, 0)');
          break;
        case 'lego_claw':
          add(choice(block, 'MOVE', ['close', 'open']) === 'close' ? 'garra.run_until_stalled(200, then=Stop.HOLD, duty_limit=50)' : 'garra.run_target(200, 0)');
          break;
        case 'lego_print':
          add(`print(${quoted(block.getFieldValue('TEXT'))}, ${value(block.getInputTargetBlock('VALUE'), '""')})`);
          break;
        case 'lego_screen':
          add(ev3 ? `hub.screen.print(${value(block.getInputTargetBlock('VALUE'), '0')})` : `hub.display.number(${value(block.getInputTargetBlock('VALUE'), '0')})`);
          break;
        case 'lego_beep':
          add('hub.speaker.beep()');
          break;
        case 'lego_set': {
          const name = variableName(block.getFieldValue('NAME'));
          names.add(name);
          add(`${name} = ${value(block.getInputTargetBlock('VALUE'), '0')}`);
          break;
        }
        default:
          break;
      }
    }
    return lines.length > 0 ? lines.join('\n') : `${indent}${indent ? 'wait(1)' : ''}`;
  };

  const main = root?.type === 'lego_start' ? body(root.getInputTargetBlock('DO'), '') : '';
  const start = [...names].map((name) => `${name} = 0`).join('\n');
  return `${[setupCode(config, config.camera !== null), start, main].filter((s) => s.trim()).join('\n\n')}\n`;
}
