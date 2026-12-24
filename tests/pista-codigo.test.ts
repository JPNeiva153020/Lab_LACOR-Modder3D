import { describe, expect, it } from 'vitest';
import { codeOf, drive } from './helpers/pista.js';

describe('quem dirige é o código do aluno', () => {
  it('sem código o robô não anda; o código inicial da missão sai da pista', async () => {
    const idle = await drive('void setup() {} void loop() {}', 1);
    expect(Math.hypot(...idle.end.posMm.map((v, i) => v - idle.start.posMm[i]))).toBeLessThan(5);
    const straight = await drive(codeOf('fw-line-start'), 5);
    expect(straight.end.lapCount).toBe(0);
    expect(straight.onLine).toBeLessThan(0.8);
  }, 60_000);

  it('a solução das dicas da missão completa a volta', async () => {
    const simple = codeOf('fw-line-start').replace(
      '  rodas(110, 110);',
      `  int esquerda = analogRead(A1);
       int direita = analogRead(A3);
       if (esquerda > 500) rodas(20, 120);
       else if (direita > 500) rodas(120, 20);
       else rodas(110, 110);`,
    );
    const run = await drive(simple, 40);
  expect(run.end.lapCount).toBe(1);
  }, 60_000);
});
