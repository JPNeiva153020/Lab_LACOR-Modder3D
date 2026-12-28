import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import { CodeError, compile } from './minic.js';

export type RunLang = 'python' | 'javascript' | 'c' | 'java' | 'sql';
export interface Job {
  lang: RunLang;
  code: string;
  /** Sem isto, roda o programa inteiro e mostra o que ele escreve. */
  call?: { fn: string; cases: unknown[][]; inPlace?: boolean };
  /** SQL: monta o banco antes da consulta. */
  setup?: string;
}
export interface Table {
  columns: string[];
  rows: unknown[][];
}
export interface Outcome {
  output: string;
  error?: { message: string; line?: number };
  results?: Array<{ value?: unknown; error?: string; line?: number }>;
  tables?: Table[];
}

interface Python {
  runPython: (code: string) => unknown;
}
interface Database {
  run: (sql: string) => void;
  exec: (sql: string) => Array<{ columns: string[]; values: unknown[][] }>;
  close: () => void;
}
/** Quem baixa cada linguagem; no navegador e nos testes o caminho é diferente. */
export interface Loaders {
  python: (print: (line: string) => void) => Promise<Python>;
  javascript: () => Promise<QuickJSWASMModule>;
  sql: () => Promise<new () => Database>;
}

const MAX_OUTPUT = 20_000;
const MARK = '\u0001resultado:';

const PY_ERRORS: Array<[RegExp, string]> = [
  [/IndentationError|unindent|unexpected indent/, 'O recuo das linhas está errado.'],
  [/SyntaxError/, 'O Python não entendeu a escrita. Confira dois pontos, parênteses e aspas.'],
  [/NameError: (?:local variable referenced before assignment|name '([^']+)')/, 'O nome "$1" não existe. Confira se foi escrito igual.'],
  [/ZeroDivisionError/, 'Divisão por zero.'],
  [/IndexError/, 'Índice fora da lista.'],
  [/KeyError/, 'Essa chave não existe no dicionário.'],
  [/RuntimeError: maximum recursion/, 'A função chamou a si mesma vezes demais. Confira o caso base.'],
  [/only slices with step=1/, 'Este Python não tem fatia com passo, como s[::-1]. Use reversed ou um laço.'],
  [/MemoryError/, 'O programa usou memória demais.'],
  [/TypeError/, 'Tipos que não combinam.'],
];
function pythonError(text: string): { message: string; line?: number } {
  const last = text.trim().split('\n').at(-1) ?? text;
  const line = [...text.matchAll(/File "<stdin>", line (\d+)/g)].at(-1)?.[1];
  const found = PY_ERRORS.find(([test]) => test.test(last));
  const name = found?.[0].exec(last)?.[1];
  const hint = !found ? '' : found[1].includes('$1') ? (name ? found[1].replace('$1', name) : 'Variável usada antes de receber valor.') : found[1];
  return { message: hint ? `${hint} (${last})` : last, ...(line && { line: Number(line) }) };
}

export function engine(load: Loaders) {
  let python: Promise<Python> | null = null;
  let js: Promise<QuickJSWASMModule> | null = null;
  let sql: Promise<new () => Database> | null = null;
  let lines: string[] = [];

  const runPython = async (job: Job): Promise<Outcome> => {
    python ??= load.python((line) => {
      lines.push(line);
      if (lines.length > 5000) lines.splice(0, lines.length - 5000);
    });
    const py = await python;
    lines = [];
    const text = () => lines.join('\n').slice(0, MAX_OUTPUT);
    // Cada execução começa sem as variáveis da anterior
    py.runPython("for _n in list(globals()):\n    if not _n.startswith('__'):\n        del globals()[_n]\n");
    try {
      py.runPython(job.code);
    } catch (e) {
      return { output: text(), error: pythonError(String((e as Error).message ?? e)) };
    }
    if (!job.call) return { output: text() };
    const { fn, cases } = job.call;
    const results: Outcome['results'] = [];
    for (const args of cases) {
      const before = lines.length;
      try {
        py.runPython(`import json as _j\n_r = ${fn}(*_j.loads(${JSON.stringify(JSON.stringify(args))}))\nprint(${JSON.stringify(MARK)} + _j.dumps(list(_r) if isinstance(_r, tuple) else _r))`);
        const at = lines.length - 1 - [...lines].reverse().findIndex((l) => l.startsWith(MARK));
        results.push({ value: JSON.parse(lines[at].slice(MARK.length)) });
        lines.splice(at, 1);
      } catch (e) {
        const raw = String((e as Error).message ?? e);
        const missing = new RegExp(`name '${fn}'`).test(raw);
        const { message, line } = pythonError(raw);
        // A última linha citada pode ser a da chamada, que a pessoa não escreveu
        results.push({ error: missing ? `Não encontrei a função "${fn}". Mantenha o nome do enunciado.` : message, ...(line && line <= job.code.split('\n').length && !missing && { line }) });
        lines.length = Math.max(before, 0);
      }
    }
    return { output: text(), results };
  };

  const runJavascript = async (job: Job): Promise<Outcome> => {
    const vm = (await (js ??= load.javascript())).newContext();
    let output = '';
    const until = Date.now() + 4000;
    vm.runtime.setMemoryLimit(64 * 1024 * 1024);
    vm.runtime.setMaxStackSize(128 * 1024);
    vm.runtime.setInterruptHandler(() => Date.now() > until);
    const show = (v: unknown): string => (typeof v === 'string' ? v : v === undefined ? 'undefined' : typeof v === 'object' ? JSON.stringify(v) : String(v));
    const log = vm.newFunction('log', (...args) => {
      if (output.length < MAX_OUTPUT) output += `${args.map((a) => show(vm.dump(a))).join(' ')}\n`;
    });
    const console = vm.newObject();
    vm.setProp(console, 'log', log);
    vm.setProp(vm.global, 'console', console);
    log.dispose();
    console.dispose();
    const evaluate = (code: string, file: string): { value?: unknown; error?: { message: string; line?: number } } => {
      const r = vm.evalCode(code, file);
      if (r.error) {
        const e = vm.dump(r.error) as { name?: string; message?: string; stack?: string } | string;
        r.error.dispose();
        if (typeof e === 'string') return { error: { message: e } };
        const line = /codigo\.js:(\d+)/.exec(e.stack ?? '')?.[1];
        const known: Record<string, string> = { ReferenceError: 'Esse nome não existe. Confira se foi escrito igual.', SyntaxError: 'O JavaScript não entendeu a escrita. Confira chaves, parênteses e aspas.', TypeError: 'Operação que não serve para esse valor.' };
        const message = e.message === 'interrupted' ? 'O programa passou do tempo. Confira se algum laço nunca termina.' : /stack overflow/i.test(e.message ?? '') ? 'A função chamou a si mesma vezes demais. Confira o caso base.' : `${known[e.name ?? ''] ? `${known[e.name!]} ` : ''}(${e.name}: ${e.message})`;
        return { error: { message, ...(line && { line: Number(line) }) } };
      }
      const value = vm.dump(r.value);
      r.value.dispose();
      return { value };
    };
    try {
      const first = evaluate(job.code, 'codigo.js');
      if (first.error || !job.call) return { output, ...(first.error && { error: first.error }) };
      const { fn, cases } = job.call;
      const results = cases.map((args) => {
        const r = evaluate(`typeof ${fn} !== 'function' ? '!' : JSON.stringify(${fn}(...${JSON.stringify(args)})) ?? '?'`, 'teste.js');
        if (r.error) return { error: r.error.message, ...(r.error.line && { line: r.error.line }) };
        if (r.value === '!') return { error: `Não encontrei a função "${fn}". Mantenha o nome do enunciado.` };
        return r.value === '?' ? { error: 'A função não devolveu nada. Faltou o return?' } : { value: JSON.parse(r.value as string) as unknown };
      });
      return { output, results };
    } catch (e) {
      js = null;
      if (!(e instanceof RangeError)) throw e;
      return { output, error: { message: 'A função chamou a si mesma vezes demais. Confira o caso base.' } };
    } finally {
      try {
        vm.dispose();
      } catch {
        // Depois de uma recursão sem fim o motor pode não fechar limpo; o próximo programa ganha outro
        js = null;
      }
    }
  };

  const runMini = (job: Job): Outcome => {
    const failed = (e: unknown) => {
      if (e instanceof CodeError) return { message: e.message, line: e.line };
      throw e;
    };
    let program;
    try {
      program = compile(job.code, job.lang as 'c' | 'java');
    } catch (e) {
      return { output: '', error: failed(e) };
    }
    if (!job.call) {
      try {
        return { output: program.main() };
      } catch (e) {
        return { output: program.output(), error: failed(e) };
      }
    }
    const { fn, cases, inPlace } = job.call;
    const results = cases.map((args) => {
      try {
        const r = program.call(fn, args);
        return { value: inPlace && job.lang === 'c' ? r.args[0] : r.value };
      } catch (e) {
        const { message, line } = failed(e);
        return { error: message, line };
      }
    });
    return { output: program.output(), results };
  };

  const runSql = async (job: Job): Promise<Outcome> => {
    const db = new (await (sql ??= load.sql()))();
    try {
      if (job.setup) db.run(job.setup);
      return { output: '', tables: db.exec(job.code).map((t) => ({ columns: t.columns, rows: t.values.slice(0, 500) })) };
    } catch (e) {
      const raw = String((e as Error).message ?? e);
      const [, what, name] = /^(no such table|no such column|near)[: ]+"?([^":]+)/.exec(raw) ?? [];
      const hint = what === 'no such table' ? `A tabela "${name}" não existe.` : what === 'no such column' ? `A coluna "${name}" não existe.` : what === 'near' ? `O erro está perto de "${name}".` : '';
      return { output: '', error: { message: hint ? `${hint} (${raw})` : raw } };
    } finally {
      db.close();
    }
  };

  return async (job: Job): Promise<Outcome> => {
    if (job.lang === 'python') return runPython(job);
    if (job.lang === 'javascript') return runJavascript(job);
    if (job.lang === 'sql') return runSql(job);
    return runMini(job);
  };
}
