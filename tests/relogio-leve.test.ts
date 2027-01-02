import { describe, expect, it } from 'vitest';
import { AVRIOPort, AVRTimer, CPU, portBConfig, portDConfig, timer0Config, timer1Config, timer2Config, type AVRTimerConfig } from 'avr8js';
import { sparseTimer } from '../packages/sim-kernel/src/sparseTimer.js';

/** Uma placa só com o temporizador, para comparar o original com o leve passo a passo. */
function rig(config: AVRTimerConfig, sparse: boolean) {
  const cpu = new CPU(new Uint16Array(16));
  const ports = [new AVRIOPort(cpu, portBConfig), new AVRIOPort(cpu, portDConfig)];
  cpu.writeData(portBConfig.DDR, 0xff);
  cpu.writeData(portDConfig.DDR, 0xff);
  const timer = new AVRTimer(cpu, config);
  if (sparse) sparseTimer(cpu, timer, config);
  const edges: string[] = [];
  ports.forEach((port, i) => port.addListener((value) => edges.push(`${cpu.cycles} ${i} ${value}`)));
  return { cpu, edges };
}

/** Números que parecem sorteados, mas são sempre os mesmos. */
function dice(seed: number) {
  let s = seed;
  return (n: number) => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (s >>> 8) % n;
  };
}

describe('temporizador que só acorda quando algo muda', () => {
  for (const [name, config] of [['0', timer0Config], ['1', timer1Config], ['2', timer2Config]] as const) {
    it(`o temporizador ${name} dá os mesmos pinos, avisos e contagens que o original`, () => {
      const wide = config.bits === 16;
      for (let seed = 1; seed <= 60; seed++) {
        const pair = [rig(config, false), rig(config, true)];
        const roll = dice(seed * 7919);
        const write = (address: number, value: number) => pair.forEach(({ cpu }) => cpu.writeData(address, value));
        const compare = (address: number, value: number) => {
          if (wide) write(address + 1, roll(2));
          write(address, value);
        };
        write(config.TCCRA, roll(256));
        compare(config.OCRA, roll(256));
        compare(config.OCRB, roll(256));
        write(config.TCCRB, (roll(wide ? 4 : 2) << 3) | (1 + roll(3)));
        for (let step = 0; step < 3000; step++) {
          const cost = 1 + roll(4);
          pair.forEach(({ cpu }) => {
            cpu.cycles += cost;
            cpu.tick();
          });
          const what = roll(400);
          if (what === 0) compare(config.OCRA, roll(256));
          if (what === 1) compare(config.OCRB, roll(256));
          if (what === 2) write(config.TCCRA, roll(256));
          if (what === 3) compare(config.TCNT, roll(256));
          if (what === 4) write(config.TCCRB, (roll(wide ? 4 : 2) << 3) | roll(4));
          if (what < 40) expect(pair[1].cpu.readData(config.TCNT), `semente ${seed}, passo ${step}`).toBe(pair[0].cpu.readData(config.TCNT));
          if (what < 80) expect(pair[1].cpu.data[config.TIFR]).toBe(pair[0].cpu.data[config.TIFR]);
        }
        expect(pair[1].edges, `semente ${seed}`).toEqual(pair[0].edges);
      }
    });
  }
});
