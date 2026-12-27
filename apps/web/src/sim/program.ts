import type { FirmwareLanguage } from '@lacor/schema';
import { compileArduinoSubsetToAvr, pythonToArduino } from '@lacor/sim-kernel';

export interface ProgramSource {
  code: string;
  python?: string;
  language?: FirmwareLanguage;
}

/** O C++ que vai para a placa, com os erros apontando a linha do editor em que a pessoa escreveu. */
export function programOf({ code, python, language }: ProgramSource): { ok: true; code: string; /** Linha do C++ → linha do editor. */ lineOf: (line: number) => number } | { ok: false; error: string } {
  if (language !== 'python' || python === undefined) return { ok: true, code, lineOf: (line) => line };
  const made = pythonToArduino(python);
  if (!made.ok) return { ok: false, error: made.line ? `Linha ${made.line}: ${made.error}` : made.error };
  const lineOf = (line: number) => made.lines[line - 1] ?? line;
  const compiled = compileArduinoSubsetToAvr(made.code);
  if (!compiled.ok) return { ok: false, error: compiled.error.replace(/^Linha (\d+)/, (_all, n: string) => `Linha ${lineOf(Number(n))}`) };
  return { ok: true, code: made.code, lineOf };
}
