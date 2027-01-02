import type { AVRTimer, AVRTimerConfig, CPU } from 'avr8js';

/** O que o avr8js guarda no temporizador e não declara como público. */
interface TimerInside {
  count: (reschedule?: boolean, external?: boolean) => void;
  divider: number;
  lastCycle: number;
  tcnt: number;
  tcntUpdated: boolean;
  updateDivider: boolean;
  countingUp: boolean;
  timerMode: number;
  ocrA: number;
  ocrB: number;
  ocrC: number;
  hasOCRC: boolean;
  readonly TOP: number;
}
const PHASE_MODES = new Set([1, 4]); // PWMPhaseCorrect e PWMPhaseFrequencyCorrect

/** Quantas contagens faltam até o temporizador fazer algo: comparar, virar ou voltar a zero. */
function countsToNextEvent(t: TimerInside): number {
  const { tcnt, TOP, ocrA, ocrB, ocrC, hasOCRC } = t;
  // Ciclo mais curto que umas poucas instruções: conta uma por uma, como o original
  if (TOP < 16 || tcnt > TOP || t.tcntUpdated) return 1;
  const points = hasOCRC ? [ocrA, ocrB, ocrC] : [ocrA, ocrB];
  const down = PHASE_MODES.has(t.timerMode) && !t.countingUp;
  let counts = down ? tcnt : PHASE_MODES.has(t.timerMode) ? TOP - tcnt : TOP + 1 - tcnt;
  for (const point of points) {
    const away = down ? tcnt - point : point - tcnt;
    if (away > 0 && away < counts) counts = away;
  }
  return Math.max(1, counts);
}

/**
 * O temporizador do avr8js acorda a cada contagem, mesmo sem nada para fazer. Aqui ele só acorda
 * na contagem em que um pino ou um aviso muda; antes de o código mexer nele, a conta é posta em dia.
 */
export function sparseTimer(cpu: CPU, timer: AVRTimer, config: AVRTimerConfig): void {
  const t = timer as unknown as TimerInside;
  const count = t.count;
  /** Anda de uma vez as contagens em que nada acontece, para o original ver só o trecho que importa. */
  const catchUp = () => {
    if (!t.divider || t.tcntUpdated) return;
    const quiet = Math.min(Math.floor((cpu.cycles - t.lastCycle) / t.divider), countsToNextEvent(t) - 1);
    if (quiet <= 0) return;
    t.tcnt += PHASE_MODES.has(t.timerMode) && !t.countingUp ? -quiet : quiet;
    t.lastCycle += quiet * t.divider;
  };
  const wait = () => t.lastCycle + countsToNextEvent(t) * t.divider - cpu.cycles;
  t.count = (reschedule = true, external = false) => {
    // Trocar o divisor já marca a próxima volta lá dentro
    const changing = t.updateDivider;
    catchUp();
    count(false, external);
    if (reschedule && !changing && t.divider) cpu.addClockEvent(t.count, wait());
  };
  const registers = [config.TCNT, config.OCRA, config.OCRB, config.OCRC, config.ICR, config.TCCRA, config.TCCRB];
  for (const address of new Set(registers.filter((r) => r > 0))) {
    const write = cpu.writeHooks[address];
    if (!write) continue;
    cpu.writeHooks[address] = (...args) => {
      if (!t.updateDivider) t.count(false);
      const result = write(...args);
      if (!t.updateDivider && !t.tcntUpdated && t.divider) cpu.updateClockEvent(t.count, wait());
      return result;
    };
  }
}
