/** Erro no código do aluno. A mensagem já sai pronta para a tela, com a linha. */
export class SketchError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(`Linha ${line}: ${message}`);
  }
}

export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '<' | '>' | '<=' | '>=' | '==' | '!=' | '&&' | '||';

export type Expr = { line: number } & (
  | { kind: 'num'; value: number; type?: 'long' | 'ulong' | 'float' }
  | { kind: 'str'; value: string }
  | { kind: 'var'; name: string }
  | { kind: 'index'; name: string; index: Expr }
  | { kind: 'call'; name: string; args: Expr[] }
  | { kind: 'method'; object: string; name: string; args: Expr[] }
  | { kind: 'cast'; type: VarType; arg: Expr }
  | { kind: 'unary'; op: '-' | '!'; arg: Expr }
  | { kind: 'binary'; op: BinaryOp; left: Expr; right: Expr }
  | { kind: 'ternary'; cond: Expr; then: Expr; else: Expr }
);

export type VarType = 'int' | 'byte' | 'bool' | 'uint' | 'long' | 'ulong' | 'float';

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
}

interface Token {
  kind: 'num' | 'str' | 'id' | 'op' | 'eof';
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
};

const UNSUPPORTED: Record<string, string> = {
  String: '"String" ainda não funciona aqui. Escreva o texto direto no Serial.print("...").',
  char: '"char" ainda não funciona aqui. Escreva o texto direto no Serial.print("...").',
  struct: '"struct" ainda não funciona aqui.',
};

function tokenize(source: string): { tokens: Token[]; defines: Map<string, Token[]> } {
  const defines = new Map<string, Token[]>();

  const scan = (text: string, firstLine: number): Token[] => {
    const out: Token[] = [];
    const re =
      /(\n)|([ \t\r]+)|(0[xX][0-9a-fA-F]+[uUlL]*|(?:\d+\.\d*|\.\d+)(?:[eE][-+]?\d+)?[fF]?|\d+[eE][-+]?\d+[fF]?|\d+[uUlL]*)|"((?:[^"\\\n]|\\.)*)"|([A-Za-z_]\w*)|(\+\+|--|\+=|-=|\*=|\/=|%=|<=|>=|==|!=|&&|\|\||[-+*/%<>=!?:;,.(){}[\]])/y;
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
    }
    return out;
  };

  // Troca comentários por espaços sem mexer na contagem de linhas nem no texto entre aspas.
  const clean = source.replace(/"(?:[^"\\\n]|\\.)*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) =>
    m[0] === '"' ? m : m.replace(/[^\n]/g, ' '),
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
  '==': 3,
  '!=': 3,
  '<': 4,
  '>': 4,
  '<=': 4,
  '>=': 4,
  '+': 5,
  '-': 5,
  '*': 6,
  '/': 6,
  '%': 6,
};

function numberLiteral(text: string): Pick<Extract<Expr, { kind: 'num' }>, 'value' | 'type'> {
  if (!/^0[xX]/.test(text) && /[.eEfF]/.test(text)) {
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
    return type === 'int' ? 'uint' : type === 'long' ? 'ulong' : type;
  };

  const args = (): Expr[] => {
    const list: Expr[] = [];
    expect('(');
    if (accept(')')) return list;
    do list.push(expression());
    while (accept(','));
    expect(')');
    return list;
  };

  const primary = (): Expr => {
    rejectUnsupported();
    const t = next();
    const { line } = t;
    if (t.kind === 'num') return { kind: 'num', ...numberLiteral(t.text), line };
    if (t.kind === 'str') {
      const value = t.text.replace(/\\(.)/g, (_, c: string) => ({ n: '\n', t: '\t', r: '\r' })[c] ?? c);
      return { kind: 'str', value, line };
    }
    if (t.kind === 'op' && t.text === '(') {
      if (atType()) {
        const type = typeWords();
        expect(')');
        return { kind: 'cast', type, arg: primary(), line };
      }
      const inner = expression();
      expect(')');
      return inner;
    }
    if (t.kind === 'op' && (t.text === '-' || t.text === '!')) {
      return { kind: 'unary', op: t.text, arg: primary(), line };
    }
    if (t.kind === 'op' && t.text === '+') return primary();
    if (t.kind === 'id') {
      if (Object.hasOwn(TYPES, t.text)) {
        expect('(');
        const arg = expression();
        expect(')');
        return { kind: 'cast', type: TYPES[t.text], arg, line };
      }
      if (isOp('(')) return { kind: 'call', name: t.text, args: args(), line };
      if (accept('.')) return { kind: 'method', object: t.text, name: identifier().text, args: args(), line };
      if (accept('[')) {
        const index = expression();
        expect(']');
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
    return { type: typeWords(), isConst: words.has('const'), isStatic: words.has('static') && depth > 0 };
  };

  /** Continua uma declaração depois do tipo e consome o ";" final. */
  const declarators = ({ type, isConst, isStatic }: Declared): VarDecl[] => {
    const vars: VarDecl[] = [];
    do {
      const { text: name, line } = identifier();
      let array: VarDecl['array'] = null;
      let init: Expr | null = null;
      if (accept('[')) {
        const size = isOp(']') ? null : expression();
        expect(']');
        const values: Expr[] = [];
        if (accept('=')) {
          expect('{');
          while (!isOp('}')) {
            values.push(expression());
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
    for (const op of [null, '+', '-', '*', '/', '%'] as const) {
      if (accept(`${op ?? ''}=`)) {
        return { kind: 'assign', target: asTarget(expr), op, value: expression(), line };
      }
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

  function statement(): Stmt {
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

  const sketch: Sketch = { globals: [], functions: [], servos: new Set() };

  const functionRest = (name: Token, returns: VarType | null): FunctionDecl => {
    const params: FunctionDecl['params'] = [];
    expect('(');
    if (peek().text === 'void') pos++;
    while (!accept(')')) {
      const { type } = typeName();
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
  return sketch;
}
