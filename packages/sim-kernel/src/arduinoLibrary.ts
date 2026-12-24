import { parseSketch, type FunctionDecl } from './arduinoParser.js';

/** Funções do Arduino escritas no próprio subconjunto; só as usadas vão para a flash. */
const SOURCE = `
long __map(long x, long deMin, long deMax, long paraMin, long paraMax) {
  return (x - deMin) * (paraMax - paraMin) / (deMax - deMin) + paraMin;
}
long __round(float x) {
  return x >= 0 ? (long)(x + 0.5) : (long)(x - 0.5);
}
long __random(long de, long ate) {
  if (ate <= de) return de;
  __seed = __seed * 1103515245 + 12345;
  return de + (__seed / 65536) % (ate - de);
}
void __randomSeed(unsigned long valor) {
  __seed = valor;
}
unsigned long __pulseIn(int pino, int nivel, unsigned long limite) {
  unsigned long inicio = micros();
  while (digitalRead(pino) == nivel) if (micros() - inicio >= limite) return 0;
  while (digitalRead(pino) != nivel) if (micros() - inicio >= limite) return 0;
  unsigned long subida = micros();
  while (digitalRead(pino) == nivel) if (micros() - inicio >= limite) return 0;
  return micros() - subida;
}
void __delay(unsigned long ms) {
  while (ms > 30000) { delay(30000); ms -= 30000; }
  delay((int)ms);
}
void __printULong(unsigned long valor) {
  int digitos[10];
  int n = 0;
  do { digitos[n] = valor % 10; n++; valor = valor / 10; } while (valor > 0);
  while (n > 0) { n--; Serial.print(digitos[n]); }
}
void __printLong(long valor) {
  if (valor < 0) { Serial.print("-"); valor = -valor; }
  __printULong(valor);
}
void __printFloat(float valor, int casas) {
  if (valor < 0) { Serial.print("-"); valor = -valor; }
  if (valor > 4294967040.0) { Serial.print("ovf"); return; }
  float meio = 0.5;
  for (int i = 0; i < casas; i++) meio = meio / 10;
  valor += meio;
  unsigned long inteiro = (unsigned long)valor;
  float resto = valor - inteiro;
  __printULong(inteiro);
  if (casas > 0) Serial.print(".");
  while (casas > 0) {
    casas--;
    resto = resto * 10;
    int digito = (int)resto;
    Serial.print(digito);
    resto -= digito;
  }
}
`;

let parsed: Map<string, FunctionDecl> | null = null;

export function libraryFunction(name: string): FunctionDecl | undefined {
  parsed ??= new Map(parseSketch(SOURCE).functions.map((f) => [f.name, f]));
  return parsed.get(name);
}

/** Nome no código do aluno → função daqui, com os valores que podem faltar. */
export const LIBRARY_CALLS: Record<string, { name: string; params: number; defaults?: number[] }> = {
  map: { name: '__map', params: 5 },
  round: { name: '__round', params: 1 },
  randomSeed: { name: '__randomSeed', params: 1 },
  pulseIn: { name: '__pulseIn', params: 3, defaults: [1_000_000] },
};
