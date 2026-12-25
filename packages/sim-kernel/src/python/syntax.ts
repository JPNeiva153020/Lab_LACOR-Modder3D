/** Lê um subconjunto do Python e devolve a árvore do programa. Não usa eval nem gera JavaScript. */

export class PyError extends Error {
  constructor(
    message: string,
    /** Linha do código do aluno, a partir de 1. */
    public line: number | null = null,
  ) {
    super(message);
  }
}

export type FPart = string | { expr: Expr; spec: string };
export type Expr = { line: number } & (
  | { kind: 'int' | 'float'; value: number }
  | { kind: 'str'; value: string }
  | { kind: 'fstr'; parts: FPart[] }
  | { kind: 'const'; value: boolean | null }
  | { kind: 'name'; name: string }
  | { kind: 'list' | 'tuple'; items: Expr[] }
  | { kind: 'dict'; entries: Array<[Expr, Expr]> }
  | { kind: 'comp'; item: Expr; target: Expr; iter: Expr; conditions: Expr[] }
  | { kind: 'unary'; op: string; value: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr }
  | { kind: 'logic'; op: 'and' | 'or'; left: Expr; right: Expr }
  | { kind: 'compare'; first: Expr; rest: Array<{ op: string; value: Expr }> }
  | { kind: 'cond'; test: Expr; yes: Expr; no: Expr }
  | { kind: 'lambda'; params: Param[]; body: Expr }
  | { kind: 'call'; fn: Expr; args: Expr[]; kwargs: Array<[string, Expr]> }
  | { kind: 'attr'; value: Expr; name: string }
  | { kind: 'index'; value: Expr; index: Expr }
  | { kind: 'slice'; value: Expr; from: Expr | null; to: Expr | null; step: Expr | null }
);

export interface Param {
  name: string;
  fallback: Expr | null;
}

export type Stmt = { line: number } & (
  | { kind: 'expr'; value: Expr }
  | { kind: 'assign'; targets: Expr[]; value: Expr }
  | { kind: 'augment'; target: Expr; op: string; value: Expr }
  | { kind: 'if'; test: Expr; body: Stmt[]; orelse: Stmt[] }
  | { kind: 'while'; test: Expr; body: Stmt[]; orelse: Stmt[] }
  | { kind: 'for'; target: Expr; iter: Expr; body: Stmt[]; orelse: Stmt[] }
  | { kind: 'def'; name: string; params: Param[]; body: Stmt[]; locals: Set<string> }
  | { kind: 'return'; value: Expr | null }
  | { kind: 'break' | 'continue' | 'pass' }
  | { kind: 'global'; names: string[] }
  | { kind: 'import'; module: string; alias: string }
  | { kind: 'from'; module: string; names: Array<[string, string]> }
);

export const MAX_SOURCE_CHARS = 50_000;
/** Parênteses e blocos um dentro do outro. */
const MAX_NESTING = 40;

type Token =
  | { type: 'name' | 'op'; text: string; line: number }
  | { type: 'num'; text: string; line: number }
  | { type: 'str'; text: string; format: boolean; line: number }
  | { type: 'newline' | 'indent' | 'dedent' | 'end'; text: string; line: number };

const OPERATOR = /\*\*=|\/\/=|<<=|>>=|\*\*|\/\/|<<|>>|<=|>=|==|!=|->|:=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[-+*/%=<>()[\]{},:.;&|^~@]/y;
const NUMBER = /0[xX][\da-fA-F]+|0[bB][01]+|(?:\d[\d_]*)?\.\d+(?:[eE][-+]?\d+)?|\d[\d_]*\.?(?:[eE][-+]?\d+)?/y;
const NAME = /[\p{L}_][\p{L}\p{N}_]*/uy;
const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', '0': '\0' };

export function tokenize(source: string, firstLine = 1): Token[] {
  if (source.length > MAX_SOURCE_CHARS) throw new PyError('O programa é grande demais.');
  const text = source.replace(/\r\n?/g, '\n');
  const tokens: Token[] = [];
  const indents = [0];
  let line = firstLine;
  let at = 0;
  let depth = 0;
  let fresh = true;
  const match = (pattern: RegExp) => {
    pattern.lastIndex = at;
    return pattern.exec(text)?.[0] ?? null;
  };

  while (at < text.length) {
    if (fresh && depth === 0) {
      const space = /[ \t]*/y;
      const lead = match(space) ?? '';
      const next = text[at + lead.length];
      if (next === '\n' || next === '#' || next === undefined) {
        // Linha vazia ou só com comentário não mexe no recuo
        at += lead.length;
        while (at < text.length && text[at] !== '\n') at++;
        if (at < text.length) at++;
        line++;
        continue;
      }
      if (lead.includes('\t') && lead.includes(' ')) {
        throw new PyError('Esta linha mistura tabulação e espaços no começo. Use só espaços.', line);
      }
      const width = lead.length * (lead.includes('\t') ? 4 : 1);
      at += lead.length;
      if (width > indents[indents.length - 1]) {
        indents.push(width);
        if (indents.length > MAX_NESTING) throw new PyError('Há blocos demais um dentro do outro.', line);
        tokens.push({ type: 'indent', text: '', line });
      }
      while (width < indents[indents.length - 1]) {
        indents.pop();
        tokens.push({ type: 'dedent', text: '', line });
      }
      if (width !== indents[indents.length - 1]) {
        throw new PyError('O recuo desta linha não combina com o das linhas de cima.', line);
      }
      fresh = false;
    }
    const char = text[at];
    if (char === '\n') {
      if (depth === 0) {
        tokens.push({ type: 'newline', text: '', line });
        fresh = true;
      }
      line++;
      at++;
    } else if (char === ' ' || char === '\t') {
      at++;
    } else if (char === '#') {
      while (at < text.length && text[at] !== '\n') at++;
    } else if (char === '\\' && text[at + 1] === '\n') {
      at += 2;
      line++;
    } else if (/["']/.test(char) || /^(f|r|b|fr|rf)["']/i.test(text.slice(at, at + 3))) {
      const prefix = /^[a-z]*/i.exec(text.slice(at, at + 2))![0].toLowerCase();
      if (prefix.includes('b')) throw new PyError('Texto com b na frente (bytes) ainda não é aceito.', line);
      at += prefix.length;
      const quote = text[at];
      const triple = text.startsWith(quote.repeat(3), at);
      const close = triple ? quote.repeat(3) : quote;
      const start = line;
      at += close.length;
      let value = '';
      while (!text.startsWith(close, at)) {
        if (at >= text.length || (text[at] === '\n' && !triple)) {
          throw new PyError(`Falta fechar o texto com ${close}.`, start);
        }
        if (text[at] === '\\' && !prefix.includes('r')) {
          const next = text[at + 1];
          if (next === '\n') line++;
          else value += ESCAPES[next] ?? `\\${next ?? ''}`;
          at += 2;
        } else {
          if (text[at] === '\n') line++;
          value += text[at++];
        }
      }
      at += close.length;
      tokens.push({ type: 'str', text: value, format: prefix.includes('f'), line: start });
    } else {
      const name = match(NAME);
      const number = name ? null : match(NUMBER);
      const op = name || number ? null : match(OPERATOR);
      const found = name ?? number ?? op;
      if (!found) throw new PyError(`Não entendi o símbolo “${char}”.`, line);
      if (number && /[\p{L}_]/u.test(text[at + number.length] ?? '')) {
        throw new PyError('Um nome não pode começar com número.', line);
      }
      if (op && '([{'.includes(op) && ++depth > MAX_NESTING) throw new PyError('Há parênteses demais um dentro do outro.', line);
      if (op && ')]}'.includes(op) && --depth < 0) throw new PyError(`Sobrou um “${op}” nesta linha.`, line);
      tokens.push({ type: name ? 'name' : number ? 'num' : 'op', text: found, line });
      at += found.length;
    }
  }
  if (depth > 0) throw new PyError('Falta fechar um parêntese, colchete ou chave.', line);
  if (!fresh) tokens.push({ type: 'newline', text: '', line });
  while (indents.length > 1) {
    indents.pop();
    tokens.push({ type: 'dedent', text: '', line });
  }
  tokens.push({ type: 'end', text: '', line });
  return tokens;
}

const KEYWORDS = new Set(
  'and or not in is if elif else while for def return break continue pass global import from as lambda True False None class try except finally raise with yield async await del assert nonlocal'.split(' '),
);
const NOT_YET: Record<string, string> = {
  class: 'Classes ainda não são aceitas aqui. Use funções com def.',
  try: 'try e except ainda não são aceitos aqui.',
  with: 'with ainda não é aceito aqui.',
  yield: 'yield ainda não é aceito aqui.',
  async: 'async ainda não é aceito aqui. Os comandos já esperam sozinhos.',
  await: 'await não é preciso aqui: os comandos já esperam sozinhos.',
  del: 'del ainda não é aceito aqui.',
  assert: 'assert ainda não é aceito aqui.',
  raise: 'raise ainda não é aceito aqui.',
  nonlocal: 'nonlocal ainda não é aceito aqui. Use global.',
  except: 'try e except ainda não são aceitos aqui.',
  finally: 'try e except ainda não são aceitos aqui.',
};
const AUGMENTED = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '**=', '&=', '|=', '^=', '<<=', '>>=']);
const COMPARISONS = new Set(['<', '>', '<=', '>=', '==', '!=']);
/** Do que liga menos para o que liga mais. */
const BINARY = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%']];

class Parser {
  private at = 0;
  private nesting = 0;
  private inFunction = 0;
  private inLoop = 0;
  constructor(private readonly tokens: Token[]) {}

  program(): Stmt[] {
    const body: Stmt[] = [];
    while (this.peek.type !== 'end') body.push(...this.statement());
    return body;
  }

  /** Uma expressão sozinha, como dentro das chaves de um f-string. */
  single(): Expr {
    const expr = this.exprList();
    if (this.peek.type === 'newline') this.at++;
    if (this.peek.type !== 'end') throw this.unexpected();
    return expr;
  }


  private get peek(): Token {
    return this.tokens[this.at];
  }
  private type(): Token['type'] {
    return this.peek.type;
  }
  private is(text: string): boolean {
    return (this.peek.type === 'op' || this.peek.type === 'name') && this.peek.text === text;
  }
  private take(text: string): boolean {
    if (!this.is(text)) return false;
    this.at++;
    return true;
  }
  private expect(text: string, message?: string): void {
    if (!this.take(text)) throw message ? new PyError(message, this.peek.line) : this.unexpected(`Esperava “${text}”`);
  }
  private unexpected(lead = 'Não entendi esta parte'): PyError {
    const { type, text, line } = this.peek;
    if (type === 'name' && NOT_YET[text]) return new PyError(NOT_YET[text], line);
    if (type === 'indent') return new PyError('Esta linha tem espaços a mais no começo.', line);
    const what = type === 'newline' || type === 'end' ? 'a linha acabou antes' : type === 'dedent' ? 'o bloco acabou antes' : `encontrei “${text.slice(0, 20)}”`;
    return new PyError(`${lead}: ${what}.`, line);
  }
  private name(): string {
    const token = this.peek;
    if (token.type !== 'name' || KEYWORDS.has(token.text)) throw this.unexpected('Esperava um nome');
    this.at++;
    return token.text;
  }

  private block(owner: string): Stmt[] {
    this.expect(':', `Falta “:” no fim do ${owner}.`);
    if (this.peek.type !== 'newline') return this.simpleLine();
    this.at++;
    if (this.type() !== 'indent') {
      throw new PyError(`O que fica dentro do ${owner} precisa de 4 espaços no começo da linha.`, this.peek.line);
    }
    this.at++;
    const body: Stmt[] = [];
    while (this.type() !== 'dedent') {
      if (this.type() === 'end') break;
      body.push(...this.statement());
    }
    if (this.type() === 'dedent') this.at++;
    return body;
  }

  private statement(): Stmt[] {
    const { line } = this.peek;
    if (this.take('if')) return [this.ifRest(line)];
    if (this.take('while')) {
      const test = this.expr();
      return [{ kind: 'while', line, test, body: this.loop('while'), orelse: this.elseBlock() }];
    }
    if (this.take('for')) {
      const target = this.targetList();
      this.expect('in');
      const iter = this.exprList();
      return [{ kind: 'for', line, target, iter, body: this.loop('for'), orelse: this.elseBlock() }];
    }
    if (this.take('def')) {
      const name = this.name();
      this.expect('(');
      const params = this.params(')');
      this.expect(')');
      if (this.take('->')) this.expr();
      const loops = this.inLoop;
      this.inLoop = 0;
      this.inFunction++;
      const body = this.block('def');
      this.inFunction--;
      this.inLoop = loops;
      return [{ kind: 'def', line, name, params, body, locals: localNames(params, body) }];
    }
    return this.simpleLine();
  }

  private ifRest(line: number): Stmt {
    const test = this.expr();
    if (this.is('=')) throw new PyError('Para comparar, use == em vez de =.', line);
    const body = this.block('if');
    const next = this.peek.line;
    const orelse = this.take('elif') ? [this.ifRest(next)] : this.elseBlock();
    return { kind: 'if', line, test, body, orelse };
  }
  private elseBlock(): Stmt[] {
    return this.take('else') ? this.block('else') : [];
  }
  private loop(owner: string): Stmt[] {
    this.inLoop++;
    const body = this.block(owner);
    this.inLoop--;
    return body;
  }

  private simpleLine(): Stmt[] {
    const out: Stmt[] = [];
    do {
      if (this.peek.type === 'newline') break;
      out.push(this.simple());
    } while (this.take(';'));
    if (this.peek.type !== 'newline') throw this.unexpected();
    this.at++;
    return out;
  }

  private simple(): Stmt {
    const { line } = this.peek;
    if (this.take('pass')) return { kind: 'pass', line };
    for (const kind of ['break', 'continue'] as const) {
      if (!this.take(kind)) continue;
      if (this.inLoop === 0) throw new PyError(`${kind} só funciona dentro de while ou for.`, line);
      return { kind, line };
    }
    if (this.take('return')) {
      if (this.inFunction === 0) throw new PyError('return só funciona dentro de uma função.', line);
      return { kind: 'return', line, value: this.peek.type === 'newline' || this.is(';') ? null : this.exprList() };
    }
    if (this.take('global')) {
      const names = [this.name()];
      while (this.take(',')) names.push(this.name());
      return { kind: 'global', line, names };
    }
    if (this.take('import')) {
      const module = this.dotted();
      return { kind: 'import', line, module, alias: this.take('as') ? this.name() : module };
    }
    if (this.take('from')) {
      const module = this.dotted();
      this.expect('import');
      if (this.take('*')) return { kind: 'from', line, module, names: [['*', '*']] };
      const group = this.take('(');
      const names: Array<[string, string]> = [];
      do {
        if (group && this.is(')')) break;
        const name = this.name();
        names.push([name, this.take('as') ? this.name() : name]);
      } while (this.take(','));
      if (group) this.expect(')');
      return { kind: 'from', line, module, names };
    }
    const first = this.exprList();
    if (this.peek.type === 'op' && AUGMENTED.has(this.peek.text)) {
      const op = this.peek.text.slice(0, -1);
      this.at++;
      if (first.kind === 'tuple' || first.kind === 'list') throw new PyError('Só dá para somar em uma variável por vez.', line);
      return { kind: 'augment', line, target: this.asTarget(first), op, value: this.exprList() };
    }
    // Tipo anotado (velocidade: int = 200) é aceito e ignorado
    if (first.kind === 'name' && this.take(':')) this.expr();
    if (!this.is('=')) return { kind: 'expr', line, value: first };
    const chain = [first];
    while (this.take('=')) chain.push(this.exprList());
    const value = chain.pop()!;
    return { kind: 'assign', line, targets: chain.map((t) => this.asTarget(t)), value };
  }

  private dotted(): string {
    let text = this.name();
    while (this.take('.')) text += `.${this.name()}`;
    return text;
  }
  private asTarget(expr: Expr): Expr {
    if (expr.kind === 'tuple' || expr.kind === 'list') expr.items.forEach((item) => this.asTarget(item));
    else if (!['name', 'attr', 'index'].includes(expr.kind)) {
      throw new PyError('O lado esquerdo do = precisa ser uma variável.', expr.line);
    }
    return expr;
  }
  private targetList(): Expr {
    const { line } = this.peek;
    const items = [this.asTarget(this.postfix())];
    let tuple = false;
    while (this.take(',')) {
      tuple = true;
      if (this.is('in')) break;
      items.push(this.asTarget(this.postfix()));
    }
    return tuple ? { kind: 'tuple', line, items } : items[0];
  }
  private params(end: string): Param[] {
    const out: Param[] = [];
    while (!this.is(end)) {
      if (this.is('*') || this.is('**')) throw new PyError('*args e **kwargs ainda não são aceitos aqui.', this.peek.line);
      const name = this.name();
      if (out.some((p) => p.name === name)) throw new PyError(`O parâmetro ${name} aparece duas vezes.`, this.peek.line);
      if (end === ')' && this.take(':')) this.expr();
      const fallback = this.take('=') ? this.expr() : null;
      if (!fallback && out.at(-1)?.fallback) throw new PyError('Parâmetros com valor padrão ficam no fim.', this.peek.line);
      out.push({ name, fallback });
      if (!this.take(',')) break;
    }
    return out;
  }

  private exprList(): Expr {
    const { line } = this.peek;
    const first = this.expr();
    if (!this.is(',')) return first;
    const items = [first];
    while (this.take(',')) {
      if (this.peek.type === 'newline' || this.peek.type === 'end' || this.is('=') || this.is(')') || this.is(']')) break;
      items.push(this.expr());
    }
    return { kind: 'tuple', line, items };
  }

  private expr(): Expr {
    if (++this.nesting > MAX_NESTING) throw new PyError('Esta conta tem partes demais uma dentro da outra.', this.peek.line);
    try {
      const { line } = this.peek;
      if (this.take('lambda')) {
        const params = this.params(':');
        this.expect(':');
        return { kind: 'lambda', line, params, body: this.expr() };
      }
      const yes = this.or();
      if (!this.take('if')) return yes;
      const test = this.or();
      this.expect('else');
      return { kind: 'cond', line, test, yes, no: this.expr() };
    } finally {
      this.nesting--;
    }
  }
  private or(): Expr {
    let left = this.and();
    for (let { line } = this.peek; this.take('or'); { line } = this.peek) left = { kind: 'logic', op: 'or', line, left, right: this.and() };
    return left;
  }
  private and(): Expr {
    let left = this.not();
    for (let { line } = this.peek; this.take('and'); { line } = this.peek) left = { kind: 'logic', op: 'and', line, left, right: this.not() };
    return left;
  }
  private not(): Expr {
    const { line } = this.peek;
    let count = 0;
    while (this.take('not')) count++;
    let value = this.comparison();
    if (count > 0) value = { kind: 'unary', op: 'not', line, value };
    return count > 0 && count % 2 === 0 ? { kind: 'unary', op: 'not', line, value } : value;
  }
  private comparison(): Expr {
    const { line } = this.peek;
    const first = this.binary(0);
    const rest: Array<{ op: string; value: Expr }> = [];
    for (;;) {
      let op = '';
      if (this.peek.type === 'op' && COMPARISONS.has(this.peek.text)) {
        op = this.peek.text;
        this.at++;
      } else if (this.take('in')) op = 'in';
      else if (this.take('is')) op = this.take('not') ? 'is not' : 'is';
      else if (this.is('not') && this.tokens[this.at + 1].text === 'in') {
        this.at += 2;
        op = 'not in';
      } else break;
      rest.push({ op, value: this.binary(0) });
    }
    return rest.length > 0 ? { kind: 'compare', line, first, rest } : first;
  }
  private binary(level: number): Expr {
    if (level === BINARY.length) return this.unary();
    let left = this.binary(level + 1);
    while (this.peek.type === 'op' && BINARY[level].includes(this.peek.text)) {
      const { text: op, line } = this.peek;
      this.at++;
      left = { kind: 'binary', op, line, left, right: this.binary(level + 1) };
    }
    return left;
  }
  private unary(): Expr {
    const { type, text: op, line } = this.peek;
    if (type === 'op' && ['-', '+', '~'].includes(op)) {
      if (++this.nesting > MAX_NESTING) throw new PyError('Há sinais demais em seguida.', line);
      this.at++;
      const value = this.unary();
      this.nesting--;
      return { kind: 'unary', op, line, value };
    }
    const base = this.postfix();
    if (!this.take('**')) return base;
    if (++this.nesting > MAX_NESTING) throw new PyError('Há potências demais em seguida.', line);
    const right = this.unary();
    this.nesting--;
    return { kind: 'binary', op: '**', line, left: base, right };
  }

  private postfix(): Expr {
    let value = this.atom();
    for (;;) {
      const { line } = this.peek;
      if (this.take('.')) value = { kind: 'attr', line, value, name: this.name() };
      else if (this.take('(')) {
        const args: Expr[] = [];
        const kwargs: Array<[string, Expr]> = [];
        while (!this.is(')')) {
          if (this.is('*') || this.is('**')) throw new PyError('*args e **kwargs ainda não são aceitos aqui.', line);
          if (this.peek.type === 'name' && this.tokens[this.at + 1].text === '=' && this.tokens[this.at + 1].type === 'op') {
            const name = this.name();
            this.at++;
            kwargs.push([name, this.expr()]);
          } else {
            if (kwargs.length > 0) throw new PyError('Os valores com nome ficam depois dos valores sem nome.', line);
            const item = this.expr();
            args.push(this.is('for') ? this.comprehension(item, line) : item);
          }
          if (!this.take(',')) break;
        }
        this.expect(')');
        value = { kind: 'call', line, fn: value, args, kwargs };
      } else if (this.take('[')) value = this.subscript(value, line);
      else return value;
    }
  }
  private subscript(value: Expr, line: number): Expr {
    const from = this.is(':') ? null : this.exprList();
    if (!this.take(':')) {
      this.expect(']');
      return { kind: 'index', line, value, index: from! };
    }
    const to = this.is(':') || this.is(']') ? null : this.expr();
    const step = this.take(':') && !this.is(']') ? this.expr() : null;
    this.expect(']');
    return { kind: 'slice', line, value, from, to, step };
  }
  private comprehension(item: Expr, line: number): Expr {
    this.expect('for');
    const target = this.targetList();
    this.expect('in');
    const iter = this.or();
    const conditions: Expr[] = [];
    while (this.take('if')) conditions.push(this.or());
    if (this.is('for')) throw new PyError('Só um for por lista. Use um for comum para os outros.', line);
    return { kind: 'comp', line, item, target, iter, conditions };
  }

  private atom(): Expr {
    const token = this.peek;
    const { line } = token;
    if (token.type === 'num') {
      this.at++;
      const text = token.text.replaceAll('_', '');
      const value = Number(text);
      const float = /[.eE]/.test(text) && !/^0[xX]/.test(text);
      if (!Number.isFinite(value) || (!float && !Number.isSafeInteger(value))) throw new PyError('Número grande demais.', line);
      return { kind: float ? 'float' : 'int', line, value };
    }
    if (token.type === 'str') {
      const parts: FPart[] = [];
      for (let t = this.peek; t.type === 'str'; t = this.peek) {
        this.at++;
        parts.push(...(t.format ? this.formatParts(t.text, t.line) : [t.text]));
      }
      return parts.every((p) => typeof p === 'string')
        ? { kind: 'str', line, value: parts.join('') }
        : { kind: 'fstr', line, parts };
    }
    if (this.take('True')) return { kind: 'const', line, value: true };
    if (this.take('False')) return { kind: 'const', line, value: false };
    if (this.take('None')) return { kind: 'const', line, value: null };
    if (this.take('(')) {
      if (this.take(')')) return { kind: 'tuple', line, items: [] };
      const inner = this.exprList();
      const value = this.is('for') ? this.comprehension(inner, line) : inner;
      this.expect(')');
      return value;
    }
    if (this.take('[')) {
      const items: Expr[] = [];
      while (!this.is(']')) {
        items.push(this.expr());
        if (items.length === 1 && this.is('for')) {
          const comp = this.comprehension(items[0], line);
          this.expect(']');
          return comp;
        }
        if (!this.take(',')) break;
      }
      this.expect(']');
      return { kind: 'list', line, items };
    }
    if (this.take('{')) {
      const entries: Array<[Expr, Expr]> = [];
      while (!this.is('}')) {
        const key = this.expr();
        this.expect(':', 'Conjuntos com { } ainda não são aceitos. Use uma lista [ ] ou um dicionário {chave: valor}.');
        entries.push([key, this.expr()]);
        if (!this.take(',')) break;
      }
      this.expect('}');
      return { kind: 'dict', line, entries };
    }
    if (token.type === 'name' && !KEYWORDS.has(token.text)) {
      this.at++;
      return { kind: 'name', line, name: token.text };
    }
    throw this.unexpected();
  }

  private formatParts(text: string, line: number): FPart[] {
    const parts: FPart[] = [];
    let plain = '';
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if ((char === '{' || char === '}') && text[i + 1] === char) {
        plain += char;
        i++;
      } else if (char === '}') throw new PyError('Sobrou uma chave “}” no texto.', line);
      else if (char !== '{') plain += char;
      else {
        let depth = 0;
        let end = i + 1;
        let colon = -1;
        for (; end < text.length; end++) {
          const c = text[end];
          if ('([{'.includes(c)) depth++;
          else if (depth > 0 && ')]}'.includes(c)) depth--;
          else if (c === '}') break;
          else if (c === ':' && depth === 0 && colon < 0) colon = end;
        }
        if (end >= text.length) throw new PyError('Falta fechar uma chave “}” no texto.', line);
        const source = text.slice(i + 1, colon < 0 ? end : colon);
        if (!source.trim()) throw new PyError('Falta o valor entre as chaves do texto.', line);
        if (plain) parts.push(plain);
        plain = '';
        const inner = new Parser(tokenize(source.trim(), line));
        inner.nesting = this.nesting + 1;
        parts.push({ expr: inner.single(), spec: colon < 0 ? '' : text.slice(colon + 1, end) });
        i = end;
      }
    }
    if (plain) parts.push(plain);
    return parts;
  }
}

/** Nomes que pertencem à função: parâmetros e tudo que ela atribui sem global. */
function localNames(params: Param[], body: Stmt[]): Set<string> {
  const names = new Set(params.map((p) => p.name));
  const globals = new Set<string>();
  const target = (expr: Expr): void => {
    if (expr.kind === 'name') names.add(expr.name);
    else if (expr.kind === 'tuple' || expr.kind === 'list') expr.items.forEach(target);
  };
  const walk = (stmts: Stmt[]): void => {
    for (const s of stmts) {
      if (s.kind === 'assign') s.targets.forEach(target);
      else if (s.kind === 'augment') target(s.target);
      else if (s.kind === 'def') names.add(s.name);
      else if (s.kind === 'import') names.add(s.alias);
      else if (s.kind === 'from') s.names.forEach(([, alias]) => names.add(alias));
      else if (s.kind === 'global') s.names.forEach((n) => globals.add(n));
      if (s.kind === 'for') target(s.target);
      if (s.kind === 'if' || s.kind === 'while' || s.kind === 'for') {
        walk(s.body);
        walk(s.orelse);
      }
    }
  };
  walk(body);
  for (const name of globals) names.delete(name);
  return names;
}

export const parsePython = (source: string): Stmt[] => new Parser(tokenize(source)).program();
