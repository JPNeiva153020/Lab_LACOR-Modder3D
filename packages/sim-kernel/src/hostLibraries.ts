import { KEYPADS, SURFACE_RGB, gravity, type BenchDevice, type BenchDevices, type HostIo, type ScreenOp } from './benchDevices.js';

/** Endereços reservados do ATmega328P em que o programa chama uma biblioteca. */
export const HOST = { args: 0xd0, result: 0xf0, handle: 0xf4, count: 0xf5, op: 0xf6, char: 0xf7, out: 0xf8 } as const;
export const HOST_MAX_ARGS = 8;

export type HostKind = 'int' | 'long' | 'ulong' | 'float';
interface Self {
  cls: string;
  args: number[];
  /** Memória própria do objeto. */
  data: Record<string, number>;
  bytes: number[];
}
interface Ctx {
  io: HostIo;
  devices: BenchDevices;
  objects: Map<number, Self>;
  /** Acha a peça ligada, ou avisa uma vez o que faltou. */
  find: (self: Self, kinds: string[], fits: (d: BenchDevice) => boolean, missing: string) => BenchDevice | null;
}
interface HostMethod {
  args: [min: number, max: number];
  returns: HostKind | null;
  run: (c: Ctx, self: Self, args: number[]) => number | boolean | void;
}
export interface HostClass {
  /** Nomes que as bibliotecas dão à mesma coisa. */
  names: string[];
  ctor: [min: number, max: number];
  methods: Record<string, HostMethod>;
  /** Recebe print e println. */
  text?: (c: Ctx, self: Self, char: number) => void;
}

const m = (args: number | [number, number], returns: HostKind | null, run: HostMethod['run']): HostMethod => ({ args: typeof args === 'number' ? [args, args] : args, returns, run });
const nothing = (...names: string[]) => Object.fromEntries(names.map((n) => [n, m([0, 4], null, () => {})]));
const yes = (...names: string[]) => Object.fromEntries(names.map((n) => [n, m([0, 4], 'int', () => 1)]));
const attr = (d: BenchDevice | null, key: string, fallback = 0) => (d ? Number(d.attrs[key] ?? fallback) : Number.NaN);

// ---------- quem está ligado ----------

const onPin = (kinds: string[], pinIds: string[], name: string, arg = 0) => (c: Ctx, self: Self) => {
  const pin = self.args[arg];
  return c.find(self, kinds, (d) => pinIds.some((p) => d.pins[p] === c.io.pin(pin)), `Não achei ${name} alimentado e com o fio de dados no pino ${pin}.`);
};
const onBus = (kinds: string[], name: string) => (c: Ctx, self: Self) => c.find(self, kinds, (d) => d.i2c, `Não achei ${name} alimentado e com SDA e SCL ligados nos pinos certos da placa.`);

const dht = onPin(['sensor.dht11', 'sensor.dht22'], ['DATA'], 'o sensor DHT');
const ds18 = (c: Ctx, self: Self) => {
  const wire = c.objects.get(self.args[0]);
  return wire ? onPin(['sensor.temp.ds18b20'], ['DATA'], 'o DS18B20')(c, { ...self, args: wire.args }) : null;
};
const lcd = onBus(['display.lcd1602', 'display.lcd2004'], 'o display LCD');
const imu = onBus(['sensor.imu.mpu6050', 'sensor.imu.9dof'], 'o MPU6050');
const bmp = onBus(['sensor.pressure.bmp280', 'sensor.air.i2c'], 'o sensor de pressão');
const sht = onBus(['sensor.sht31'], 'o sensor de temperatura e umidade');
const tof = onBus(['sensor.tof.vl53l0x'], 'o VL53L0X');
const tcs = onBus(['sensor.color.tcs34725'], 'o sensor de cor');
const light = onBus(['sensor.light.i2c'], 'o BH1750');
const ina = onBus(['sensor.power.i2c'], 'o INA219');
const mlx = onBus(['sensor.temp.ir'], 'o MLX90614');
const compass = onBus(['sensor.compass'], 'a bússola');
const rtc = onBus(['module.rtc'], 'o relógio');
const adc = onBus(['module.adc'], 'o ADS1115');
const dac = onBus(['module.dac'], 'o MCP4725');
const pca = onBus(['driver.pca9685'], 'o PCA9685');
const heart = onBus(['sensor.heart.i2c'], 'o MAX30102');
const touch = onBus(['sensor.touch.i2c'], 'o MPR121');
const expander = onBus(['module.expander'], 'o PCF8574');
const mcp = onBus(['ic.mcp23017'], 'o MCP23017');

const pressure = (d: BenchDevice | null) => attr(d, 'pressureHpa', 1013) * 100;
const fahrenheit = (c: number) => c * 1.8 + 32;
/** NaN vira o que a biblioteca devolve quando o sensor não responde. */
const or = (value: number, fallback: number) => (Number.isNaN(value) ? fallback : value);

/** Escreve em uma variável do código: o compilador manda endereço + tamanho × 65536. */
const poke = (c: Ctx, ref: number, value: number) => {
  const memory = c.io.memory();
  const view = new DataView(memory.buffer, memory.byteOffset);
  const [at, size] = [ref & 0xffff, ref >> 16];
  if (size === 4) view.setUint32(at, value >>> 0, true);
  else view.setUint16(at, value & 0xffff, true);
};

// ---------- telas ----------

const COLS = { 'display.lcd1602': [16, 2], 'display.lcd2004': [20, 4] } as Record<string, [number, number]>;
/** LCD de letras: 4 linhas de 40 posições, das quais aparece só o começo. */
const lcdShow = (c: Ctx, self: Self) => {
  const d = lcd(c, self);
  if (!d) return;
  const [cols, rows] = COLS[d.kind];
  const shift = self.data.shift ?? 0;
  const text = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_x, i) => String.fromCharCode(self.bytes[r * 40 + ((i + shift + 40) % 40)] || 32)).join(''));
  c.devices.show(d.id, { kind: 'text', rows: text, light: self.data.light === 1 });
};
const lcdClear = (c: Ctx, self: Self) => {
  self.bytes = new Array(160).fill(32);
  self.data.at = 0;
  self.data.shift = 0;
  lcdShow(c, self);
};
const lcdPut = (c: Ctx, self: Self, code: number) => {
  if (code === 10 || code === 13) return;
  const at = self.data.at ?? 0;
  self.bytes[at] = code < 8 ? 0x2588 : code;
  self.data.at = (at + 1) % 160;
  lcdShow(c, self);
};

const MAX_OPS = 1500;
const drawings = new WeakMap<Self, ScreenOp[]>();

function screenClass(names: string[], ctor: [number, number], of: (c: Ctx, self: Self) => BenchDevice | null, mono: boolean, size: [number, number]): HostClass {
  const ops = (self: Self) => {
    let list = drawings.get(self);
    if (!list) drawings.set(self, (list = []));
    return list;
  };
  const css = (v: number) => {
    if (mono) return v === 0 ? '#05080c' : '#dff6ff';
    const [r, g, b] = [(v >> 11) & 31, (v >> 5) & 63, v & 31];
    return `rgb(${Math.round(r * 8.23)},${Math.round(g * 4.05)},${Math.round(b * 8.23)})`;
  };
  const publish = (c: Ctx, self: Self) => {
    const d = of(c, self);
    if (!d) return;
    const [w, h] = self.data.turn % 2 === 1 ? [size[1], size[0]] : size;
    c.devices.show(d.id, { kind: 'screen', w, h, ops: [...ops(self)] });
  };
  const draw = (c: Ctx, self: Self, op: ScreenOp) => {
    const list = ops(self);
    if (op.op === 'fill') list.length = 0;
    list.push(op);
    if (list.length > MAX_OPS) list.splice(1, list.length - MAX_OPS);
    if (!mono) self.data.dirty = 1;
    if (!mono && op.op !== 'text') publish(c, self);
  };
  const shape = (count: number, make: (a: number[], color: string) => ScreenOp) => m(count + 1, null, (c, self, a) => draw(c, self, make(a, css(a[count]))));
  const clear = m([0, 1], null, (c, self, [color]) => draw(c, self, { op: 'fill', color: css(color ?? 0) }));
  const begin = m([0, 4], 'int', (c, self) => {
    draw(c, self, { op: 'fill', color: css(0) });
    if (of(c, self)) publish(c, self);
    return of(c, self) !== null;
  });
  const box = shape(4, ([x, y, w, h], color) => ({ op: 'box', x, y, w, h, color }));
  const rect = shape(4, ([x, y, w, h], color) => ({ op: 'rect', x, y, w, h, color }));
  return {
    names,
    ctor,
    methods: {
      begin, init: begin, initR: begin,
      clearDisplay: clear, fillScreen: clear,
      display: m(0, null, publish),
      setTextSize: m([1, 2], null, (_c, self, [s]) => void (self.data.size = Math.max(1, s))),
      setTextColor: m([1, 2], null, (_c, self, [a, b]) => void ((self.data.ink = a), (self.data.paper = b ?? -1))),
      setCursor: m(2, null, (_c, self, [x, y]) => void ((self.data.x = x), (self.data.y = y), (self.data.left = 0))),
      setRotation: m(1, null, (_c, self, [r]) => void (self.data.turn = r)),
      drawPixel: shape(2, ([x, y], color) => ({ op: 'box', x, y, w: 1, h: 1, color })),
      drawLine: shape(4, ([x, y, x2, y2], color) => ({ op: 'line', x, y, x2, y2, color })),
      drawFastHLine: shape(3, ([x, y, w], color) => ({ op: 'box', x, y, w, h: 1, color })),
      drawFastVLine: shape(3, ([x, y, h], color) => ({ op: 'box', x, y, w: 1, h, color })),
      drawRect: rect, fillRect: box,
      drawRoundRect: m(6, null, (c, self, [x, y, w, h, , k]) => draw(c, self, { op: 'rect', x, y, w, h, color: css(k) })),
      fillRoundRect: m(6, null, (c, self, [x, y, w, h, , k]) => draw(c, self, { op: 'box', x, y, w, h, color: css(k) })),
      drawCircle: shape(3, ([x, y, r], color) => ({ op: 'circle', x, y, r, color })),
      fillCircle: shape(3, ([x, y, r], color) => ({ op: 'disc', x, y, r, color })),
      width: m(0, 'int', (_c, self) => size[self.data.turn % 2 === 1 ? 1 : 0]),
      height: m(0, 'int', (_c, self) => size[self.data.turn % 2 === 1 ? 0 : 1]),
      color565: m(3, 'ulong', (_c, _self, [r, g, b]) => ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3)),
      ...nothing('setTextWrap', 'dim', 'setContrast', 'invertDisplay', 'cp437', 'startWrite', 'endWrite'),
    },
    text: (c, self, code) => {
      const scale = self.data.size ?? 1;
      const { x = 0, y = 0 } = self.data;
      if (code === 13) return;
      if (code === 10) {
        [self.data.x, self.data.y] = [0, y + 8 * scale];
        if (!mono) publish(c, self);
        return;
      }
      const list = ops(self);
      const last = list[list.length - 1];
      const color = css(self.data.ink ?? 65535);
      if ((self.data.paper ?? -1) >= 0) draw(c, self, { op: 'box', x, y, w: 6 * scale, h: 8 * scale, color: css(self.data.paper) });
      else if (last?.op === 'text' && last.y === y && last.size === scale && last.color === color && last.x + last.text.length * 6 * scale === x) {
        // Letras seguidas são um desenho só
        list[list.length - 1] = { ...last, text: last.text + String.fromCharCode(code) };
        self.data.x = x + 6 * scale;
        return;
      }
      draw(c, self, { op: 'text', x, y, size: scale, color, text: String.fromCharCode(code) });
      self.data.x = x + 6 * scale;
    },
  };
}
/** Fim do texto: telas que desenham na hora mostram a linha pronta. */
export const flushText = (c: Ctx, self: Self) => {
  if (self.data.dirty) {
    self.data.dirty = 0;
    HOST_CLASSES.find((k) => k.names.includes(self.cls))?.methods.display?.run(c, self, []);
  }
};
/** Fio de dados ou de relógio do SPI: no pino fixo da placa, ou em um dos que o código escolheu. */
const spiWire = (d: BenchDevice, names: string[], fixed: number, chosen: number[]) => names.some((n) => d.pins[n] === fixed || (d.pins[n] !== undefined && chosen.includes(d.pins[n])));
const byCs = (kind: string) => (c: Ctx, self: Self) => {
  const used = self.args.filter((a) => a >= 0).map((a) => c.io.pin(a));
  return c.find(
    self,
    [kind],
    (d) => ['CS', 'CE'].some((p) => used.includes(d.pins[p])) && used.includes(d.pins.DC) && spiWire(d, ['DIN', 'SDI', 'SDA'], 11, used) && spiWire(d, ['CLK', 'SCK', 'SCL'], 13, used),
    'Não achei a tela alimentada, com CS e DC nos pinos que o código usa, dados no D11 e relógio no D13.',
  );
};

const SEVEN = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const tm = (c: Ctx, self: Self) => c.find(self, ['display.tm1637'], (d) => d.pins.CLK === c.io.pin(self.args[0]) && d.pins.DIO === c.io.pin(self.args[1]), 'Não achei o display TM1637 com CLK e DIO nos pinos que o código usa.');
const tmNumber = (c: Ctx, self: Self, value: number, dots: number, zeros: boolean, length: number, at: number) => {
  const d = tm(c, self);
  if (!d) return;
  if (self.bytes.length < 4) self.bytes = [0, 0, 0, 0];
  const negative = value < 0;
  const text = String(Math.abs(Math.trunc(value)));
  const shown = ((negative ? '-' : '') + (zeros ? text.padStart(length, '0') : text)).padStart(length, ' ').slice(-length);
  [...shown].forEach((ch, i) => (self.bytes[at + i] = ch === ' ' ? 0 : ch === '-' ? 0x40 : SEVEN[Number(ch)]));
  c.devices.show(d.id, { kind: 'digits', segments: self.bytes.slice(0, 4).map((s, i) => s | ((dots >> (7 - i)) & 1 ? 0x80 : 0)) });
};
const ledMatrix = (c: Ctx, self: Self) => c.find(self, ['display.max7219'], (d) => d.pins.DIN === c.io.pin(self.args[0]) && d.pins.CLK === c.io.pin(self.args[1]) && d.pins.CS === c.io.pin(self.args[2]), 'Não achei a matriz MAX7219 com DIN, CLK e CS nos pinos que o código usa.');
const matrixShow = (c: Ctx, self: Self) => {
  const d = ledMatrix(c, self);
  if (d) c.devices.show(d.id, { kind: 'matrix', rows: self.data.on ? Array.from({ length: 8 }, (_, i) => self.bytes[i] ?? 0) : new Array(8).fill(0) });
};
const strip = (c: Ctx, self: Self) => c.find(self, ['indicator.neopixel.8', 'indicator.neopixel.strip', 'indicator.neopixel.ring'], (d) => d.pins.DIN === c.io.pin(self.args[1]), `Não achei a fita de LED alimentada e com DIN no pino ${self.args[1]}.`);

// ---------- entradas ----------

const REMOTE = [0x16, 0x0c, 0x18, 0x5e, 0x08, 0x1c, 0x5a, 0x42, 0x52, 0x4a];
const REMOTE_RAW = [0xff6897, 0xff30cf, 0xff18e7, 0xff7a85, 0xff10ef, 0xff38c7, 0xff5aa5, 0xff42bd, 0xff4ab5, 0xff52ad];
const receiver = onPin(['sensor.ir.receiver'], ['S'], 'o receptor infravermelho');
/** Uma vez por aperto: o botão precisa soltar para valer de novo. */
const irArrived = (c: Ctx, self: Self): boolean => {
  const d = receiver(c, self);
  const now = Boolean(d?.attrs.pressed);
  const fresh = now && !self.data.held;
  self.data.held = Number(now);
  if (fresh) self.data.key = Math.max(0, Math.min(9, Math.round(attr(d, 'remoteKey'))));
  return fresh;
};
const rfid = (c: Ctx, self: Self) => c.find(self, ['module.rfid'], (d) => d.pins.SDA === c.io.pin(self.args[0]) && d.pins.SCK === 13 && d.pins.MOSI === 11 && d.pins.MISO === 12, `Não achei o leitor RFID alimentado, com SDA no pino ${self.args[0]}, SCK no D13, MOSI no D11 e MISO no D12.`);
const CARD = [0xde, 0xad, 0xbe, 0xef];
const pad = (c: Ctx, self: Self): { d: BenchDevice; cols: number; rows: number } | null => {
  const [, rowsAt, colsAt, rows, cols] = self.args;
  const memory = c.io.memory();
  const pins = (at: number, n: number) => Array.from({ length: n }, (_, i) => c.io.pin(memory[(at & 0xffff) + i * 2]));
  const [r, k] = [pins(rowsAt, rows), pins(colsAt, cols)];
  const d = c.find(self, Object.keys(KEYPADS), (x) => r.every((p, i) => x.pins[`R${i + 1}`] === p) && k.every((p, i) => x.pins[`C${i + 1}`] === p), 'Não achei o teclado com as linhas e colunas nos pinos que o código usa.');
  return d && { d, rows, cols };
};
const keyDown = (c: Ctx, self: Self): number => {
  const p = pad(c, self);
  if (!p) return 0;
  const width = KEYPADS[p.d.kind].cols.length;
  for (let r = 0; r < p.rows; r++) for (let k = 0; k < p.cols; k++) if (p.d.attrs[`key${r * width + k + 1}`]) return c.io.memory()[(self.args[0] & 0xffff) + r * p.cols + k];
  return 0;
};
const scale = (c: Ctx, self: Self) => c.find(self, ['sensor.loadcell'], (d) => d.pins.DT === c.io.pin(self.data.dt) && d.pins.SCK === c.io.pin(self.data.sck), 'Não achei a balança HX711 com DT e SCK nos pinos que o código usa.');
/** Sinal da célula: 420 unidades por grama, com o desvio de fábrica. */
const scaleRaw = (c: Ctx, self: Self) => Math.round(or(attr(scale(c, self), 'weightG'), 0) * 420 + 84_213);
const thermo = (c: Ctx, self: Self) => c.find(self, ['sensor.thermocouple'], (d) => d.pins.CS === c.io.pin(self.args[1]) && d.pins.SCK === c.io.pin(self.args[0]), 'Não achei o termopar com SCK e CS nos pinos que o código usa.');
const spiAdc = (c: Ctx, self: Self) => c.find(self, ['ic.mcp3008'], (d) => self.data.cs !== undefined && d.pins.CS === c.io.pin(self.data.cs), 'Não achei o MCP3008 com CS no pino que o código usa.');

const gpsText = (d: BenchDevice, at: Date) => {
  const two = (n: number) => String(n).padStart(2, '0');
  const time = `${two(at.getUTCHours())}${two(at.getUTCMinutes())}${two(at.getUTCSeconds())}.00`;
  const part = (v: number, digits: number, plus: string, minus: string) => `${String(Math.floor(Math.abs(v))).padStart(digits, '0')}${((Math.abs(v) % 1) * 60).toFixed(4).padStart(7, '0')},${v < 0 ? minus : plus}`;
  const body = `GPGGA,${time},${part(attr(d, 'lat', -10.9472), 2, 'N', 'S')},${part(attr(d, 'lng', -37.0731), 3, 'E', 'W')},1,08,1.0,5.0,M,0.0,M,,`;
  const sum = [...body].reduce((x, ch) => x ^ ch.charCodeAt(0), 0);
  return `$${body}*${sum.toString(16).toUpperCase().padStart(2, '0')}\r\n`;
};
/** Quem está do outro lado de uma Serial por software. */
const serialPeer = (c: Ctx, self: Self) => c.devices.list.find((d) => d.pins.TX === c.io.pin(self.args[0]) || d.pins.TXD === c.io.pin(self.args[0])) ?? null;
const serialFill = (c: Ctx, self: Self) => {
  const d = serialPeer(c, self);
  if (d?.kind !== 'sensor.gps' || !self.data.on) return;
  const second = Math.floor(c.io.timeMs() / 1000);
  if (self.data.second === second) return;
  self.data.second = second;
  if (self.bytes.length < 200) self.bytes.push(...[...gpsText(d, c.devices.now())].map((ch) => ch.charCodeAt(0)));
};

const time = (pick: (d: Date) => number) => m(0, 'int', (c, self) => (self.data.time ? pick(new Date(self.data.time)) : rtc(c, self) ? pick(new Date(c.devices.now().getTime() + (self.data.offset ?? 0))) : 0));
const TIME_PARTS: Record<string, HostMethod> = {
  hour: time((d) => d.getHours()), minute: time((d) => d.getMinutes()), second: time((d) => d.getSeconds()),
  day: time((d) => d.getDate()), month: time((d) => d.getMonth() + 1), year: time((d) => d.getFullYear()), dayOfTheWeek: time((d) => d.getDay()),
};
const reading = (key: string) => m(0, 'float', (_c, self) => self.data[key] ?? 0);
const fill = (c: Ctx, handle: number | undefined, data: Record<string, number>) => {
  const event = handle === undefined ? undefined : c.objects.get(handle);
  if (event) Object.assign(event.data, data);
};
const i2cBegin = (of: (c: Ctx, self: Self) => BenchDevice | null) => m([0, 3], 'int', (c, self) => of(c, self) !== null);
const expanderMethods = (of: (c: Ctx, self: Self) => BenchDevice | null, name: (pin: number) => string): Record<string, HostMethod> => ({
  pinMode: m(2, null, (c, self, [pin, mode]) => {
    const d = of(c, self);
    self.data[`mode${pin}`] = mode;
    if (d) c.devices.outputs[`${d.id}/${name(pin)}`] = mode === 1 ? 0 : Number.NaN;
  }),
  digitalWrite: m(2, null, (c, self, [pin, high]) => {
    const d = of(c, self);
    if (d) c.devices.outputs[`${d.id}/${name(pin)}`] = high ? 1 : 0;
  }),
  digitalRead: m(1, 'int', (c, self, [pin]) => {
    const d = of(c, self);
    const volts = d ? c.devices.inputs[`${d.id}/${name(pin)}`] : undefined;
    return volts === undefined ? 1 : volts > 2;
  }),
});

/** As bibliotecas que o aluno usa. Cada uma fala com a peça que está de fato ligada na bancada. */
export const HOST_CLASSES: HostClass[] = [
  {
    names: ['Wire', 'TwoWire'],
    ctor: [0, 0],
    methods: {
      ...nothing('begin', 'setClock', 'end'),
      beginTransmission: m(1, null, (_c, self, [address]) => void ((self.data.to = address), (self.data.sent = 0), drawingsOf(self).splice(0))),
      write: m(1, 'int', (_c, self, [byte]) => (drawingsOf(self).push(byte & 0xff), 1)),
      endTransmission: m([0, 1], 'int', (c, self) => {
        const chip = c.devices.i2c(self.data.to);
        chip?.write([...drawingsOf(self)]);
        return chip ? 0 : 2;
      }),
      requestFrom: m([2, 3], 'int', (c, self, [address, count]) => {
        const chip = c.devices.i2c(address);
        self.bytes = chip ? Array.from({ length: Math.min(32, count) }, () => chip.read()) : [];
        return self.bytes.length;
      }),
      available: m(0, 'int', (_c, self) => self.bytes.length),
      read: m(0, 'int', (_c, self) => self.bytes.shift() ?? -1),
    },
  },
  { names: ['SPI'], ctor: [0, 0], methods: nothing('begin', 'end', 'setClockDivider', 'setDataMode', 'setBitOrder') },
  {
    names: ['DHT'],
    ctor: [2, 3],
    methods: {
      ...nothing('begin'),
      readTemperature: m([0, 2], 'float', (c, self, [f]) => { const t = attr(dht(c, self), 'tempC', 25); return f ? fahrenheit(t) : t; }),
      readHumidity: m([0, 1], 'float', (c, self) => attr(dht(c, self), 'humidityPct', 60)),
      computeHeatIndex: m([2, 3], 'float', (_c, _self, [t, h, f]) => { const x = f === 0 ? fahrenheit(t) : t; const i = 0.5 * (x + 61 + (x - 68) * 1.2 + h * 0.094); return f === 0 ? (i - 32) / 1.8 : i; }),
    },
  },
  { names: ['OneWire'], ctor: [1, 1], methods: nothing('reset') },
  {
    names: ['DallasTemperature'],
    ctor: [1, 1],
    methods: {
      ...nothing('begin', 'requestTemperatures', 'setResolution'),
      getTempCByIndex: m(1, 'float', (c, self) => or(attr(ds18(c, self), 'tempC', 25), -127)),
      getTempFByIndex: m(1, 'float', (c, self) => fahrenheit(or(attr(ds18(c, self), 'tempC', 25), -127))),
      getDeviceCount: m(0, 'int', (c, self) => Number(ds18(c, self) !== null)),
    },
  },
  {
    names: ['LiquidCrystal_I2C'],
    ctor: [3, 4],
    methods: {
      init: m([0, 2], null, lcdClear), begin: m([0, 3], null, lcdClear), clear: m(0, null, lcdClear),
      backlight: m(0, null, (c, self) => { self.data.light = 1; lcdShow(c, self); }),
      noBacklight: m(0, null, (c, self) => { self.data.light = 0; lcdShow(c, self); }),
      home: m(0, null, (_c, self) => void (self.data.at = 0)),
      setCursor: m(2, null, (_c, self, [col, row]) => void (self.data.at = Math.max(0, Math.min(3, row)) * 40 + Math.max(0, Math.min(39, col)))),
      write: m(1, null, (c, self, [code]) => lcdPut(c, self, code)),
      scrollDisplayLeft: m(0, null, (c, self) => { self.data.shift = ((self.data.shift ?? 0) + 1) % 40; lcdShow(c, self); }),
      scrollDisplayRight: m(0, null, (c, self) => { self.data.shift = ((self.data.shift ?? 0) + 39) % 40; lcdShow(c, self); }),
      ...nothing('createChar', 'cursor', 'noCursor', 'blink', 'noBlink', 'display', 'noDisplay', 'setBacklight'),
    },
    text: lcdPut,
  },
  screenClass(['Adafruit_SSD1306', 'Adafruit_SH1106G'], [2, 6], onBus(['display.oled.ssd1306'], 'o display OLED'), true, [128, 64]),
  screenClass(['Adafruit_PCD8544'], [3, 5], byCs('display.nokia5110'), true, [84, 48]),
  screenClass(['Adafruit_ST7735', 'Adafruit_ST7789'], [2, 5], byCs('display.tft'), false, [128, 160]),
  screenClass(['Adafruit_ILI9341'], [2, 6], byCs('display.tft'), false, [240, 320]),
  screenClass(['Adafruit_GC9A01A'], [2, 5], byCs('display.tft.round'), false, [240, 240]),
  {
    names: ['TM1637Display'],
    ctor: [2, 3],
    methods: {
      ...nothing('setBrightness'),
      clear: m(0, null, (c, self) => { const d = tm(c, self); self.bytes = [0, 0, 0, 0]; if (d) c.devices.show(d.id, { kind: 'digits', segments: [0, 0, 0, 0] }); }),
      showNumberDec: m([1, 4], null, (c, self, [n, zeros, length, at]) => tmNumber(c, self, n, 0, Boolean(zeros), length ?? 4, at ?? 0)),
      showNumberDecEx: m([2, 5], null, (c, self, [n, dots, zeros, length, at]) => tmNumber(c, self, n, dots, Boolean(zeros), length ?? 4, at ?? 0)),
    },
  },
  {
    names: ['LedControl'],
    ctor: [3, 4],
    methods: {
      shutdown: m(2, null, (c, self, [, off]) => { self.data.on = off ? 0 : 1; matrixShow(c, self); }),
      clearDisplay: m(1, null, (c, self) => { self.bytes = new Array(8).fill(0); matrixShow(c, self); }),
      setLed: m(4, null, (c, self, [, row, col, on]) => { const bit = 0x80 >> col; self.bytes[row] = on ? (self.bytes[row] ?? 0) | bit : (self.bytes[row] ?? 0) & ~bit; matrixShow(c, self); }),
      setRow: m(3, null, (c, self, [, row, value]) => { self.bytes[row] = value & 255; matrixShow(c, self); }),
      setColumn: m(3, null, (c, self, [, col, value]) => { for (let r = 0; r < 8; r++) { const bit = 0x80 >> col; self.bytes[r] = (value >> (7 - r)) & 1 ? (self.bytes[r] ?? 0) | bit : (self.bytes[r] ?? 0) & ~bit; } matrixShow(c, self); }),
      ...nothing('setIntensity', 'setScanLimit'),
    },
  },
  {
    names: ['Adafruit_NeoPixel'],
    ctor: [2, 3],
    methods: {
      ...nothing('begin'),
      show: m(0, null, (c, self) => {
        const d = strip(c, self);
        const k = (self.data.bright ?? 255) / 255;
        const dim = (v: number) => (Math.round(((v >> 16) & 255) * k) << 16) | (Math.round(((v >> 8) & 255) * k) << 8) | Math.round((v & 255) * k);
        if (d) c.devices.show(d.id, { kind: 'pixels', colors: self.bytes.map(dim) });
      }),
      clear: m(0, null, (_c, self) => void (self.bytes = new Array(self.args[0]).fill(0))),
      setBrightness: m(1, null, (_c, self, [b]) => void (self.data.bright = b & 255)),
      setPixelColor: m([2, 4], null, (_c, self, [i, a, g, b]) => { if (i >= 0 && i < self.args[0]) self.bytes[i] = g === undefined ? a : ((a & 255) << 16) | ((g & 255) << 8) | (b & 255); }),
      getPixelColor: m(1, 'ulong', (_c, self, [i]) => self.bytes[i] ?? 0),
      fill: m([0, 3], null, (_c, self, [color, from, count]) => { for (let i = from ?? 0; i < (count ? (from ?? 0) + count : self.args[0]); i++) self.bytes[i] = color ?? 0; }),
      numPixels: m(0, 'int', (_c, self) => self.args[0]),
      Color: m([3, 4], 'ulong', (_c, _self, [r, g, b]) => ((r & 255) << 16) | ((g & 255) << 8) | (b & 255)),
      ColorHSV: m([1, 3], 'ulong', (_c, _self, [hue, sat, val]) => {
        const [h, s, v] = [((hue & 0xffff) / 65536) * 6, (sat ?? 255) / 255, val ?? 255];
        const f = (n: number) => { const k = (n + h) % 6; return Math.round(v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); };
        return (f(5) << 16) | (f(3) << 8) | f(1);
      }),
      gamma32: m(1, 'ulong', (_c, _self, [v]) => v),
    },
  },
  {
    names: ['Keypad'],
    ctor: [5, 5],
    methods: {
      getKey: m(0, 'int', (c, self) => { const k = keyDown(c, self); const fresh = k !== 0 && k !== self.data.last; self.data.last = k; return fresh ? k : 0; }),
      waitForKey: m(0, 'int', (c, self) => keyDown(c, self)),
      getState: m(0, 'int', (c, self) => (keyDown(c, self) ? 1 : 0)),
      isPressed: m(1, 'int', (c, self, [k]) => keyDown(c, self) === k),
      ...nothing('setDebounceTime', 'setHoldTime'),
    },
  },
  {
    names: ['HX711'],
    ctor: [0, 0],
    methods: {
      begin: m([2, 3], null, (_c, self, [dt, sck]) => void Object.assign(self.data, { dt, sck, scale: 1, offset: 0 })),
      is_ready: m(0, 'int', (c, self) => scale(c, self) !== null),
      wait_ready_timeout: m([0, 2], 'int', (c, self) => scale(c, self) !== null),
      set_scale: m([0, 1], null, (_c, self, [k]) => void (self.data.scale = k ?? 1)),
      get_scale: m(0, 'float', (_c, self) => self.data.scale),
      tare: m([0, 1], null, (c, self) => void (self.data.offset = scaleRaw(c, self))),
      set_offset: m(1, null, (_c, self, [o]) => void (self.data.offset = o)),
      get_offset: m(0, 'long', (_c, self) => self.data.offset),
      read: m(0, 'long', scaleRaw), read_average: m([0, 1], 'long', scaleRaw),
      get_value: m([0, 1], 'float', (c, self) => scaleRaw(c, self) - self.data.offset),
      get_units: m([0, 1], 'float', (c, self) => (scaleRaw(c, self) - self.data.offset) / self.data.scale),
      ...nothing('power_down', 'power_up'),
    },
  },
  {
    names: ['RTC_DS3231', 'RTC_DS1307'],
    ctor: [0, 0],
    methods: {
      begin: i2cBegin(rtc),
      lostPower: m(0, 'int', () => 0), isrunning: m(0, 'int', () => 1),
      // Com a data da compilação vale o relógio do computador; com números, a hora pedida
      adjust: m([1, 6], null, (c, self, [y, mo, d, h, mi, s]) => void (self.data.offset = mo === undefined ? 0 : new Date(y, mo - 1, d, h ?? 0, mi ?? 0, s ?? 0).getTime() - c.devices.now().getTime())),
      getTemperature: m(0, 'float', () => 24),
      now: m(1, null, (c, self, [event]) => fill(c, event, { time: rtc(c, self) ? c.devices.now().getTime() + (self.data.offset ?? 0) : Date.UTC(2000, 0, 1, 12) })),
      ...Object.fromEntries(Object.entries(TIME_PARTS).map(([k, v]) => [`now.${k}`, v])),
    },
  },
  { names: ['DateTime'], ctor: [0, 0], methods: TIME_PARTS },
  {
    names: ['Adafruit_MPU6050'],
    ctor: [0, 0],
    methods: {
      begin: i2cBegin(imu),
      getEvent: m(3, 'int', (c, self, [a, g, t]) => {
        const d = imu(c, self);
        if (!d) return 0;
        const [x, y, z] = gravity(d).map((v) => v * 9.80665);
        fill(c, a, { 'acceleration.x': x, 'acceleration.y': y, 'acceleration.z': z });
        fill(c, g, { 'gyro.x': 0, 'gyro.y': 0, 'gyro.z': (attr(d, 'spinDps') * Math.PI) / 180 });
        fill(c, t, { temperature: attr(d, 'tempC', 25) });
        return 1;
      }),
      ...nothing('setAccelerometerRange', 'setGyroRange', 'setFilterBandwidth'),
    },
  },
  {
    names: ['sensors_event_t'],
    ctor: [0, 0],
    methods: Object.fromEntries(['acceleration.x', 'acceleration.y', 'acceleration.z', 'gyro.x', 'gyro.y', 'gyro.z', 'temperature', 'relative_humidity'].map((k) => [k, reading(k)])),
  },
  {
    names: ['Adafruit_BMP280', 'Adafruit_BME280', 'Adafruit_BMP085'],
    ctor: [0, 1],
    methods: {
      begin: i2cBegin(bmp),
      readTemperature: m(0, 'float', (c, self) => attr(bmp(c, self), 'tempC', 25)),
      readPressure: m(0, 'float', (c, self) => pressure(bmp(c, self))),
      readHumidity: m(0, 'float', (c, self) => attr(bmp(c, self), 'humidityPct', 50)),
      readAltitude: m([0, 1], 'float', (c, self, [sea]) => 44330 * (1 - (pressure(bmp(c, self)) / 100 / (sea ? (sea > 2000 ? sea / 100 : sea) : 1013.25)) ** 0.1903)),
      ...nothing('setSampling'),
    },
  },
  {
    names: ['Adafruit_SHT31'],
    ctor: [0, 1],
    methods: { begin: i2cBegin(sht), readTemperature: m(0, 'float', (c, self) => attr(sht(c, self), 'tempC')), readHumidity: m(0, 'float', (c, self) => attr(sht(c, self), 'humidityPct')), ...nothing('heater') },
  },
  {
    names: ['Adafruit_AHTX0'],
    ctor: [0, 0],
    methods: { begin: i2cBegin(sht), getEvent: m(2, 'int', (c, self, [h, t]) => { const d = sht(c, self); fill(c, h, { relative_humidity: attr(d, 'humidityPct') }); fill(c, t, { temperature: attr(d, 'tempC') }); return d !== null; }) },
  },
  {
    names: ['VL53L0X', 'VL53L1X'],
    ctor: [0, 0],
    methods: {
      init: i2cBegin(tof),
      readRangeSingleMillimeters: m(0, 'long', (c, self) => or(attr(tof(c, self), 'distanceCm', 30) * 10, 65535)),
      readRangeContinuousMillimeters: m(0, 'long', (c, self) => or(attr(tof(c, self), 'distanceCm', 30) * 10, 65535)),
      read: m(0, 'long', (c, self) => or(attr(tof(c, self), 'distanceCm', 30) * 10, 65535)),
      timeoutOccurred: m(0, 'int', (c, self) => tof(c, self) === null),
      ...nothing('setTimeout', 'startContinuous', 'stopContinuous', 'setMeasurementTimingBudget', 'setDistanceMode'),
    },
  },
  {
    names: ['Adafruit_TCS34725'],
    ctor: [0, 2],
    methods: {
      begin: i2cBegin(tcs),
      getRawData: m(4, null, (c, self, refs) => {
        const d = tcs(c, self);
        const [r, g, b] = d ? (SURFACE_RGB[String(d.attrs.surface)] ?? SURFACE_RGB.branco) : [0, 0, 0];
        [r, g, b, r + g + b].forEach((v, i) => poke(c, refs[i], Math.round(v * 9000)));
      }),
      ...nothing('setInterrupt', 'enable', 'disable'),
    },
  },
  { names: ['BH1750'], ctor: [0, 1], methods: { begin: i2cBegin(light), readLightLevel: m(0, 'float', (c, self) => or(attr(light(c, self), 'lux'), -1)), ...yes('measurementReady') } },
  {
    names: ['Adafruit_INA219'],
    ctor: [0, 1],
    methods: {
      begin: i2cBegin(ina),
      getBusVoltage_V: m(0, 'float', (c, self) => attr(ina(c, self), 'busV')),
      getCurrent_mA: m(0, 'float', (c, self) => attr(ina(c, self), 'currentMa')),
      getPower_mW: m(0, 'float', (c, self) => attr(ina(c, self), 'currentMa') * attr(ina(c, self), 'busV')),
      getShuntVoltage_mV: m(0, 'float', (c, self) => attr(ina(c, self), 'currentMa') / 10),
      ...nothing('setCalibration_32V_2A', 'setCalibration_32V_1A', 'setCalibration_16V_400mA'),
    },
  },
  { names: ['Adafruit_MLX90614'], ctor: [0, 0], methods: { begin: i2cBegin(mlx), readObjectTempC: m(0, 'float', (c, self) => attr(mlx(c, self), 'objectC')), readAmbientTempC: m(0, 'float', (c, self) => attr(mlx(c, self), 'tempC', 25)) } },
  {
    names: ['QMC5883LCompass', 'HMC5883L'],
    ctor: [0, 0],
    methods: { init: i2cBegin(compass), ...nothing('read', 'setCalibration'), getAzimuth: m(0, 'int', (c, self) => or(attr(compass(c, self), 'headingDeg'), 0)) },
  },
  { names: ['MAX6675'], ctor: [3, 3], methods: { ...nothing('begin'), readCelsius: m(0, 'float', (c, self) => attr(thermo(c, self), 'tempC')), readFahrenheit: m(0, 'float', (c, self) => fahrenheit(attr(thermo(c, self), 'tempC'))) } },
  {
    names: ['Adafruit_ADS1115', 'Adafruit_ADS1015'],
    ctor: [0, 1],
    methods: {
      begin: i2cBegin(adc),
      readADC_SingleEnded: m(1, 'int', (c, self, [ch]) => { const d = adc(c, self); return d ? Math.round((c.devices.volts(d, `A${ch}`) / 6.144) * 32767) : 0; }),
      computeVolts: m(1, 'float', (_c, _self, [raw]) => (raw * 6.144) / 32767),
      ...nothing('setGain'),
    },
  },
  {
    names: ['Adafruit_MCP3008'],
    ctor: [0, 0],
    methods: {
      begin: m([1, 4], 'int', (c, self, args) => { self.data.cs = args.length === 4 ? args[3] : args[0]; return spiAdc(c, self) !== null; }),
      readADC: m(1, 'int', (c, self, [ch]) => { const d = spiAdc(c, self); return d ? Math.round((c.devices.volts(d, `CH${ch}`) / 5) * 1023) : 0; }),
    },
  },
  { names: ['Adafruit_MCP4725'], ctor: [0, 0], methods: { begin: i2cBegin(dac), setVoltage: m([1, 3], 'int', (c, self, [v]) => { const d = dac(c, self); if (d) c.devices.outputs[`${d.id}/OUT`] = Math.max(0, Math.min(4095, v)) / 4095; return d !== null; }) } },
  {
    names: ['Adafruit_PWMServoDriver'],
    ctor: [0, 1],
    methods: {
      ...nothing('begin', 'setOscillatorFrequency', 'sleep', 'wakeup'),
      setPWMFreq: m(1, null, (_c, self, [hz]) => void (self.data.hz = hz)), setPWM: m(3, null, (c, self, [ch, on, off]) => servoChannel(c, self, ch, (off - on) / 4096)),
      setPin: m([2, 3], null, (c, self, [ch, v]) => servoChannel(c, self, ch, v / 4095)),
      writeMicroseconds: m(2, null, (c, self, [ch, us]) => servoChannel(c, self, ch, (us * (self.data.hz ?? 50)) / 1e6)),
    },
  },
  { names: ['PCF8574'], ctor: [1, 3], methods: { begin: i2cBegin(expander), ...expanderMethods(expander, (p) => `P${p}`) } },
  { names: ['Adafruit_MCP23X17', 'Adafruit_MCP23017'], ctor: [0, 0], methods: { begin_I2C: i2cBegin(mcp), begin: i2cBegin(mcp), ...expanderMethods(mcp, (p) => `GP${p < 8 ? 'A' : 'B'}${p % 8}`) } },
  {
    names: ['IrReceiver'],
    ctor: [0, 0],
    methods: {
      begin: m([1, 2], null, (_c, self, [pin]) => void (self.args = [pin])),
      decode: m(0, 'int', irArrived),
      'decodedIRData.command': m(0, 'int', (_c, self) => REMOTE[self.data.key ?? 0]),
      'decodedIRData.decodedRawData': m(0, 'ulong', (_c, self) => REMOTE_RAW[self.data.key ?? 0]),
      ...nothing('resume'),
    },
  },
  {
    names: ['IRrecv'],
    ctor: [1, 1],
    methods: { ...nothing('enableIRIn', 'resume'), decode: m(1, 'int', (c, self, [event]) => { const ok = irArrived(c, self); if (ok) fill(c, event, { value: REMOTE_RAW[self.data.key] }); return ok; }) },
  },
  { names: ['decode_results'], ctor: [0, 0], methods: { value: m(0, 'ulong', (_c, self) => self.data.value ?? 0) } },
  {
    names: ['MFRC522'],
    ctor: [1, 2],
    methods: {
      ...nothing('PCD_Init', 'PICC_HaltA', 'PCD_StopCrypto1', 'PCD_DumpVersionToSerial'),
      PICC_IsNewCardPresent: m(0, 'int', (c, self) => { const now = Boolean(rfid(c, self)?.attrs.active); const fresh = now && !self.data.held; self.data.held = Number(now); return fresh; }),
      PICC_ReadCardSerial: m(0, 'int', (c, self) => Boolean(rfid(c, self)?.attrs.active)),
      'uid.size': m(0, 'int', () => CARD.length),
      'uid.uidByte': m(1, 'int', (_c, _self, [i]) => CARD[i] ?? 0),
    },
  },
  {
    names: ['SoftwareSerial'],
    ctor: [2, 3],
    methods: {
      begin: m(1, null, (_c, self) => void (self.data.on = 1)),
      available: m(0, 'int', (c, self) => (serialFill(c, self), self.bytes.length)),
      read: m(0, 'int', (c, self) => (serialFill(c, self), self.bytes.shift() ?? -1)),
      peek: m(0, 'int', (c, self) => (serialFill(c, self), self.bytes[0] ?? -1)),
      write: m(1, null, (c, self, [v]) => softwarePut(c, self, v)),
      ...nothing('listen', 'flush', 'end'),
    },
    text: softwarePut,
  },
  {
    names: ['TinyGPSPlus'],
    ctor: [0, 0],
    methods: {
      encode: m(1, 'int', (c, self, [ch]) => { if (ch !== 10) return 0; const d = c.devices.list.find((x) => x.kind === 'sensor.gps'); if (d) Object.assign(self.data, { ok: 1, fresh: 1, lat: attr(d, 'lat', -10.9472), lng: attr(d, 'lng', -37.0731) }); return d !== undefined; }),
      'location.lat': reading('lat'), 'location.lng': reading('lng'),
      'location.isValid': m(0, 'int', (_c, self) => self.data.ok ?? 0),
      'location.isUpdated': m(0, 'int', (_c, self) => { const f = self.data.fresh ?? 0; self.data.fresh = 0; return f; }),
      'satellites.value': m(0, 'int', (_c, self) => (self.data.ok ? 8 : 0)), 'speed.kmph': reading('speed'), 'altitude.meters': reading('altitude'),
    },
  },
  {
    names: ['MAX30105'],
    ctor: [0, 0],
    methods: {
      begin: i2cBegin(heart),
      getIR: m(0, 'long', (c, self) => { const d = heart(c, self); return d?.attrs.active ? 80_000 + 900 * heartWave(c.io.timeMs(), attr(d, 'bpm', 75)) : 900; }),
      getRed: m(0, 'long', (c, self) => { const d = heart(c, self); return d?.attrs.active ? 60_000 + 700 * heartWave(c.io.timeMs(), attr(d, 'bpm', 75)) : 700; }),
      ...nothing('setup', 'setPulseAmplitudeRed', 'setPulseAmplitudeGreen', 'setPulseAmplitudeIR'),
    },
  },
  { names: ['Adafruit_MPR121'], ctor: [0, 0], methods: { begin: i2cBegin(touch), touched: m(0, 'int', (c, self) => { const d = touch(c, self); let bits = 0; for (let i = 0; i < 12; i++) if (d?.attrs[`key${i + 1}`]) bits |= 1 << i; return bits; }) } },
  {
    names: ['Stepper'],
    ctor: [3, 5],
    methods: {
      setSpeed: m(1, null, (_c, self, [rpm]) => void (self.data.rpm = rpm)),
      // step() é um laço escrito na biblioteca do código, que pede aqui cada passo
      '#advance': m(1, 'int', (_c, self, [dir]) => { self.data.at = ((self.data.at ?? 0) + (dir < 0 ? 3 : 1)) % 4; return self.args.length === 3 ? [1, 3, 2, 0][self.data.at] : [0b0101, 0b0110, 0b1010, 0b1001][self.data.at]; }),
      '#pin': m(1, 'int', (_c, self, [i]) => self.args[i + 1] ?? -1),
      // Em centésimos de milissegundo, para caber em um int
      '#wait': m(0, 'int', (_c, self) => Math.round(Math.max(20, Math.min(32_000, 6e6 / self.args[0] / Math.max(0.01, self.data.rpm ?? 5))))),
    },
  },
];

function drawingsOf(self: Self): number[] {
  const own = self as Self & { out?: number[] };
  return (own.out ??= []);
}
function servoChannel(c: Ctx, self: Self, channel: number, duty: number): void {
  const d = pca(c, self);
  if (!d) return;
  const key = `${d.id}/CH${channel}`;
  c.devices.outputs[key] = Math.max(0, Math.min(1, duty));
  const us = (duty * 1e6) / (self.data.hz ?? 50);
  if (us >= 400 && us <= 2700) c.devices.servos[key] = Math.round(Math.max(0, Math.min(180, ((us - 500) / 2000) * 180)));
}
function softwarePut(c: Ctx, self: Self, code: number): void {
  const d = c.devices.list.find((x) => x.pins.RX === c.io.pin(self.args[1]) || x.pins.RXD === c.io.pin(self.args[1]));
  if (!d) return;
  const own = self as Self & { line?: string };
  if (code !== 10) own.line = (own.line ?? '') + (code === 13 ? '' : String.fromCharCode(code));
  if (code === 10 && own.line) {
    c.io.note(`${d.kind === 'module.bluetooth.hc05' ? 'celular' : 'módulo'} recebeu: ${own.line}`);
    own.line = '';
  }
}
/** Onda do pulso, de 0 a 1, com a batida forte no começo. */
export function heartWave(ms: number, bpm: number): number {
  const t = ((ms / 60_000) * bpm) % 1;
  return Math.exp(-((t - 0.12) ** 2) / 0.004) + 0.3 * Math.exp(-((t - 0.38) ** 2) / 0.006);
}

const byName = new Map(HOST_CLASSES.flatMap((k) => k.names.map((n) => [n, k] as const)));
export const hostClass = (name: string): HostClass | undefined => byName.get(name);
/** Objetos que já existem sem ninguém declarar. */
export const HOST_BUILTINS = ['Wire', 'SPI', 'IrReceiver'];
export const methodIndex = (k: HostClass, name: string): number => Object.keys(k.methods).indexOf(name);

export const HOST_CONSTANTS: Record<string, number> = {
  DHT11: 11, DHT12: 12, DHT21: 21, DHT22: 22, AM2301: 21,
  NEO_GRB: 0x52, NEO_RGB: 0x06, NEO_KHZ800: 0, NEO_KHZ400: 0x100,
  SSD1306_SWITCHCAPVCC: 2, SSD1306_WHITE: 1, SSD1306_BLACK: 0, SSD1306_INVERSE: 1, WHITE: 1, BLACK: 0, SH110X_WHITE: 1, SH110X_BLACK: 0,
  INITR_BLACKTAB: 0, INITR_GREENTAB: 0, INITR_REDTAB: 0,
  ST77XX_BLACK: 0, ST77XX_WHITE: 0xffff, ST77XX_RED: 0xf800, ST77XX_GREEN: 0x07e0, ST77XX_BLUE: 0x001f, ST77XX_YELLOW: 0xffe0, ST77XX_CYAN: 0x07ff, ST77XX_MAGENTA: 0xf81f, ST77XX_ORANGE: 0xfc00,
  ILI9341_BLACK: 0, ILI9341_WHITE: 0xffff, ILI9341_RED: 0xf800, ILI9341_GREEN: 0x07e0, ILI9341_BLUE: 0x001f, ILI9341_YELLOW: 0xffe0, ILI9341_CYAN: 0x07ff, ILI9341_MAGENTA: 0xf81f, ILI9341_ORANGE: 0xfd20,
  GC9A01A_BLACK: 0, GC9A01A_WHITE: 0xffff, GC9A01A_RED: 0xf800, GC9A01A_GREEN: 0x07e0, GC9A01A_BLUE: 0x001f, GC9A01A_YELLOW: 0xffe0,
  MPU6050_RANGE_2_G: 0, MPU6050_RANGE_4_G: 1, MPU6050_RANGE_8_G: 2, MPU6050_RANGE_16_G: 3, MPU6050_RANGE_250_DEG: 0, MPU6050_RANGE_500_DEG: 1, MPU6050_BAND_21_HZ: 4,
  TCS34725_INTEGRATIONTIME_50MS: 0, TCS34725_GAIN_4X: 1, TCS34725_GAIN_1X: 0, GAIN_TWOTHIRDS: 0, GAIN_ONE: 1,
  ENABLE_LED_FEEDBACK: 1, DISABLE_LED_FEEDBACK: 0, NO_KEY: 0, MCP4725_DEFAULT_ADDRESS: 0x60,
  LSBFIRST: 0, MSBFIRST: 1,
};

/** Liga as chamadas do programa às peças da bancada. */
export class HostBridge {
  private readonly objects = new Map<number, Self>();
  private readonly found = new WeakMap<Self, { list: BenchDevice[]; device: BenchDevice | null }>();
  private readonly told = new Set<string>();
  private readonly ctx: Ctx;

  constructor(
    private readonly io: HostIo,
    readonly devices: BenchDevices,
  ) {
    this.ctx = {
      io,
      devices,
      objects: this.objects,
      find: (self, kinds, fits, missing) => {
        const known = this.found.get(self);
        if (known?.list === devices.list) return known.device;
        const device = devices.list.find((d) => kinds.includes(d.kind) && fits(d)) ?? null;
        this.found.set(self, { list: devices.list, device });
        if (!device && !this.told.has(missing)) {
          this.told.add(missing);
          io.note(missing);
        }
        return device;
      },
    };
  }

  reset(): void {
    this.objects.clear();
    this.told.clear();
    this.devices.reset();
  }

  /** Texto digitado no monitor chega também ao módulo Bluetooth. */
  typed(text: string): void {
    for (const self of this.objects.values()) {
      if (self.cls !== 'SoftwareSerial' || serialPeer(this.ctx, self)?.kind !== 'module.bluetooth.hc05') continue;
      for (const ch of text) if (self.bytes.length < 64) self.bytes.push(ch.charCodeAt(0) & 255);
    }
  }

  char(code: number): void {
    const self = this.objects.get(this.io.memory()[HOST.out]);
    if (self) hostClass(self.cls)?.text?.(this.ctx, self, code);
  }

  /** Trocou o destino do texto: o que estava na tela anterior aparece. */
  flush(): void {
    const self = this.objects.get(this.io.memory()[HOST.out]);
    if (self) flushText(this.ctx, self);
  }

  /** op 0 cria o objeto: o primeiro valor é a classe. As demais são os métodos, na ordem da lista. */
  call(op: number): void {
    const memory = this.io.memory();
    const view = new DataView(memory.buffer, memory.byteOffset);
    const handle = memory[HOST.handle];
    const args = Array.from({ length: memory[HOST.count] }, (_, i) => view.getFloat32(HOST.args + i * 4, true));
    if (op === 0) {
      const [cls, ...rest] = args;
      this.objects.set(handle, { cls: HOST_CLASSES[cls].names[0], args: rest, data: {}, bytes: [] });
      return;
    }
    const self = this.objects.get(handle);
    const method = self && Object.values(hostClass(self.cls)!.methods)[op - 1];
    if (!self || !method) return;
    const result = Number(method.run(this.ctx, self, args) ?? 0);
    if (method.returns === 'float') view.setFloat32(HOST.result, result, true);
    else view.setInt32(HOST.result, result | 0, true);
  }
}
