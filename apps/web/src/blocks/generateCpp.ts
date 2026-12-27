/** O que o gerador usa de um bloco do Blockly. */
export interface BlockLike {
  type: string;
  getFieldValue(name: string): unknown;
  getInputTargetBlock(name: string): BlockLike | null;
  getNextBlock(): BlockLike | null;
}

/** Pinos da ponte H: esquerda frente e ré, direita frente e ré. */
export type WheelPins = readonly [number, number, number, number];
export const DEFAULT_WHEEL_PINS: WheelPins = [5, 6, 9, 10];
export const DEFAULT_SONAR_PINS = { trig: '2', echo: '3' };

const field = (block: BlockLike, name: string, fallback: string) => String(block.getFieldValue(name) || fallback);

function sanitizeSerialText(raw: string): string {
  return raw.replace(/["\\\r\n]/g, ' ').slice(0, 60);
}

/** Nome de variável digitado no bloco, do jeito que o C++ aceita. O v_ evita palavras reservadas. */
const variable = (block: BlockLike) =>
  `v_${field(block, 'NAME', 'valor').normalize('NFD').replace(/[^A-Za-z0-9_]/g, '').slice(0, 24) || 'valor'}`;
const COMPARE = ['<', '>', '==', '!=', '<=', '>='];

/** Monta o C++ a partir do bloco principal. O resultado compila aqui e na IDE do Arduino. */
export function generateLacorCpp(root: BlockLike | null, wheelPins: WheelPins = DEFAULT_WHEEL_PINS): string {
  const outputPins = new Set<string>();
  let usesSerial = false;
  let usesServo = false;
  let usesWheels = false;
  const echoPins = new Set<string>();

  const inputPins = new Map<string, string>();
  const variables = new Set<string>();

  const sonar = (block: BlockLike) => {
    const trig = field(block, 'TRIG', DEFAULT_SONAR_PINS.trig);
    const echo = field(block, 'ECHO', DEFAULT_SONAR_PINS.echo);
    outputPins.add(trig);
    echoPins.add(echo);
    return `distanciaCm(${trig}, ${echo})`;
  };

  /** Bloco de encaixe redondo: um valor ou uma pergunta. */
  const emitValue = (block: BlockLike | null, empty = '0'): string => {
    if (!block) return empty;
    const input = (name: string, fallback = '0') => emitValue(block.getInputTargetBlock(name), fallback);
    switch (block.type) {
      case 'lacor_number':
        return String(Math.round(Number(block.getFieldValue('NUM') ?? 0)));
      case 'lacor_analog_read':
        return `analogRead(${field(block, 'PIN', 'A0')})`;
      case 'lacor_digital_read': {
        const pin = field(block, 'PIN', '2');
        inputPins.set(pin, field(block, 'MODE', 'INPUT'));
        return `digitalRead(${pin})`;
      }
      case 'lacor_distance':
        return sonar(block);
      case 'lacor_millis':
        return '(long)millis()';
      case 'lacor_var_get':
        variables.add(variable(block));
        return variable(block);
      case 'lacor_math': {
        const op = field(block, 'OP', '+');
        return `(${input('A')} ${['+', '-', '*', '/'].includes(op) ? op : '+'} ${input('B', op === '/' ? '1' : '0')})`;
      }
      case 'lacor_map':
        return `constrain(map(${input('VALUE')}, ${input('FROM_LOW')}, ${input('FROM_HIGH', '1023')}, ${input('TO_LOW')}, ${input('TO_HIGH', '180')}), 0, 255)`;
      case 'lacor_compare': {
        const op = field(block, 'OP', '>');
        return `(${input('A')} ${COMPARE.includes(op) ? op : '>'} ${input('B')})`;
      }
      case 'lacor_logic':
        return `(${input('A', 'false')} ${field(block, 'OP', '&&') === '||' ? '||' : '&&'} ${input('B', 'false')})`;
      case 'lacor_not':
        return `!${input('A', 'false')}`;
      default:
        return empty;
    }
  };

  const emitChain = (firstBlock: BlockLike | null): string[] => {
    const lines: string[] = [];
    let cur = firstBlock;
    while (cur) {
      switch (cur.type) {
        case 'lacor_digital_write': {
          const pin = field(cur, 'PIN', '13');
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
          const pin = field(cur, 'PIN', '8');
          const mode = cur.getFieldValue('MODE') || 'ON';
          outputPins.add(pin);
          if (mode === 'ON') {
            lines.push(`  tone(${pin}, 2400);`);
          } else {
            lines.push(`  noTone(${pin});`);
          }
          break;
        }
        case 'lacor_if': {
          const elseLines = emitChain(cur.getInputTargetBlock('ELSE')).map((l) => `  ${l}`);
          lines.push(`  if (${emitValue(cur.getInputTargetBlock('COND'), 'false')}) {`);
          lines.push(...emitChain(cur.getInputTargetBlock('DO')).map((l) => `  ${l}`));
          if (elseLines.length > 0) lines.push('  } else {', ...elseLines);
          lines.push('  }');
          break;
        }
        case 'lacor_var_set': {
          const name = variable(cur);
          variables.add(name);
          lines.push(`  ${name} = ${emitValue(cur.getInputTargetBlock('VALUE'))};`);
          break;
        }
        case 'lacor_pwm_write': {
          const pin = field(cur, 'PIN', '5');
          outputPins.add(pin);
          lines.push(`  analogWrite(${pin}, ${emitValue(cur.getInputTargetBlock('VALUE'))});`);
          break;
        }
        case 'lacor_servo_value':
          usesServo = true;
          lines.push(`  lacorServo.write(${emitValue(cur.getInputTargetBlock('VALUE'), '90')});`);
          break;
        case 'lacor_print_value':
          usesSerial = true;
          lines.push(`  Serial.println(${emitValue(cur.getInputTargetBlock('VALUE'))});`);
          break;
        case 'lacor_if_distance': {
          const distance = sonar(cur);
          const op = cur.getFieldValue('OP') === '>' ? '>' : '<';
          const cm = Math.max(2, Math.min(250, Math.round(Number(cur.getFieldValue('CM') ?? 30))));
          const thenLines = emitChain(cur.getInputTargetBlock('DO')).map((l) => `  ${l}`);
          const elseLines = emitChain(cur.getInputTargetBlock('ELSE')).map((l) => `  ${l}`);
          lines.push(`  if (${distance} ${op} ${cm}) {`);
          lines.push(...(thenLines.length > 0 ? thenLines : ['    delay(50);']));
          if (elseLines.length > 0) {
            lines.push('  } else {');
            lines.push(...elseLines);
          }
          lines.push('  }');
          break;
        }
        case 'lacor_if_line': {
          const sensor = cur.getFieldValue('SENSOR') || 'A1';
          const op = cur.getFieldValue('COLOR') === '<' ? '<' : '>';
          const elseLines = emitChain(cur.getInputTargetBlock('ELSE')).map((l) => `  ${l}`);
          lines.push(`  if (analogRead(${sensor}) ${op} 500) {`);
          lines.push(...emitChain(cur.getInputTargetBlock('DO')).map((l) => `  ${l}`));
          if (elseLines.length > 0) lines.push('  } else {', ...elseLines);
          lines.push('  }');
          break;
        }
        case 'lacor_wheels': {
          const force = (field: string) =>
            Math.round((Math.max(-100, Math.min(100, Number(cur?.getFieldValue(field) ?? 0))) * 255) / 100);
          usesWheels = true;
          lines.push(`  rodas(${force('LEFT')}, ${force('RIGHT')});`);
          break;
        }
        case 'lacor_repeat': {
          const times = Math.max(1, Math.min(20, Math.round(Number(cur.getFieldValue('TIMES') ?? 3))));
          const inner = emitChain(cur.getInputTargetBlock('DO')).map((l) => `  ${l}`);
          lines.push(`  for (int i = 0; i < ${times}; i++) {`);
          lines.push(...(inner.length > 0 ? inner : ['    delay(50);']));
          lines.push('  }');
          break;
        }
      }
      cur = cur.getNextBlock();
    }
    return lines;
  };

  const setupLines = root ? emitChain(root.getInputTargetBlock('SETUP')) : [];
  const loopLines = root ? emitChain(root.getInputTargetBlock('LOOP')) : [];

  const header: string[] = ['// Gerado via Blocos LACOR (Google Blockly Apache-2.0)'];
  if (usesServo) {
    header.push('#include <Servo.h>', 'Servo lacorServo;', '');
  }

  if (variables.size > 0) header.push(...[...variables].map((name) => `long ${name} = 0;`), '');

  if (usesWheels) {
    header.push(
      '',
      'void roda(int frente, int re, int forca) {',
      '  analogWrite(re, forca < 0 ? -forca : 0);',
      '  analogWrite(frente, forca > 0 ? forca : 0);',
      '}',
      '',
      'void rodas(int esquerda, int direita) {',
      `  roda(${wheelPins[0]}, ${wheelPins[1]}, esquerda);`,
      `  roda(${wheelPins[2]}, ${wheelPins[3]}, direita);`,
      '}',
      '',
    );
  }

  if (echoPins.size > 0) {
    header.push(
      '',
      '// Manda um pulso de som e mede o tempo até o eco voltar',
      'int distanciaCm(int trig, int echo) {',
      '  digitalWrite(trig, LOW);',
      '  delayMicroseconds(2);',
      '  digitalWrite(trig, HIGH);',
      '  delayMicroseconds(10);',
      '  digitalWrite(trig, LOW);',
      '  long tempo = pulseIn(echo, HIGH, 30000);',
      '  if (tempo == 0) return 400;  // sem eco: caminho livre',
      '  return tempo / 58;',
      '}',
      '',
    );
  }

  const autoSetup: string[] = [];
  if (usesSerial) {
    autoSetup.push('  Serial.begin(9600);');
  }
  for (const pin of [...outputPins].sort((a, b) => Number(a) - Number(b))) {
    autoSetup.push(`  pinMode(${pin}, OUTPUT);`);
  }
  for (const [pin, mode] of inputPins) autoSetup.push(`  pinMode(${pin}, ${mode === 'INPUT_PULLUP' ? mode : 'INPUT'});`);
  for (const pin of echoPins) autoSetup.push(`  pinMode(${pin}, INPUT);`);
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
