import type { SumoBuild } from '@lacor/physics-arena';

/** Como o robô luta. Vira código Arduino, que a pessoa pode abrir e mudar. */
export interface SumoStrategy {
  opening: 'charge' | 'curve' | 'turn' | 'dodge';
  search: 'spin' | 'patrol' | 'wait' | 'sweep';
  attack: 'direct' | 'smooth' | 'pulse';
  /** Travado de frente por mais de um segundo, recua e entra pelo lado. */
  unstick: boolean;
  attackPct: number;
  searchPct: number;
  escapeMs: number;
}

export const DEFAULT_STRATEGY: SumoStrategy = {
  opening: 'charge',
  search: 'spin',
  attack: 'direct',
  unstick: true,
  attackPct: 100,
  searchPct: 55,
  escapeMs: 220,
};

export const STRATEGY_TEXT = {
  opening: {
    charge: { name: 'Avançar', hint: 'Anda reto e procura' },
    curve: { name: 'Dar a volta', hint: 'Sai em curva para pegar o lado do adversário' },
    turn: { name: 'Virar e procurar', hint: 'Boa quando a largada é lado a lado' },
    dodge: { name: 'Desviar', hint: 'Sai de lado, deixa o outro passar e volta' },
  },
  search: {
    spin: { name: 'Girar no lugar', hint: 'Acha rápido e fica no centro' },
    patrol: { name: 'Patrulhar', hint: 'Anda em curva pelo dojô' },
    wait: { name: 'Esperar', hint: 'Fica parado e vira quando alguém chega' },
    sweep: { name: 'Varrer', hint: 'Vira para um lado e para o outro, sem dar as costas' },
  },
  attack: {
    direct: { name: 'Força total', hint: 'Vai reto com tudo' },
    smooth: { name: 'Acelerar aos poucos', hint: 'Patina menos na batida' },
    pulse: { name: 'Trancos', hint: 'Alivia e bate de novo, para entrar por baixo' },
  },
} as const;

/** Ligações da placa de sumô: iguais em todo robô da oficina. */
export const SUMO_PINS = {
  motors: { left: { forward: 'D5', reverse: 'D6' }, right: { forward: 'D9', reverse: 'D10' } },
  eyes: { frontL: 2, frontR: 4, diagL: 7, diagR: 8, sideL: 11, sideR: 12, rear: 3 },
  /** Frente esquerda, frente direita, trás esquerda, trás direita. */
  edges: ['A0', 'A1', 'A2', 'A3'],
} as const;

/** O código só fala dos sensores que o robô tem. */
export function strategyCode(s: SumoStrategy, b: SumoBuild): string {
  const pwm = (pct: number) => Math.round((Math.max(0, Math.min(100, pct)) * 255) / 100);
  const { front, diagonal, side, rear } = b.eyes;
  const pins = [
    ...(front ? ['const int FRENTE_ESQ = 2;', 'const int FRENTE_DIR = 4;'] : []),
    ...(diagonal ? ['const int DIAG_ESQ = 7;', 'const int DIAG_DIR = 8;'] : []),
    ...(side ? ['const int LADO_ESQ = 11;', 'const int LADO_DIR = 12;'] : []),
    ...(rear ? ['const int ATRAS = 3;'] : []),
  ];
  const seen: string[] = [];
  const add = (test: string, ...body: string[]) => seen.push(`if (${test}) {`, ...body.map((l) => `  ${l}`), '} else ');
  if (front) {
    add('ve(FRENTE_ESQ) && ve(FRENTE_DIR)', 'atacar();');
    add('ve(FRENTE_ESQ)', 'lado = -1;', 'rodas(ATAQUE * 7 / 10, ATAQUE);');
    add('ve(FRENTE_DIR)', 'lado = 1;', 'rodas(ATAQUE, ATAQUE * 7 / 10);');
  }
  if (diagonal) {
    if (!front) add('ve(DIAG_ESQ) && ve(DIAG_DIR)', 'atacar();');
    add('ve(DIAG_ESQ)', 'lado = -1;', 'rodas(-GIRO / 3, GIRO);');
    add('ve(DIAG_DIR)', 'lado = 1;', 'rodas(GIRO, -GIRO / 3);');
  }
  if (side) {
    add('ve(LADO_ESQ)', 'lado = -1;', 'rodas(-GIRO, GIRO);');
    add('ve(LADO_DIR)', 'lado = 1;', 'rodas(GIRO, -GIRO);');
  }
  if (rear) add('ve(ATRAS)', 'rodas(GIRO * lado, -GIRO * lado);');
  const chain = seen.join('\n').replaceAll('} else \n', '} else ');
  const see = `${chain}{\n  procurar();\n}`;
  const search = {
    spin: ['rodas(BUSCA * lado, -BUSCA * lado);'],
    patrol: ['if (lado > 0) rodas(BUSCA, BUSCA * 6 / 10);', 'else rodas(BUSCA * 6 / 10, BUSCA);'],
    wait: ['rodas(0, 0);'],
    sweep: ['if ((millis() / 350) % 2 == 0) rodas(BUSCA, -BUSCA);', 'else rodas(-BUSCA, BUSCA);'],
  }[s.search];
  const opening = {
    charge: ['rodas(ATAQUE, ATAQUE);', 'delay(120);'],
    curve: ['rodas(ATAQUE, ATAQUE * 45 / 100);', 'delay(260);', 'lado = -1;'],
    turn: ['rodas(GIRO, -GIRO);', 'delay(110);'],
    dodge: ['rodas(GIRO, -GIRO);', 'delay(90);', 'rodas(ATAQUE, ATAQUE * 8 / 10);', 'delay(170);', 'lado = -1;'],
  }[s.opening];
  const attack = [
    'unsigned long agora = millis();',
    'if (agora - vistoEm > 150) desde = agora;',
    'vistoEm = agora;',
    ...(s.unstick
      ? [
          '// Travou de frente: recua torto e volta pelo lado',
          'if (agora - desde > paciencia) {',
          '  rodas(-ATAQUE, -ATAQUE * 6 / 10);',
          '  delay(120);',
          '  rodas(ATAQUE, ATAQUE * 5 / 10);',
          '  delay(160);',
          '  desde = millis();',
          '  paciencia = random(700, 1800);',
          '  return;',
          '}',
        ]
      : []),
    ...(s.attack === 'smooth'
      ? ['int forca = ATAQUE * 6 / 10 + (int)((agora - desde) / 4);', 'if (forca > ATAQUE) forca = ATAQUE;', 'rodas(forca, forca);']
      : s.attack === 'pulse'
        ? ['// A cada meio segundo alivia um instante e bate de novo', 'if ((agora - desde) % 500 > 440) rodas(-ATAQUE * 4 / 10, -ATAQUE * 4 / 10);', 'else rodas(ATAQUE, ATAQUE);']
      : ['rodas(ATAQUE, ATAQUE);']),
  ];
  const indent = (lines: string[], by = '  ') => lines.map((l) => by + l).join('\n');
  const rearEdge =
    b.edges === 4
      ? `  if (borda(A2) || borda(A3)) {
    rodas(ATAQUE, ATAQUE);
    delay(ESCAPE);
    return;
  }
`
      : '';
  return `// Placa de sumô: motores em 5, 6, 9 e 10; bordas em A0${b.edges === 4 ? ' a A3' : ' e A1'}
const int ESQ_FRENTE = 5;
const int ESQ_RE = 6;
const int DIR_FRENTE = 9;
const int DIR_RE = 10;
${pins.join('\n')}

const int ATAQUE = ${pwm(s.attackPct)};  // potência de 0 a 255
const int BUSCA = ${pwm(s.searchPct)};
const int GIRO = ${pwm(Math.min(100, s.searchPct + 25))};
const int ESCAPE = ${Math.round(s.escapeMs)};  // tempo de ré na borda, em ms

int lado = 1;  // onde o adversário foi visto: -1 esquerda, 1 direita
unsigned long vistoEm = 0;
unsigned long desde = 0;${s.unstick ? '\nunsigned long paciencia = 1000;  // ms empurrando antes de mudar de lado' : ''}

// De -255 (ré) a 255 (frente)
void rodas(int esquerda, int direita) {
  analogWrite(ESQ_FRENTE, esquerda > 0 ? esquerda : 0);
  analogWrite(ESQ_RE, esquerda < 0 ? -esquerda : 0);
  analogWrite(DIR_FRENTE, direita > 0 ? direita : 0);
  analogWrite(DIR_RE, direita < 0 ? -direita : 0);
}

bool ve(int sensor) {
  return digitalRead(sensor) == HIGH;
}

// A borda branca lê baixo
bool borda(int sensor) {
  return analogRead(sensor) < 500;
}

void atacar() {
${indent(attack)}
}

void procurar() {
${indent(search)}
}

void setup() {
  pinMode(ESQ_FRENTE, OUTPUT);
  pinMode(ESQ_RE, OUTPUT);
  pinMode(DIR_FRENTE, OUTPUT);
  pinMode(DIR_RE, OUTPUT);
${s.unstick ? '  randomSeed(analogRead(A5));  // pino solto: cada robô sorteia diferente\n  paciencia = random(700, 1800);\n' : ''}  // O módulo de largada já esperou os 5 segundos da regra
${indent(opening)}
}

void loop() {
  bool esquerda = borda(A0);
  bool direita = borda(A1);
  if (esquerda || direita) {
    // Sai da borda e vira para o lado de dentro
    rodas(-ATAQUE, -ATAQUE);
    delay(ESCAPE);
    lado = esquerda ? 1 : -1;
    rodas(GIRO * lado, -GIRO * lado);
    delay(ESCAPE * 6 / 10);
    return;
  }
${rearEdge}${see
  .split('\n')
  .map((l) => `  ${l}`)
  .join('\n')}
}
`;
}
