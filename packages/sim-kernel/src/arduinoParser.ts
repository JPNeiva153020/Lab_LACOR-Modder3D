import { HOST_BUILTINS, hostClass } from './hostLibraries.js';

/** Erro no código do aluno. A mensagem já sai pronta para a tela, com a linha. */
export class SketchError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(`Linha ${line}: ${message}`);
  }
}

export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '&' | '|' | '^' | '<<' | '>>' | '<' | '>' | '<=' | '>=' | '==' | '!=' | '&&' | '||';

export type Expr = { line: number } & (
  | { kind: 'num'; value: number; type?: 'long' | 'ulong' | 'float'; char?: true }
  | { kind: 'str'; value: string }
  | { kind: 'var'; name: string }
  | { kind: 'index'; name: string; index: Expr }
  | { kind: 'call'; name: string; args: Expr[] }
  /** on: o texto em que o método age, quando não é só o nome de um objeto. */
  | { kind: 'method'; object: string; on?: Expr; name: string; args: Expr[] }
  /** &nome, ou um objeto passado para outro: DallasTemperature sensores(&fio). */
  | { kind: 'ref'; name: string }
  | { kind: 'cast'; type: VarType; arg: Expr }
  | { kind: 'unary'; op: '-' | '!' | '~'; arg: Expr }
  | { kind: 'binary'; op: BinaryOp; left: Expr; right: Expr }
  | { kind: 'ternary'; cond: Expr; then: Expr; else: Expr }
);

/** 'string' vale para String e para const char*. */
export type VarType = 'int' | 'byte' | 'bool' | 'char' | 'uint' | 'long' | 'ulong' | 'float' | 'string';

export interface VarDecl {
  name: string;
  type: VarType;
  isConst: boolean;
  /** "static" dentro de função: guarda o valor entre uma chamada e outra. */
  isStatic: boolean;
  init: Expr | null;
  array: { size: Expr | null; init: Expr[] } | null;
  line: number;
}

export type Stmt = { line: number } & (
  | { kind: 'decl'; vars: VarDecl[] }
  | { kind: 'assign'; target: Extract<Expr, { kind: 'var' | 'index' }>; op: BinaryOp | null; value: Expr }
  | { kind: 'expr'; expr: Expr }
  | { kind: 'if'; cond: Expr; then: Stmt; else: Stmt | null }
  | { kind: 'loop'; init: Stmt | null; cond: Expr | null; step: Stmt | null; body: Stmt; testAfter?: boolean }
  | { kind: 'switch'; value: Expr; cases: Array<{ match: Expr | null; body: Stmt[] }> }
  | { kind: 'block'; body: Stmt[] }
  | { kind: 'break' }
  | { kind: 'continue' }
  | { kind: 'return'; value: Expr | null }
);

export interface FunctionDecl {
  name: string;
  /** null = void */
  returns: VarType | null;
  params: Array<{ name: string; type: VarType }>;
  body: Stmt[];
  line: number;
}

export interface Sketch {
  globals: VarDecl[];
  functions: FunctionDecl[];
  servos: Set<string>;
  /** Objetos de bibliotecas: telas, sensores, teclados. */
  objects: LibraryObject[];
}

export interface LibraryObject {
  name: string;
  cls: string;
  args: Expr[];
  line: number;
}

interface Token {
  kind: 'num' | 'str' | 'chr' | 'id' | 'op' | 'eof';
  text: string;
  line: number;
}

const TYPES: Record<string, VarType> = {
  int: 'int',
  int16_t: 'int',
  short: 'int',
  byte: 'byte',
  uint8_t: 'byte',
  bool: 'bool',
  boolean: 'bool',
  long: 'long',
  int32_t: 'long',
  uint16_t: 'uint',
  word: 'uint',
  uint32_t: 'ulong',
  size_t: 'uint',
  float: 'float',
  double: 'float',
  char: 'char',
  int8_t: 'char',
  String: 'string',
};

const UNSUPPORTED: Record<string, string> = {
  struct: '"struct" ainda não funciona aqui.',
};

function tokenize(source: string): { tokens: Token[]; defines: Map<string, Token[]> } {
  const defines = new Map<string, Token[]>();

  const scan = (text: string, firstLine: number): Token[] => {
    const out: Token[] = [];
    const re =
      /(\n)|([ \t\r]+)|(0[xX][0-9a-fA-F]+[uUlL]*|0[bB][01]+[uUlL]*|(?:\d+\.\d*|\.\d+)(?:[eE][-+]?\d+)?[fF]?|\d+[eE][-+]?\d+[fF]?|\d+[uUlL]*)|"((?:[^"\\\n]|\\.)*)"|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|<=|>=|==|!=|&&|\|\||[-+*/%<>=!?:;,.(){}[\]&|^~])|'([^'\\\n]|\\.)'/y;
    let line = firstLine;
    while (re.lastIndex < text.length) {
      const at = re.lastIndex;
      const m = re.exec(text);
      if (!m) throw new SketchError(`não entendi "${text[at]}" aqui.`, line);
      if (m[1]) line++;
      else if (m[3]) out.push({ kind: 'num', text: m[3], line });
      else if (m[4] !== undefined) out.push({ kind: 'str', text: m[4], line });
      else if (m[5]) out.push({ kind: 'id', text: m[5], line });
      else if (m[6]) out.push({ kind: 'op', text: m[6], line });
      else if (m[7]) out.push({ kind: 'chr', text: m[7], line });
    }
    return out;
  };

  // Troca comentários por espaços sem mexer na contagem de linhas nem no texto entre aspas.
  const clean = source.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) =>
    m[0] === '"' || m[0] === "'" ? m : m.replace(/[^\n]/g, ' '),
  );
  const code = clean
    .split('\n')
    .map((raw, i) => {
      if (!raw.trimStart().startsWith('#')) return raw;
      const define = /^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*$/.exec(raw);
      if (define) defines.set(define[1], scan(define[2], i + 1));
      else if (!/^\s*#\s*include\b/.test(raw)) {
        throw new SketchError('só #define NOME valor e #include funcionam aqui.', i + 1);
      }
      return '';
    })
    .join('\n');
  return { tokens: scan(code, 1), defines };
}

function expandDefines(tokens: Token[], defines: Map<string, Token[]>, depth = 0): Token[] {
  return tokens.flatMap((t) => {
    const value = t.kind === 'id' ? defines.get(t.text) : undefined;
    if (!value) return [t];
    if (depth > 8) throw new SketchError(`#define ${t.text} aponta para si mesmo.`, t.line);
    return expandDefines(value, defines, depth + 1).map((v) => ({ ...v, line: t.line }));
  });
}

const PRECEDENCE: Record<string, number> = {
  '||': 1,
  '&&': 2,
  '|': 3,
  '^': 4,
  '&': 5,
  '==': 6,
  '!=': 6,
  '<': 7,
  '>': 7,
  '<=': 7,
  '>=': 7,
  '<<': 8,
  '>>': 8,
  '+': 9,
  '-': 9,
  '*': 10,
  '/': 10,
  '%': 10,
};

const unescape = (text: string) =>
  text.replace(/\\(.)/g, (_, c: string) => ({ n: '\n', t: '\t', r: '\r', 0: '\0' })[c] ?? c);

function numberLiteral(text: string): Pick<Extract<Expr, { kind: 'num' }>, 'value' | 'type'> {
  if (!/^0[xXbB]/.test(text) && /[.eEfF]/.test(text)) {
    return { value: Math.fround(Number(text.replace(/[fF]$/, ''))), type: 'float' };
  }
  const suffix = /[uUlL]+$/.exec(text)?.[0].toLowerCase() ?? '';
  const value = Number(text.slice(0, text.length - suffix.length));
  if (suffix.includes('u')) return { value, type: 'ulong' };
  return suffix ? { value, type: 'long' } : { value };
}

export function parseSketch(source: string): Sketch {
  const { tokens: raw, defines } = tokenize(source);
  const tokens = expandDefines(raw, defines);
  const eof: Token = { kind: 'eof', text: 'fim do código', line: raw.at(-1)?.line ?? 1 };
  let pos = 0;
  const objects = new Map<string, LibraryObject>();
  /** Colunas das tabelas: mapa[linha][coluna] vira uma lista só. */
  const columns = new Map<string, Expr>();

  const peek = (ahead = 0): Token => tokens[pos + ahead] ?? eof;
  const next = (): Token => tokens[pos++] ?? eof;
  const isOp = (text: string, ahead = 0) => peek(ahead).kind === 'op' && peek(ahead).text === text;
  const accept = (text: string): boolean => {
    if (!isOp(text)) return false;
    pos++;
    return true;
  };
  const expect = (text: string): void => {
    if (accept(text)) return;
    // Falta de ";" quase sempre é na linha anterior, não onde o próximo comando começa.
    const line = text === ';' && pos > 0 ? tokens[pos - 1].line : peek().line;
    throw new SketchError(`faltou "${text}" antes de "${peek().text}".`, line);
  };
  const identifier = (): Token => {
    const t = next();
    if (t.kind !== 'id') throw new SketchError(`esperava um nome, mas encontrei "${t.text}".`, t.line);
    return t;
  };
  const rejectUnsupported = () => {
    const t = peek();
    if (t.kind === 'id' && Object.hasOwn(UNSUPPORTED, t.text)) {
      throw new SketchError(UNSUPPORTED[t.text], t.line);
    }
  };

  /** Há um tipo aqui? ("unsigned" sozinho vale como "unsigned int") */
  const atType = () => {
    const t = peek();
    return t.kind === 'id' && (t.text === 'unsigned' || Object.hasOwn(TYPES, t.text));
  };
  const typeWords = (): VarType => {
    const unsigned = peek().text === 'unsigned';
    if (unsigned) {
      pos++;
      if (!atType()) return 'uint';
    }
    const t = identifier();
    if (!Object.hasOwn(TYPES, t.text)) throw new SketchError(`não conheço o tipo "${t.text}".`, t.line);
    const type = TYPES[t.text];
    if (type === 'long' && peek().text === 'int') pos++;
    if (!unsigned) return type;
    if (type === 'char') return 'byte';
    return type === 'int' ? 'uint' : type === 'long' ? 'ulong' : type;
  };

  const args = (): Expr[] => {
    const list: Expr[] = [];
    expect('(');
    if (accept(')')) return list;
    do {
      // DateTime(ano, mês, dia...) e makeKeymap(teclas) só embrulham os valores
      if (peek().kind === 'id' && ['DateTime', 'makeKeymap'].includes(peek().text) && isOp('(', 1)) {
        pos++;
        const inner = args();
        list.push(...(inner[0]?.kind === 'str' ? [{ kind: 'num' as const, value: 0, line: inner[0].line }] : inner));
      } else list.push(expression());
    } while (accept(','));
    expect(')');
    return list;
  };

  /** Um valor e os métodos chamados nele: Serial.readString().toInt() */
  const primary = (): Expr => {
    let e = single();
    while (isOp('.') && peek(1).kind === 'id') {
      const { line } = next();
      e = { kind: 'method', object: '', on: e, name: identifier().text, args: args(), line };
    }
    return e;
  };

  /** Funções de bits do Arduino, escritas com os operadores. */
  const bitCall = ({ text: name, line }: Token, list: Expr[]): Expr | null => {
    const number = (value: number, type?: 'ulong'): Expr => ({ kind: 'num', value, type, line });
    const join = (op: BinaryOp, left: Expr, right: Expr): Expr => ({ kind: 'binary', op, left, right, line });
    const [x, n] = list;
    if (name === 'bitRead' && list.length === 2) return join('&', join('>>', x, n), number(1));
    if (name === 'bit' && list.length === 1) return join('<<', number(1, 'ulong'), x);
    if (name === 'lowByte' && list.length === 1) return join('&', x, number(255));
    if (name === 'highByte' && list.length === 1) return join('&', join('>>', x, number(8)), number(255));
    return null;
  };

  /** objeto.metodo(x), relogio.now().hour(), leitura.acceleration.x e cartao.uid.uidByte[i] */
  const member = ({ text: object, line }: Token): Expr => {
    let name = '';
    let list: Expr[] = [];
    while (accept('.')) {
      name += (name && '.') + identifier().text;
      if (isOp('(')) list = args();
      else if (accept('[')) {
        list = [expression()];
        expect(']');
      }
    }
    return { kind: 'method', object, name, args: list, line };
  };

  const single = (): Expr => {
    rejectUnsupported();
    const t = next();
    const { line } = t;
    if (t.kind === 'num') return { kind: 'num', ...numberLiteral(t.text), line };
    if (t.kind === 'str') {
      let value = unescape(t.text);
      // Dois textos seguidos são um só
      while (peek().kind === 'str') value += unescape(next().text);
      return { kind: 'str', value, line };
    }
    if (t.kind === 'chr') {
      const code = unescape(t.text).charCodeAt(0);
      if (code > 255) throw new SketchError(`o símbolo '${t.text}' não cabe em um char.`, line);
      return { kind: 'num', value: (code << 24) >> 24, char: true, line };
    }
    if (t.kind === 'op' && t.text === '(') {
      if (atType()) {
        const type = typeWords();
        expect(')');
        if (type === 'string') return { kind: 'call', name: 'String', args: [primary()], line };
        return { kind: 'cast', type, arg: primary(), line };
      }
      const inner = expression();
      expect(')');
      return inner;
    }
    if (t.kind === 'op' && (t.text === '-' || t.text === '!' || t.text === '~')) {
      return { kind: 'unary', op: t.text, arg: primary(), line };
    }
    if (t.kind === 'op' && t.text === '+') return primary();
    if (t.kind === 'op' && t.text === '&') return { kind: 'ref', name: identifier().text, line };
    if (t.kind === 'id') {
      if (t.text === 'String') return { kind: 'call', name: 'String', args: args(), line };
      if (t.text === 'F' && isOp('(')) {
        const [text, ...rest] = args();
        if (text?.kind !== 'str' || rest.length) throw new SketchError('F() recebe um texto entre aspas.', line);
        return text;
      }
      if (Object.hasOwn(TYPES, t.text)) {
        expect('(');
        const arg = expression();
        expect(')');
        return { kind: 'cast', type: TYPES[t.text], arg, line };
      }
      if (isOp('(')) {
        const list = args();
        return bitCall(t, list) ?? { kind: 'call', name: t.text, args: list, line };
      }
      if (isOp('.') && (objects.has(t.text) || HOST_BUILTINS.includes(t.text))) return member(t);
      if (accept('.')) return { kind: 'method', object: t.text, name: identifier().text, args: args(), line };
      if (t.text === '__DATE__' || t.text === '__TIME__') return { kind: 'str', value: t.text, line };
      if (accept('[')) {
        let index = expression();
        expect(']');
        const width = columns.get(t.text);
        if (width && accept('[')) {
          index = { kind: 'binary', op: '+', left: { kind: 'binary', op: '*', left: index, right: width, line }, right: expression(), line };
          expect(']');
        }
        return { kind: 'index', name: t.text, index, line };
      }
      return { kind: 'var', name: t.text, line };
    }
    throw new SketchError(`não esperava "${t.text}" aqui.`, line);
  };

  const binary = (minPrecedence: number): Expr => {
    let left = primary();
    for (;;) {
      const t = peek();
      const precedence = t.kind === 'op' ? PRECEDENCE[t.text] : undefined;
      if (precedence === undefined || precedence < minPrecedence) return left;
      pos++;
      const right = binary(precedence + 1);
      left = { kind: 'binary', op: t.text as BinaryOp, left, right, line: t.line };
    }
  };

  function expression(): Expr {
    const cond = binary(1);
    if (!accept('?')) return cond;
    const then = expression();
    expect(':');
    return { kind: 'ternary', cond, then, else: expression(), line: cond.line };
  }

  const startsDeclaration = () => {
    rejectUnsupported();
    // int(x) é conversão, não declaração
    return ['const', 'static', 'volatile'].includes(peek().text) || (atType() && !isOp('(', 1));
  };

  interface Declared {
    type: VarType;
    isConst: boolean;
    isStatic: boolean;
  }
  const typeName = (): Declared => {
    const words = new Set<string>();
    while (['const', 'static', 'volatile'].includes(peek().text)) words.add(next().text);
    rejectUnsupported();
    const type = typeWords();
    if (peek().text === 'const') pos++;
    const isStatic = words.has('static') && depth > 0;
    if (accept('*')) {
      if (type !== 'char') throw new SketchError('ponteiros (*) só funcionam com char, para guardar texto.', peek().line);
      // O texto é fixo, mas o ponteiro pode passar a apontar para outro
      return { type: 'string', isConst: false, isStatic };
    }
    return { type, isConst: words.has('const'), isStatic };
  };

  /** Continua uma declaração depois do tipo e consome o ";" final. */
  const declarators = ({ type, isConst, isStatic }: Declared): VarDecl[] => {
    const vars: VarDecl[] = [];
    do {
      if (type === 'string') accept('*');
      const { text: name, line } = identifier();
      let array: VarDecl['array'] = null;
      let init: Expr | null = null;
      if (accept('[')) {
        let size = isOp(']') ? null : expression();
        expect(']');
        if (accept('[')) {
          const width = expression();
          expect(']');
          columns.set(name, width);
          if (size) size = { kind: 'binary', op: '*', left: size, right: width, line };
        }
        const values: Expr[] = [];
        if (accept('=')) {
          if (peek().kind === 'str' && type === 'char') {
            const { line: at } = peek();
            const text = single() as Extract<Expr, { kind: 'str' }>;
            for (const c of [...text.value, '\0']) values.push({ kind: 'num', value: (c.charCodeAt(0) << 24) >> 24, line: at });
            array = { size, init: values };
            vars.push({ name, type, isConst, isStatic, init, array, line });
            continue;
          }
          expect('{');
          const rows = columns.has(name);
          while (!isOp('}')) {
            if (rows && accept('{')) {
              while (!isOp('}')) {
                values.push(expression());
                if (!accept(',')) break;
              }
              expect('}');
            } else values.push(expression());
            if (!accept(',')) break;
          }
          expect('}');
        }
        array = { size, init: values };
      } else if (accept('=')) {
        init = expression();
      }
      vars.push({ name, type, isConst, isStatic, init, array, line });
    } while (accept(','));
    expect(';');
    return vars;
  };

  /** Atribuição, ++/-- ou chamada, sem o ";" final (serve também ao passo do for). */
  const simple = (): Stmt => {
    const { line } = peek();
    const asTarget = (e: Expr) => {
      if (e.kind === 'var' || e.kind === 'index') return e;
      throw new SketchError('só dá para guardar valor em uma variável.', line);
    };
    const one: Expr = { kind: 'num', value: 1, line };
    for (const op of ['+', '-'] as const) {
      if (accept(op + op)) return { kind: 'assign', target: asTarget(primary()), op, value: one, line };
    }
    const expr = expression();
    for (const op of ['+', '-'] as const) {
      if (accept(op + op)) return { kind: 'assign', target: asTarget(expr), op, value: one, line };
    }
    for (const op of [null, '+', '-', '*', '/', '%', '&', '|', '^', '<<', '>>'] as const) {
      if (accept(`${op ?? ''}=`)) {
        return { kind: 'assign', target: asTarget(expr), op, value: expression(), line };
      }
    }
    if (expr.kind === 'call' && ['bitSet', 'bitClear', 'bitWrite'].includes(expr.name)) {
      const [x, n, on] = expr.args;
      if (expr.args.length !== (expr.name === 'bitWrite' ? 3 : 2)) throw new SketchError(`${expr.name}() recebeu valores de mais ou de menos.`, line);
      const target = asTarget(x);
      const mask: Expr = { kind: 'binary', op: '<<', left: { ...one, type: 'ulong' }, right: n, line };
      const set: Expr = { kind: 'binary', op: '|', left: target, right: mask, line };
      const clear: Expr = { kind: 'binary', op: '&', left: target, right: { kind: 'unary', op: '~', arg: mask, line }, line };
      const value: Expr = expr.name === 'bitSet' ? set : expr.name === 'bitClear' ? clear : { kind: 'ternary', cond: on, then: set, else: clear, line };
      return { kind: 'assign', target, op: null, value, line };
    }
    if (expr.kind !== 'call' && expr.kind !== 'method') {
      throw new SketchError('este comando não faz nada. Faltou "=" ou "()"?', line);
    }
    return { kind: 'expr', expr, line };
  };

  let depth = 0;
  const block = (): Stmt[] => {
    const body: Stmt[] = [];
    const open = peek().line;
    expect('{');
    depth++;
    while (!accept('}')) {
      if (peek().kind === 'eof') throw new SketchError('esta chave "{" não foi fechada com "}".', open);
      body.push(statement());
    }
    depth--;
    return body;
  };

  function switchStatement(): Stmt {
    const { line } = next();
    expect('(');
    const value = expression();
    expect(')');
    expect('{');
    depth++;
    const cases: Extract<Stmt, { kind: 'switch' }>['cases'] = [];
    while (!accept('}')) {
      const t = next();
      if (t.text === 'case') cases.push({ match: expression(), body: [] });
      else if (t.text === 'default') cases.push({ match: null, body: [] });
      else throw new SketchError(`esperava "case" ou "default", mas encontrei "${t.text}".`, t.line);
      expect(':');
      while (!isOp('}') && peek().text !== 'case' && peek().text !== 'default') {
        if (peek().kind === 'eof') throw new SketchError('este switch não foi fechado com "}".', line);
        cases[cases.length - 1].body.push(statement());
      }
    }
    depth--;
    return { kind: 'switch', value, cases, line };
  }

  /** DHT sensor(2, DHT22); ou DHT sensor = DHT(2, DHT22); ou DateTime agora = relogio.now(); */
  const atObject = () => peek().kind === 'id' && !HOST_BUILTINS.includes(peek().text) && hostClass(peek().text) !== undefined && peek(1).kind === 'id';
  const objectDeclaration = (): Stmt => {
    const { text: cls, line } = next();
    const body: Stmt[] = [];
    do {
      const name = identifier();
      if (objects.has(name.text) && objects.get(name.text)!.cls !== cls) throw new SketchError(`"${name.text}" já foi declarado.`, name.line);
      const object: LibraryObject = { name: name.text, cls, args: [], line };
      objects.set(name.text, object);
      if (isOp('(')) object.args = args();
      else if (accept('=')) {
        if (peek().text === cls) {
          pos++;
          object.args = args();
        } else {
          const from = expression();
          if (from.kind !== 'method' || from.name !== 'now') throw new SketchError(`comece "${name.text}" com ${cls}(...).`, line);
          body.push({ kind: 'expr', expr: { ...from, args: [{ kind: 'ref', name: name.text, line }] }, line });
        }
      }
    } while (accept(','));
    expect(';');
    return { kind: 'block', body, line };
  };

  function statement(): Stmt {
    if (atObject()) return objectDeclaration();
    const t = peek();
    const { line } = t;
    if (isOp('{')) return { kind: 'block', body: block(), line };
    if (accept(';')) return { kind: 'block', body: [], line };
    if (startsDeclaration()) {
      return { kind: 'decl', vars: declarators(typeName()), line };
    }
    if (t.kind === 'id') {
      switch (t.text) {
        case 'if': {
          pos++;
          expect('(');
          const cond = expression();
          expect(')');
          const then = statement();
          if (peek().text !== 'else') return { kind: 'if', cond, then, else: null, line };
          pos++;
          return { kind: 'if', cond, then, else: statement(), line };
        }
        case 'while': {
          pos++;
          expect('(');
          const cond = expression();
          expect(')');
          return { kind: 'loop', init: null, cond, step: null, body: statement(), line };
        }
        case 'do': {
          pos++;
          const body = statement();
          if (next().text !== 'while') throw new SketchError('faltou o while depois do do { }.', line);
          expect('(');
          const cond = expression();
          expect(')');
          expect(';');
          return { kind: 'loop', init: null, cond, step: null, body, testAfter: true, line };
        }
        case 'switch':
          return switchStatement();
        case 'for': {
          pos++;
          expect('(');
          let init: Stmt | null = null;
          if (startsDeclaration()) {
            init = { kind: 'decl', vars: declarators(typeName()), line };
          } else if (!accept(';')) {
            init = simple();
            expect(';');
          }
          const cond = isOp(';') ? null : expression();
          expect(';');
          const step = isOp(')') ? null : simple();
          expect(')');
          return { kind: 'loop', init, cond, step, body: statement(), line };
        }
        case 'break':
        case 'continue':
          pos++;
          expect(';');
          return { kind: t.text, line };
        case 'return': {
          pos++;
          const value = isOp(';') ? null : expression();
          expect(';');
          return { kind: 'return', value, line };
        }
      }
    }
    const s = simple();
    expect(';');
    return s;
  }

  const sketch: Sketch = { globals: [], functions: [], servos: new Set(), objects: [] };

  const functionRest = (name: Token, returns: VarType | null): FunctionDecl => {
    const params: FunctionDecl['params'] = [];
    expect('(');
    if (peek().text === 'void') pos++;
    while (!accept(')')) {
      const { type, isConst } = typeName();
      if (accept('&') && !isConst) {
        throw new SketchError('parâmetro com & ainda não muda a variável de fora. Devolva o valor com return, ou use const.', name.line);
      }
      params.push({ name: identifier().text, type });
      if (!isOp(')')) expect(',');
    }
    return { name: name.text, returns, params, body: block(), line: name.line };
  };

  while (peek().kind !== 'eof') {
    if (accept(';')) continue;
    const t = peek();
    if (t.text === 'Servo') {
      pos++;
      do sketch.servos.add(identifier().text);
      while (accept(','));
      expect(';');
    } else if (atObject()) {
      const { line } = t;
      const made = objectDeclaration();
      if (made.kind === 'block' && made.body.length > 0) throw new SketchError('leia a hora dentro de uma função.', line);
    } else if (t.text === 'void') {
      pos++;
      sketch.functions.push(functionRest(identifier(), null));
    } else if (startsDeclaration()) {
      const declared = typeName();
      if (isOp('(', 1)) sketch.functions.push(functionRest(identifier(), declared.type));
      else sketch.globals.push(...declarators(declared));
    } else {
      throw new SketchError(`não esperava "${t.text}" fora de uma função.`, t.line);
    }
  }
  sketch.objects = [...objects.values()];
  return sketch;
}
