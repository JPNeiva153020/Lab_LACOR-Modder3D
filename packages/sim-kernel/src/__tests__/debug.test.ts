import { describe, expect, it } from 'vitest';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '../index.js';

const load = (code: string) => {
  const res = compileArduinoSubsetToAvr(code);
  if (!res.ok) throw new Error(res.error);
  const runner = new AvrSimulationRunner();
  runner.loadWords(res.flashWords);
  const { lines, variables } = res.debug;
  const next = (maxCycles = 100_000_000) => {
    const { pc } = runner.stepToStatement(lines, maxCycles);
    const seen = Object.fromEntries(
      variables.filter((v) => pc !== null && v.from <= pc && pc < v.to).map((v) => [v.name, runner.readVariable(v)]),
    );
    return { line: pc === null ? null : lines.get(pc), seen };
  };
  return { next, runner };
};

describe('passo a passo', () => {
  it('visita as linhas na ordem em que rodam e mostra as variáveis', () => {
    const { next } = load(`int total = 0;
const int VEZES = 2;
float media = 1.5;
int lista[3] = {4, -5, 6};

int dobro(int x) {
  return x * 2;
}

void setup() {
  for (int i = 0; i < VEZES; i++) {
    total += dobro(i + 1);
  }
  media = total / 4.0;
}

void loop() {
  total = -1;
}`);
    const visits = Array.from({ length: 10 }, () => next());
    expect(visits.map((v) => v.line)).toEqual([11, 12, 7, 11, 12, 7, 11, 14, 18, 18]);
    expect(visits[0].seen).toEqual({ i: 0, total: 0, VEZES: 2, media: 1.5, lista: [4, -5, 6] });
    expect(visits[2].seen).toMatchObject({ x: 1, total: 0 });
    expect(visits[2].seen).not.toHaveProperty('i');
    expect(visits[4].seen).toMatchObject({ i: 1, total: 2 });
    expect(visits[7].seen).toMatchObject({ total: 6 });
    expect(visits[7].seen).not.toHaveProperty('i');
    expect(visits[8].seen).toMatchObject({ media: 1.5, total: 6 });
    expect(visits[9].seen).toMatchObject({ total: -1 });
  });

  it('um delay longo leva vários pedidos e não perde o tempo', () => {
    const { next, runner } = load(`void setup() {}
void loop() {
  delay(100);
}`);
    expect(next().line).toBe(3);
    expect(next(800_000).line).toBeNull();
    expect(next().line).toBe(3);
    expect(runner.getState().simTimeMs).toBeGreaterThan(99);
  });

  it('não entra na biblioteca, e um loop vazio não prende o passo', () => {
    const mapped = load(`int v = 0;
void setup() {
  v = map(512, 0, 1023, 0, 100);
}
void loop() {
}`);
    expect([mapped.next().line, mapped.next()]).toMatchObject([3, { line: 5, seen: { v: 50 } }]);
    expect(mapped.next().line).toBe(5);
  });
});
