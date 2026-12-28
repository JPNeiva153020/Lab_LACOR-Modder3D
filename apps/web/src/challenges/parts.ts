/** Como cada peça entra em um projeto de cenário. */
export interface PartUse {
  componentId: string;
  label: string;
  /** Completa "Esta peça…": ajuda a escolher e explica a escolha errada. */
  does: string;
  /** Ajuste da peça que o cenário muda, com o nome do que é medido. Só sensores. */
  attr?: string;
  shows?: string;
  unit?: string;
  /** Pino de sinal e o tipo de pino do Arduino em que ele vai. */
  signal: string;
  kind: 'analog' | 'digital';
  /** Pino do Arduino usado nas soluções. Só saídas. */
  pin?: string;
  power?: string;
  ground: string;
  attrs?: Record<string, string | number | boolean>;
}

const VG = { power: 'VCC', ground: 'GND' };

export const PART_USES = {
  chuva: { componentId: 'sensor.rain', label: 'Sensor de chuva', does: 'sente gotas de água que caem na placa', attr: 'wetPct', shows: 'Água na placa', unit: '%', signal: 'AO', kind: 'analog', ...VG },
  agua: { componentId: 'sensor.water', label: 'Sensor de nível de água', does: 'mede até onde a água sobe em um recipiente', attr: 'levelPct', shows: 'Nível da água', unit: '%', signal: 'S', kind: 'analog', ...VG },
  solo: { componentId: 'sensor.soil', label: 'Sensor de umidade do solo', does: 'mede a umidade da terra em volta dele', attr: 'moisturePct', shows: 'Umidade da terra', unit: '%', signal: 'AOUT', kind: 'analog', ...VG },
  gas: { componentId: 'sensor.gas.mq2', label: 'Sensor de gás MQ-2', does: 'sente gás de cozinha e fumaça', attr: 'gasPct', shows: 'Gás no ar', unit: '%', signal: 'AO', kind: 'analog', ...VG },
  fogo: { componentId: 'sensor.flame', label: 'Sensor de chama', does: 'enxerga a luz infravermelha do fogo', attr: 'flamePct', shows: 'Fogo à frente', unit: '%', signal: 'AO', kind: 'analog', ...VG },
  som: { componentId: 'sensor.sound', label: 'Sensor de som', does: 'ouve o barulho do lugar', attr: 'soundPct', shows: 'Barulho', unit: '%', signal: 'AO', kind: 'analog', ...VG },
  vibra: { componentId: 'sensor.vibration', label: 'Sensor de vibração', does: 'sente quando aquilo em que está preso treme', attr: 'active', shows: 'Tremendo', signal: 'DO', kind: 'digital', ...VG },
  ima: { componentId: 'sensor.reed', label: 'Sensor magnético de porta', does: 'percebe se um ímã está encostado nele', attr: 'active', shows: 'Ímã encostado', signal: 'DO', kind: 'digital', ...VG },
  toque: { componentId: 'sensor.touch', label: 'Sensor de toque', does: 'sente um dedo encostado', attr: 'active', shows: 'Dedo encostado', signal: 'OUT', kind: 'digital', ...VG },
  temp: { componentId: 'sensor.temp.lm35', label: 'Termômetro LM35', does: 'mede a temperatura: cada grau vale 10 mV', attr: 'tempC', shows: 'Temperatura', unit: ' °C', signal: 'OUT', kind: 'analog', ...VG },
  luz: { componentId: 'sensor.light.ky018', label: 'Sensor de luz', does: 'mede a claridade do lugar', attr: 'lightPct', shows: 'Luz', unit: '%', signal: 'SIG', kind: 'analog', ...VG },
  presenca: { componentId: 'sensor.pir.hcsr501', label: 'Sensor de presença PIR', does: 'sente o calor de uma pessoa ou de um bicho se mexendo', attr: 'motion', shows: 'Alguém se mexendo', signal: 'OUT', kind: 'digital', ...VG },
  botao: { componentId: 'input.button.module', label: 'Botão', does: 'sente quando alguém aperta', attr: 'pressed', shows: 'Apertado', signal: 'S', kind: 'digital', ...VG },
  distancia: { componentId: 'sensor.distance.sharp', label: 'Sensor de distância', does: 'mede a que distância está o que há na frente dele', attr: 'distanceCm', shows: 'Distância', unit: ' cm', signal: 'OUT', kind: 'analog', ...VG },
  ar: { componentId: 'sensor.gas.mq135', label: 'Sensor de qualidade do ar', does: 'sente quando o ar está pesado, com gente demais e janela fechada', attr: 'gasPct', shows: 'Ar pesado', unit: '%', signal: 'AO', kind: 'analog', ...VG },
  monoxido: { componentId: 'sensor.gas.mq7', label: 'Sensor de monóxido MQ-7', does: 'sente o gás sem cheiro que sai do escapamento', attr: 'gasPct', shows: 'Monóxido no ar', unit: '%', signal: 'AO', kind: 'analog', ...VG },
  feixe: { componentId: 'sensor.optical', label: 'Sensor de fenda óptica', does: 'percebe quando algo corta um feixe de luz', attr: 'active', shows: 'Feixe cortado', signal: 'S', kind: 'digital', ...VG },
  dial: { componentId: 'input.potentiometer.slide', label: 'Controle deslizante', does: 'diz em que posição uma pessoa o deixou', attr: 'valuePct', shows: 'Posição', unit: '%', signal: 'SIG', kind: 'analog', ...VG },
  inclina: { componentId: 'sensor.tilt', label: 'Sensor de inclinação', does: 'percebe quando aquilo em que está preso tomba', attr: 'active', shows: 'Tombado', signal: 'S', kind: 'digital', ...VG },
  hall: { componentId: 'sensor.hall', label: 'Sensor Hall', does: 'percebe um ímã que chega perto, sem encostar', attr: 'active', shows: 'Ímã por perto', signal: 'S', kind: 'digital', ...VG },
  corrente: { componentId: 'sensor.current', label: 'Sensor de corrente', does: 'mede quanta corrente um aparelho está puxando', attr: 'currentA', shows: 'Corrente', unit: ' A', signal: 'OUT', kind: 'analog', ...VG },
  tensao: { componentId: 'sensor.voltage', label: 'Sensor de tensão', does: 'mede os volts de uma bateria ou de um painel solar', attr: 'inputV', shows: 'Tensão', unit: ' V', signal: 'S', kind: 'analog', power: '+', ground: '-' },
  faixa: { componentId: 'sensor.line.single', label: 'Sensor de linha', does: 'separa o claro do escuro bem à frente dele, a um dedo de distância', attr: 'blackPct', shows: 'Escuro à frente', unit: '%', signal: 'AO', kind: 'analog', ...VG },

  buzzer: { componentId: 'indicator.buzzer.piezo', label: 'Alarme sonoro', does: 'apita', signal: 'POS', kind: 'digital', pin: 'D8', ground: 'NEG' },
  vermelho: { componentId: 'indicator.led.5mm', label: 'LED vermelho', does: 'acende', attrs: { color: 'red' }, signal: 'ANODE', kind: 'digital', pin: 'D11', ground: 'CATHODE' },
  amarelo: { componentId: 'indicator.led.5mm', label: 'LED amarelo', does: 'acende', attrs: { color: 'yellow' }, signal: 'ANODE', kind: 'digital', pin: 'D12', ground: 'CATHODE' },
  verde: { componentId: 'indicator.led.5mm', label: 'LED verde', does: 'acende', attrs: { color: 'green' }, signal: 'ANODE', kind: 'digital', pin: 'D10', ground: 'CATHODE' },
  branco: { componentId: 'indicator.led.5mm', label: 'LED branco', does: 'acende', attrs: { color: 'white' }, signal: 'ANODE', kind: 'digital', pin: 'D6', ground: 'CATHODE' },
  rele: { componentId: 'module.relay.1ch', label: 'Relé', does: 'liga e desliga um aparelho da casa', signal: 'IN', kind: 'digital', pin: 'D7', ...VG },
  vento: { componentId: 'actuator.fan.l9110', label: 'Ventilador', does: 'sopra ar', signal: 'INA', kind: 'digital', pin: 'D5', ...VG },
  tremor: { componentId: 'actuator.motor.vibration', label: 'Motor de vibração', does: 'treme', signal: 'IN', kind: 'digital', pin: 'D13', ...VG },
  servo: { componentId: 'actuator.servo.sg90', label: 'Servo', does: 'gira até um ângulo', signal: 'PWM', kind: 'digital', pin: 'D9', ...VG },
} satisfies Record<string, PartUse>;

export type PartKey = keyof typeof PART_USES;
export const useOf = (key: PartKey): PartUse => PART_USES[key];
export const isPartKey = (key: string): key is PartKey => Object.hasOwn(PART_USES, key);
