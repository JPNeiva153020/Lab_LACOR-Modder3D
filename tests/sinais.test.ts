import { describe, expect, it } from 'vitest';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { SerialHistory, digitalPath, measureSignal, parseSerialLine, triggerView } from '../apps/web/src/sim/signals.js';

const run = (code: string, watch: string[], ms: number) => {
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(compiled.error);
  const runner = new AvrSimulationRunner();
  runner.watchPins(watch);
  runner.loadWords(compiled.flashWords);
  for (let i = 0; i < ms / 10; i++) runner.stepCycles(160_000);
  return runner;
};

describe('gráfico da Serial', () => {
  it.each([
    ['Distancia: 28.5 cm', { Distancia: 28.5 }],
    ['R 34  G 120  B 90', { R: 34, G: 120, B: 90 }],
    ['512,498,-30', { 'Valor 1': 512, 'Valor 2': 498, 'Valor 3': -30 }],
    ['7', { Valor: 7 }],
    ['esq=1, dir=2', { esq: 1, dir: 2 }],
    ['Borda! Voltando', null],
  ])('lê "%s"', (line, expected) => expect(parseSerialLine(line)).toEqual(expected));

  it('guarda a ordem das séries, limita a memória e exporta', () => {
    const history = new SerialHistory();
    history.add(Array.from({ length: 2000 }, (_, i) => ({ tsMs: i, line: `a:${i} b:1` })));
    expect(history.names).toEqual(['a', 'b']);
    expect(history.samples).toHaveLength(1500);
    expect(history.toCsv().split('\n').slice(0, 2)).toEqual(['tempo_ms,"a","b"', '500,500,1']);
  });
});

describe('osciloscópio', () => {
  it('mede o PWM de verdade do analogWrite', () => {
    const runner = run('void setup(){ pinMode(5, OUTPUT); analogWrite(5, 64); } void loop(){}', ['D5'], 200);
    const trace = runner.readTrace('D5', 60)!;
    const m = measureSignal(trace)!;
    expect(m.duty).toBeCloseTo(0.25, 1);
    expect(m.hz).toBeGreaterThan(400);
    const [from, to] = triggerView(trace, 5);
    expect(to - from).toBeCloseTo(5);
    expect(digitalPath(trace, [from, to], 600, 40)).toMatch(/^M0\.0 38H/);
  });

  it('mede pulsos lentos e não guarda pino que ninguém olha', () => {
    const code = 'void setup(){ pinMode(4, OUTPUT); } void loop(){ digitalWrite(4,HIGH); delay(10); digitalWrite(4,LOW); delay(30); }';
    const runner = run(code, ['D4'], 400);
    const m = measureSignal(runner.readTrace('D4', 300)!)!;
    expect(m.pulseUs / 1000).toBeCloseTo(10, 0);
    expect(m.hz).toBeCloseTo(25, 0);
    expect(runner.readTrace('D5', 100)).toBeNull();
  });

  it('sinal denso não vira um desenho gigante', () => {
    const edges = Array.from({ length: 16_000 }, (_, i) => ({ ms: i / 8, high: i % 2 === 0 }));
    const path = digitalPath({ fromMs: 0, toMs: 2000, startHigh: false, edges }, [0, 2000], 600, 40);
    expect(path.length).toBeLessThan(60_000);
  });
});
