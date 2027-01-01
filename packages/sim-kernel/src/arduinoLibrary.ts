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
  if (isnan(valor)) { Serial.print("nan"); return; }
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
void __printBase(unsigned long valor, int base) {
  byte digitos[32];
  int n = 0;
  int bits = base == 16 ? 4 : base == 8 ? 3 : base == 2 ? 1 : 0;
  do {
    digitos[n] = bits ? valor & (base - 1) : valor % base;
    n++;
    valor = bits ? valor >> bits : valor / base;
  } while (valor > 0);
  while (n > 0) { n--; __put(digitos[n] < 10 ? '0' + digitos[n] : 'A' - 10 + digitos[n]); }
}
int __length(int t) {
  int n = 0;
  while (__peek(t + n) != 0) n++;
  return n;
}
void __printText(int t) {
  char c = __peek(t);
  while (c != 0) { __put(c); t++; c = __peek(t); }
}
void __printPiece(int t, int de, int ate) {
  if (de > ate) { int x = de; de = ate; ate = x; }
  int n = __length(t);
  if (de < 0) de = 0;
  if (ate > n) ate = n;
  while (de < ate) { __put(__peek(t + de)); de++; }
}
void __copy(int de, int para, int cabem) {
  char c = __peek(de);
  while (c != 0 && cabem > 0) { __poke(para, c); de++; para++; cabem--; c = __peek(de); }
  __poke(para, 0);
}
int __compare(int a, int b) {
  while (__peek(a) != 0 && __peek(a) == __peek(b)) { a++; b++; }
  return (__peek(a) & 255) - (__peek(b) & 255);
}
int __charAt(int t, int i) {
  if (i < 0 || i >= __length(t)) return 0;
  return __peek(t + i);
}
void __setCharAt(int t, int i, char c) {
  if (i >= 0 && i < __length(t)) __poke(t + i, c);
}
int __findChar(int t, char c, int de) {
  int n = __length(t);
  for (int i = max(de, 0); i < n; i++) if (__peek(t + i) == c) return i;
  return -1;
}
int __find(int t, int busca, int de) {
  int n = __length(t) - __length(busca);
  for (int i = max(de, 0); i <= n; i++) {
    int j = 0;
    while (__peek(busca + j) != 0 && __peek(t + i + j) == __peek(busca + j)) j++;
    if (__peek(busca + j) == 0) return i;
  }
  return -1;
}
int __startsWith(int t, int busca) {
  while (__peek(busca) != 0) {
    if (__peek(t) != __peek(busca)) return 0;
    t++;
    busca++;
  }
  return 1;
}
int __endsWith(int t, int busca) {
  int sobra = __length(t) - __length(busca);
  return sobra >= 0 && __compare(t + sobra, busca) == 0;
}
void __toUpperCase(int t) {
  for (char c = __peek(t); c != 0; c = __peek(t)) { if (c >= 'a' && c <= 'z') __poke(t, c - 32); t++; }
}
void __toLowerCase(int t) {
  for (char c = __peek(t); c != 0; c = __peek(t)) { if (c >= 'A' && c <= 'Z') __poke(t, c + 32); t++; }
}
int __isSpace(char c) { return c == ' ' || (c >= 9 && c <= 13); }
void __trim(int t) {
  int de = 0;
  while (__isSpace(__peek(t + de))) de++;
  int n = __length(t);
  while (n > de && __isSpace(__peek(t + n - 1))) n--;
  for (int i = de; i < n; i++) __poke(t + i - de, __peek(t + i));
  __poke(t + n - de, 0);
}
long __toInt(int t) {
  while (__isSpace(__peek(t))) t++;
  bool menos = __peek(t) == '-';
  if (menos || __peek(t) == '+') t++;
  long valor = 0;
  while (__isDigit(__peek(t))) { valor = valor * 10 + (__peek(t) - '0'); t++; }
  return menos ? -valor : valor;
}
float __toFloat(int t) {
  while (__isSpace(__peek(t))) t++;
  bool menos = __peek(t) == '-';
  if (menos || __peek(t) == '+') t++;
  float valor = 0;
  float casa = 1;
  while (__isDigit(__peek(t))) { valor = valor * 10 + (__peek(t) - '0'); t++; }
  if (__peek(t) == '.') t++;
  while (__isDigit(__peek(t))) { valor = valor * 10 + (__peek(t) - '0'); casa = casa * 10; t++; }
  valor = valor / casa;
  return menos ? -valor : valor;
}
int __isDigit(char c) { return c >= '0' && c <= '9'; }
int __isAlpha(char c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'); }
// A letra que peek() e parseInt() olharam sem gastar, mais 1; 0 = nenhuma
int __available() { return __held > 0 || __arrived(); }
int __peekSerial() {
  if (__held == 0 && __arrived()) __held = __receive() + 1;
  return __held - 1;
}
int __read() {
  int c = __peekSerial();
  __held = 0;
  return c;
}
int __wait() {
  unsigned long inicio = millis();
  while (!__available()) if (millis() - inicio >= 1000) return -1;
  return __read();
}
void __readUntil(int fim) {
  int c = __wait();
  while (c >= 0 && c != fim) { __put(c); c = __wait(); }
}
long __parseInt() {
  int c = __wait();
  while (c >= 0 && c != '-' && !__isDigit(c)) c = __wait();
  bool menos = c == '-';
  if (menos) c = __wait();
  long valor = 0;
  while (__isDigit(c)) { valor = valor * 10 + (c - '0'); c = __wait(); }
  if (c >= 0) __held = c + 1;
  return menos ? -valor : valor;
}
void __shiftOut(int dado, int relogio, int ordem, int valor) {
  for (int i = 0; i < 8; i++) {
    digitalWrite(dado, (valor >> (ordem ? 7 - i : i)) & 1);
    digitalWrite(relogio, HIGH);
    digitalWrite(relogio, LOW);
  }
}
int __shiftIn(int dado, int relogio, int ordem) {
  int valor = 0;
  for (int i = 0; i < 8; i++) {
    digitalWrite(relogio, HIGH);
    if (digitalRead(dado)) valor = valor | (1 << (ordem ? 7 - i : i));
    digitalWrite(relogio, LOW);
  }
  return valor;
}
void __step(int motor, int passos) {
  int lado = passos < 0 ? -1 : 1;
  int espera = __host(motor, 4);
  int pinos[4];
  for (int i = 0; i < 4; i++) pinos[i] = __host(motor, 3, i);
  while (passos != 0) {
    int bits = __host(motor, 2, lado);
    for (int i = 0; i < 4; i++) if (pinos[i] >= 0) digitalWrite(pinos[i], (bits >> i) & 1);
    __pause(espera);
    passos -= lado;
  }
}
void __pause(unsigned int decimos) {
  while (decimos >= 100) { delay(1); decimos -= 100; }
  delayMicroseconds((int)decimos * 10);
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
  shiftOut: { name: '__shiftOut', params: 4 },
  shiftIn: { name: '__shiftIn', params: 3 },
  isDigit: { name: '__isDigit', params: 1 },
  isAlpha: { name: '__isAlpha', params: 1 },
  isSpace: { name: '__isSpace', params: 1 },
  pulseIn: { name: '__pulseIn', params: 3, defaults: [1_000_000] },
};
