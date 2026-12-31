import { PART_BEHAVIOR } from '@lacor/catalog';
import { ldrShare } from '../sim/benchInputs.js';
import type { FirmwareLanguage } from '@lacor/schema';
import type { ProjectLesson } from '../learn/projectLessons.js';
import { useOf, type PartKey } from './parts.js';
import type { Device, Fx, HouseState, SceneId, SpotId } from './places.js';
import type { Challenge, Level, Phase, SensorRole, Want } from './types.js';

/**
 * Modelos de programa dos projetos de cenário. Cada projeto escreve a história, as situações
 * e a aula; o modelo escreve a solução, os números das leituras e as dicas.
 */

/** Número que analogRead entrega quando a peça sente este valor. */
export function readingOf(part: PartKey, value: number): number {
  const use = useOf(part);
  const volts = part === 'luz' ? 5 * ldrShare(value) : PART_BEHAVIOR[use.componentId].volts!({ [use.attr!]: value }, 5)[use.signal];
  return Math.round((volts / 5) * 1023);
}

/** Nível do pino quando a peça digital percebe algo, e como dizer isso. */
const SENSES: Partial<Record<PartKey, ['HIGH' | 'LOW', string]>> = {
  toque: ['HIGH', 'com o dedo encostado'],
  vibra: ['HIGH', 'enquanto treme'],
  presenca: ['HIGH', 'com movimento'],
  feixe: ['HIGH', 'com o feixe cortado'],
  botao: ['LOW', 'com o botão apertado'],
  ima: ['LOW', 'com o ímã encostado'],
  inclina: ['LOW', 'quando tomba'],
  hall: ['LOW', 'com o ímã por perto'],
};

/** Uma condição sobre o sensor de número i. v em unidades reais; sem v, é uma peça digital. */
interface Limit {
  i: number;
  op: '<' | '>';
  v: number;
}
export type Cond = Limit | { i: number; yes: boolean };
export const abaixo = (v: number, i = 0): Limit => ({ i, op: '<', v });
export const acima = (v: number, i = 0): Limit => ({ i, op: '>', v });
export const sim = (i = 0): Cond => ({ i, yes: true });
export const nao = (i = 0): Cond => ({ i, yes: false });

export interface Out {
  part: PartKey;
  device: Device;
  label: string;
  /** Ângulos do servo desligado e ligado, ou a nota do alarme. */
  set: number[];
}
export const saida = (part: PartKey, device: Device, label: string, ...set: number[]): Out => ({
  part, device, label, set: set.length ? set : part === 'servo' ? [0, 90] : [2200],
});

export const sensor = (part: PartKey, spot: SpotId | SpotId[], ask: string, others: [PartKey, PartKey], why: string): SensorRole => ({
  ask, part, options: [part, ...others], spots: Array.isArray(spot) ? spot : [spot], why,
});

/** 1 ligado, 0 desligado, uma faixa, ou null para não conferir. */
type W = 0 | 1 | null | [number, number];
type R = number | boolean;
export type Fala = [say: string, read: R | R[], want: W | W[] | undefined, house: HouseState, secs?: number, settle?: number];
type FxMap = Partial<Record<Fx, number>>;
export const dia = (fx: FxMap = {}): HouseState => ({ sky: 'dia', fx });
export const noite = (fx: FxMap = {}): HouseState => ({ sky: 'noite', fx });
export const chuva = (fx: FxMap = {}): HouseState => ({ sky: 'chuva', fx });

interface Ctx {
  sensors: SensorRole[];
  outs: Out[];
  phases: Fala[];
  is: (c: Cond) => string;
  not: (c: Cond) => string;
  read: (i: number) => string;
  at: (i: number, v: number) => number;
}
interface Made {
  vars?: string[];
  body?: string[];
  /** Expressão que liga cada saída. Se faltar, vale a última. */
  on: string[];
  /** Linhas prontas no lugar das saídas. */
  raw?: string[];
  hints: [string, string];
  /** O que faltar dizer no último empurrão. */
  last: string;
  study?: string;
  lang: [FirmwareLanguage, string];
}
export type Recipe = (x: Ctx) => Made;

const secs = (ms: number) => (ms === 1000 ? '1 segundo' : `${String(ms / 1000).replace('.', ',')} segundos`);

/** Uma pergunta, dois caminhos. */
export const se = (c: Cond): Recipe => (x) => ({
  on: [x.is(c)],
  hints: ['v' in c ? `${useOf(x.sensors[c.i].part).label}: imprima a leitura e veja como ela muda de uma situação para outra.` : 'Este sensor só responde sim ou não. É uma pergunta e dois caminhos.', ''],
  last: `Se ${x.is(c)}, ligue. Senão, desligue.`,
  study: 'v' in c ? 'analogico' : 'digital',
  lang: ['blocks', 'v' in c ? 'Um “se, senão” resolve, e dá para ver a leitura mudar enquanto você testa.' : 'É uma pergunta de sim ou não. Dois blocos encaixados resolvem.'],
});

/** Todas as condições ao mesmo tempo. */
export const juntos = (...cs: Cond[]): Recipe => (x) => ({
  on: [cs.map(x.is).join(' and ')],
  hints: ['São duas perguntas, e as duas respostas precisam ser sim ao mesmo tempo.', ''],
  last: `Junte as duas com “e”: ${cs.map(x.is).join(' and ')}.`,
  study: 'programar',
  lang: ['python', 'O “and” do Python deixa a regra igual à frase que você diria em voz alta.'],
});

/** Basta uma. */
export const qualquer = (...cs: Cond[]): Recipe => (x) => ({
  on: [cs.map(x.is).join(' or ')],
  hints: ['Há mais de um motivo para agir, e basta um deles.', ''],
  last: `Junte as duas com “ou”: ${cs.map(x.is).join(' or ')}.`,
  study: 'programar',
  lang: ['blocks', 'O bloco “ou” recebe as duas perguntas, e o resto é um “se, senão”.'],
});

/** A primeira manda na segunda. */
export const prioridade = (a: Cond, b: Cond): Recipe => (x) => ({
  on: [x.is(a), `${x.is(b)} and not (${x.is(a)})`],
  hints: ['Duas situações disputam a resposta, e uma delas é mais urgente. Pergunte por ela primeiro.', ''],
  last: `Use se, senão se, senão: primeiro ${x.is(a)}, depois ${x.is(b)}.`,
  study: 'programar',
  lang: ['python', 'if, elif e else leem a lista de prioridades de cima para baixo.'],
});

/** Liga em um limite e desliga em outro. */
export const folga = (liga: Cond, desliga: Cond, mas?: Cond): Recipe => (x) => ({
  vars: ['ligado = False'],
  body: [`if ${x.is(liga)}:`, '    ligado = True', `if ${x.is(desliga)}:`, '    ligado = False'],
  on: [mas ? `ligado and ${x.is(mas)}` : 'ligado'],
  hints: ['Com um limite só, a saída fica ligando e desligando em volta dele. Use dois: um para ligar, outro para desligar.', ''],
  last: `Guarde ligado em uma variável. Ela vira verdadeira com ${x.is(liga)} e falsa com ${x.is(desliga)}. Entre os dois, não mude nada.${mas ? ` E só vale com ${x.is(mas)}.` : ''}`,
  study: 'memoria',
  lang: ['cpp', 'Uma variável bool guarda o estado entre os dois limites.'],
});

/** A saída acompanha a entrada: servo em graus, ou força de 0 a 255. */
export const acompanha = (i: number, [v0, v1]: [number, number], [a, b]: [number, number]): Recipe => (x) => {
  const [r0, r1] = [x.at(i, v0), x.at(i, v1)];
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
  const sum = `constrain(map(${x.read(i)}, ${r0}, ${r1}, ${a}, ${b}), ${lo}, ${hi})`;
  const [o] = x.outs;
  return {
    on: [],
    raw: [o.part === 'servo' ? `servo.write(${sum})` : `analogWrite(${useOf(o.part).pin!.slice(1)}, ${sum})`],
    hints: ['Aqui não há “se”. A saída acompanha a leitura, um pouco mais, um pouco menos.', ''],
    last: `map faz a regra de três, e constrain segura as pontas: ${sum}.`,
    study: 'motores',
    lang: ['cpp', 'map e constrain resolvem em uma linha o que tomaria vários “se”.'],
  };
};

/** Continua ligado por um tempo depois do último sinal. */
export const segura = (c: Cond, ms: number, e?: Cond): Recipe => (x) => ({
  vars: [`visto = -${ms}`],
  body: [`if ${x.is(c)}${e ? ` and ${x.is(e)}` : ''}:`, '    visto = agora'],
  on: [`agora - visto < ${ms}`],
  hints: ['O sinal acaba, mas a resposta continua mais um pouco. Alguém precisa lembrar quando foi o último sinal.', ''],
  last: `A cada sinal, guarde visto = millis(). A saída fica ligada enquanto agora - visto < ${ms}.`,
  study: 'memoria',
  lang: ['cpp', 'millis() conta o tempo sem parar o programa, e o sensor continua atento.'],
});

/** Só responde se a situação durar. */
export const espera = (c: Cond, ms: number, e?: Cond): Recipe => (x) => ({
  vars: ['calmo = 0'],
  body: [`if not (${x.is(c)}):`, '    calmo = agora'],
  on: [`agora - calmo > ${ms}${e ? ` and ${x.is(e)}` : ''}`],
  hints: ['Uma vez rápida não importa. O que importa é há quanto tempo está assim.', ''],
  last: `Enquanto está tudo bem, faça calmo = millis(). Se agora - calmo passar de ${ms}, ligue.`,
  study: 'memoria',
  lang: ['python', 'O relógio só anda quando há problema: duas linhas contam essa história.'],
});

/** Cada aperto troca o estado. */
export const alterna = (c: Cond, e?: Cond): Recipe => (x) => ({
  vars: ['ligado = False', 'antes = False'],
  body: [`tocou = ${x.is(c)}`, 'if tocou and not antes:', '    ligado = not ligado', 'antes = tocou'],
  on: [e ? `ligado and ${x.is(e)}` : 'ligado'],
  hints: ['Um toque liga, outro desliga. O programa precisa notar o instante em que o toque começa, e não o toque inteiro.', ''],
  last: 'Compare com a volta anterior: se tocou agora e não antes, faça ligado = not ligado. No fim, antes = tocou.',
  study: 'memoria',
  lang: ['python', 'ligado = not ligado diz tudo: o que estava ligado desliga, e o contrário.'],
});

/** Pisca enquanto durar. */
export const pisca = (c: Cond, ciclo = 400): Recipe => (x) => ({
  on: [`${x.is(c)} and agora % ${ciclo} < ${ciclo / 2}`],
  hints: ['Piscar é estar ligado metade do tempo. O relógio da placa pode dizer em qual metade você está.', ''],
  last: `agora % ${ciclo} vai de 0 a ${ciclo - 1} e recomeça. Ligue quando ele for menor que ${ciclo / 2} e a condição valer.`,
  study: 'saidas',
  lang: ['python', 'O resto da divisão (%) faz piscar sem delay, em uma linha só.'],
});

/** Três faixas, três respostas: baixa, média e alta. */
export const faixas = (i: number, a: number, b: number): Recipe => (x) => {
  const [low, high] = [x.is({ i, op: '<', v: a }), x.is({ i, op: '>', v: b })];
  return {
    on: [low, `not (${low}) and not (${high})`, high],
    hints: ['Dois limites dividem a medida em três faixas. Cada faixa acende uma resposta e apaga as outras.', ''],
    last: `Primeiro ${low}, depois ${high}. O que sobrar é a faixa do meio.`,
    study: 'programar',
    lang: ['cpp', 'if, else if e else dão uma resposta para cada faixa, sem buraco entre elas.'],
  };
};

/** Dispara e fica, até alguém rearmar. */
export const trava = (c: Cond, solta: Cond): Recipe => (x) => ({
  vars: ['disparou = False'],
  body: [`if ${x.is(c)}:`, '    disparou = True', `elif ${x.is(solta)}:`, '    disparou = False'],
  on: ['disparou'],
  hints: ['O motivo pode sumir, mas o aviso fica até alguém confirmar.', ''],
  last: `disparou vira verdadeiro com ${x.is(c)} e só volta com ${x.is(solta)}.`,
  study: 'memoria',
  lang: ['cpp', 'Uma variável bool guarda o aviso até o botão liberar.'],
});

/** O limite é escolhido por uma pessoa, no controle deslizante. */
export const ajuste = (i: number, op: '<' | '>', dial: number, [v0, v1]: [number, number]): Recipe => (x) => {
  const [r0, r1] = [x.at(i, v0), x.at(i, v1)];
  const code = (r0 < r1) === (op === '>') ? '>' : '<';
  return {
    body: [`limite = map(${x.read(dial)}, 0, 1023, ${r0}, ${r1})`],
    vars: ['limite = 0'],
    on: [`${x.read(i)} ${code} limite`],
    hints: ['O limite não é fixo: quem manda nele é a posição do controle.', ''],
    last: `Transforme o controle em limite: map(${x.read(dial)}, 0, 1023, ${r0}, ${r1}). Depois compare com ${x.read(i)}.`,
    study: 'analogico',
    lang: ['cpp', 'map leva a posição do controle para a mesma escala do sensor.'],
  };
};

/** Liga quando começa e desliga sozinho, mesmo que o sinal continue. */
export const porUmTempo = (c: Cond, ms: number, e?: Cond): Recipe => (x) => ({
  vars: [`inicio = -${ms}`, 'antes = False'],
  body: [`veio = ${x.is(c)}`, `if veio and not antes${e ? ` and ${x.is(e)}` : ''}:`, '    inicio = agora', 'antes = veio'],
  on: [`agora - inicio < ${ms}`],
  hints: ['O que conta é o instante em que começa. Depois disso, o tempo decide sozinho.', ''],
  last: `No começo do sinal, guarde inicio = millis(). Ligue enquanto agora - inicio < ${ms}.`,
  study: 'memoria',
  lang: ['cpp', 'Um long guarda a hora do começo, e a conta do tempo cabe em uma linha.'],
});

/** Conta acontecimentos até n; zera com outra condição. */
export const conta = (c: Cond, n: number, zera: Cond): Recipe => (x) => ({
  vars: ['total = 0', 'antes = False'],
  body: [`veio = ${x.is(c)}`, 'if veio and not antes:', '    total = total + 1', 'antes = veio', `if ${x.is(zera)}:`, '    total = 0'],
  on: [`total >= ${n}`],
  hints: ['Conte só o instante em que o sinal começa. Se contar enquanto ele dura, um vira cem.', ''],
  last: `Some 1 quando o sinal aparece e antes não havia. Com total >= ${n}, ligue. ${x.is(zera)} zera a conta.`,
  study: 'memoria',
  lang: ['cpp', 'Um int conta, e um bool lembra como estava na volta anterior.'],
});

/** Primeiro a, depois b, em até ms: vale por hold. Na ordem contrária não vale. */
export const ordem = (a: Cond, b: Cond, ms: number, hold: number): Recipe => (x) => ({
  vars: ['primeiro = -20000', `valeu = -${hold}`, 'antes = False'],
  body: [`if ${x.is(a)}:`, '    primeiro = agora', `segundo = ${x.is(b)}`, `if segundo and not antes and agora - primeiro < ${ms}:`, '    valeu = agora', 'antes = segundo'],
  on: [`agora - valeu < ${hold}`],
  hints: ['Os dois sensores disparam sempre. O que muda é qual vem primeiro.', ''],
  last: `Guarde a hora do primeiro. Quando o segundo disparar, confira se agora - primeiro < ${ms}. Se for, ligue por ${secs(hold)}.`,
  study: 'memoria',
  lang: ['python', 'A ordem vira uma conta: há quanto tempo o primeiro passou?'],
});

/** Quantos estão dentro: um sensor soma, o outro tira. */
export const saldo = (entra: Cond, sai: Cond, n: number): Recipe => (x) => ({
  vars: ['dentro = 0', 'antesE = False', 'antesS = False'],
  body: [`entrou = ${x.is(entra)}`, `saiu = ${x.is(sai)}`, 'if entrou and not antesE:', '    dentro = dentro + 1', 'if saiu and not antesS and dentro > 0:', '    dentro = dentro - 1', 'antesE = entrou', 'antesS = saiu'],
  on: [`dentro >= ${n}`],
  hints: ['Uma variável guarda quantos estão dentro. Um sensor soma, o outro tira.', ''],
  last: `Conte só o começo de cada sinal, e nunca deixe dentro ficar negativo. Ligue com dentro >= ${n}.`,
  study: 'memoria',
  lang: ['cpp', 'Duas memórias, uma para cada sensor, evitam contar a mesma passagem duas vezes.'],
});

/** Tempo entre dois sensores: menos que ms é rápido demais. */
export const rapido = (a: Cond, b: Cond, ms: number, hold: number): Recipe => (x) => ({
  vars: ['saida = -20000', `alerta = -${hold}`, 'antesA = False', 'antesB = False'],
  body: [`noA = ${x.is(a)}`, `noB = ${x.is(b)}`, 'if noA and not antesA:', '    saida = agora', `if noB and not antesB and agora - saida < ${ms}:`, '    alerta = agora', 'antesA = noA', 'antesB = noB'],
  on: [`agora - alerta < ${hold}`],
  hints: ['Velocidade é distância dividida por tempo. A distância entre os sensores não muda, então basta medir o tempo.', ''],
  last: `Guarde millis() no primeiro. No segundo, se passou menos de ${ms}, é rápido demais: ligue por ${secs(hold)}.`,
  study: 'memoria',
  lang: ['cpp', 'long guarda os milissegundos, e a subtração dá o tempo da passagem.'],
});

/** Um começo e várias etapas em ordem. on diz, por etapa, quais saídas ficam ligadas. */
export const ciclo = (c: Cond, etapas: Array<[ms: number, ...on: Array<0 | 1>]>, para?: Cond): Recipe => (x) => {
  let from = 0;
  const steps = etapas.map(([ms, ...on]) => ({ from, to: (from += ms), on }));
  const total = from;
  return {
    vars: ['inicio = -60000', 'antes = False'],
    body: [`pediu = ${x.is(c)}`, `if pediu and not antes and agora - inicio > ${total}:`, '    inicio = agora', 'antes = pediu', ...(para ? [`if ${x.is(para)}:`, '    inicio = -60000'] : []), 't = agora - inicio'],
    on: x.outs.map((_, i) => steps.filter((s) => s.on[i]).map((s) => (s.from ? `(t >= ${s.from} and t < ${s.to})` : `t < ${s.to}`)).join(' or ')),
    hints: ['É uma sequência com hora marcada. Guarde a hora do começo e pergunte em que etapa você está.', ''],
    last: `t = agora - inicio. As etapas mudam em ${steps.map((s) => s.to).join(', ')} milissegundos.${para ? ` ${x.is(para)} interrompe tudo.` : ''}`,
    study: 'memoria',
    lang: ['python', 'Cada etapa vira uma faixa de tempo, fácil de ler e de mudar.'],
  };
};

/** Age em pulsos; se depois de n não resolver, desiste e avisa. Saídas: ação e aviso. */
export const tentativas = (precisa: Cond, n: number, pulso: number, pausa: number): Recipe => (x) => ({
  vars: ['comeco = 0'],
  body: [`if not (${x.is(precisa)}):`, '    comeco = agora', 't = agora - comeco', `fim = t >= ${n * (pulso + pausa)}`],
  on: [`not fim and t > 0 and t % ${pulso + pausa} < ${pulso}`, 'fim'],
  hints: [`Tente, espere e olhe se resolveu. Depois de ${n} tentativas, insistir só gasta.`, ''],
  last: `t conta desde que o problema começou. t % ${pulso + pausa} < ${pulso} liga em pulsos. Com t >= ${n * (pulso + pausa)}, pare e avise.`,
  study: 'memoria',
  lang: ['cpp', 'Tentativa, pausa e desistência saem da mesma conta de tempo.'],
});

/** Ignora picos: decide pela média das últimas leituras. */
export const media = (c: Limit): Recipe => (x) => {
  const [read, op, limit] = x.is(c).split(' ');
  return {
    vars: ['suave = 0.0', 'primeira = True'],
    body: [`leitura = ${read}`, 'if primeira:', '    suave = leitura', '    primeira = False', 'suave = suave * 0.95 + leitura * 0.05'],
    on: [`suave ${op} ${limit}`],
    hints: ['Um pico curto engana quem olha só a última leitura. Misture cada leitura nova com as anteriores.', ''],
    last: `suave = suave * 0.95 + leitura * 0.05. Decida com suave ${op} ${limit}, e não com a leitura.`,
    study: 'analogico',
    lang: ['cpp', 'Um float guarda a média com as casas depois da vírgula.'],
  };
};

/** Enche até o nível certo, com tempo máximo. Saídas: bomba e erro. */
export const enche = (pede: Cond, cheio: Cond, max: number): Recipe => (x) => ({
  vars: ['enchendo = False', 'erro = False', 'inicio = 0'],
  body: [`if ${x.is(pede)} and not enchendo and not (${x.is(cheio)}):`, '    enchendo = True', '    erro = False', '    inicio = agora', `if enchendo and ${x.is(cheio)}:`, '    enchendo = False', `if enchendo and agora - inicio > ${max}:`, '    enchendo = False', '    erro = True'],
  on: ['enchendo', 'erro'],
  hints: ['Há dois jeitos de terminar: chegou ao nível, ou demorou demais. O segundo quer dizer que algo quebrou.', ''],
  last: `O pedido liga enchendo e guarda a hora. ${x.is(cheio)} termina bem. Mais de ${secs(max)} termina com erro.`,
  study: 'memoria',
  lang: ['cpp', 'enchendo, erro e inicio: três memórias com nomes claros contam a história toda.'],
});

/** O sinal que deveria se repetir parou. */
export const sumiu = (c: Cond, ms: number): Recipe => (x) => ({
  vars: ['mudou = 0', 'antes = False'],
  body: [`sinal = ${x.is(c)}`, 'if sinal != antes:', '    mudou = agora', 'antes = sinal'],
  on: [`agora - mudou > ${ms}`],
  hints: ['O perigo aqui é o silêncio. Guarde a hora da última mudança, e desconfie quando ela ficar velha.', ''],
  last: `Se o sinal for diferente da volta anterior, mudou = millis(). Se agora - mudou > ${ms}, avise.`,
  study: 'memoria',
  lang: ['python', 'sinal != antes percebe tanto o começo quanto o fim de cada batida.'],
});

/** Sobe a força aos poucos e corta na hora. */
export const rampa = (c: Cond, passo: number): Recipe => (x) => ({
  vars: ['forca = 0'],
  body: [`if ${x.is(c)}:`, `    forca = min(255, forca + ${passo})`, 'else:', '    forca = 0'],
  on: [],
  raw: [`analogWrite(${useOf(x.outs[0].part).pin!.slice(1)}, forca)`],
  hints: ['Em vez de pular de 0 para o máximo, some um pouco a cada volta do programa.', ''],
  last: `Com ${x.is(c)}, forca = min(255, forca + ${passo}) a cada 20 ms. Sem isso, forca = 0.`,
  study: 'motores',
  lang: ['cpp', 'analogWrite recebe a força de 0 a 255, e min segura o teto.'],
});

/** n toques dentro de uma janela de tempo valem por hold. */
export const toques = (c: Cond, n: number, janela: number, hold: number): Recipe => (x) => ({
  vars: ['total = 0', 'inicio = 0', 'antes = False', `valeu = -${hold}`],
  body: [`tocou = ${x.is(c)}`, 'if tocou and not antes:', `    if agora - inicio > ${janela}:`, '        total = 0', '        inicio = agora', '    total = total + 1', `    if total == ${n}:`, '        valeu = agora', 'antes = tocou'],
  on: [`agora - valeu < ${hold}`],
  hints: [`Uma vez só pode ser acaso. ${n} vezes em pouco tempo, não.`, ''],
  last: `O primeiro sinal abre uma janela de ${secs(janela)}. Se dentro dela total chegar a ${n}, ligue por ${secs(hold)}.`,
  study: 'memoria',
  lang: ['cpp', 'Uma contagem e uma hora de início formam a janela de tempo.'],
});

/** Toque curto troca a primeira saída. Toque longo dispara a segunda enquanto durar. */
export const curtoLongo = (c: Cond, ms: number): Recipe => (x) => ({
  vars: ['ligado = False', 'inicio = 0', 'antes = False', 'longo = False'],
  body: [`dedo = ${x.is(c)}`, 'if dedo and not antes:', '    inicio = agora', `longo = dedo and agora - inicio > ${ms}`, `if antes and not dedo and agora - inicio < ${ms}:`, '    ligado = not ligado', 'antes = dedo'],
  on: ['ligado', 'longo'],
  hints: ['Um botão só pode ter dois significados. O que separa um do outro é quanto tempo o dedo fica.', ''],
  last: `No começo do toque, guarde a hora. Ao soltar antes de ${ms} ms, troque ligado. Passou disso com o dedo ainda ali, é longo.`,
  study: 'memoria',
  lang: ['cpp', 'As duas decisões usam a mesma variável com a hora do começo.'],
});

/** A cada pedido, uma saída diferente trabalha. */
export const reveza = (c: Cond): Recipe => (x) => ({
  vars: ['vez = 1', 'antes = False'],
  body: [`pede = ${x.is(c)}`, 'if pede and not antes:', '    vez = 1 - vez', 'antes = pede'],
  on: ['pede and vez == 0', 'pede and vez == 1'],
  hints: ['São dois iguais, e cada pedido novo é a vez do outro.', ''],
  last: 'No começo de cada pedido, faça vez = 1 - vez. Ela fica trocando entre 0 e 1.',
  study: 'memoria',
  lang: ['python', 'vez = 1 - vez troca de um para o outro sem nenhum “se”.'],
});

/** Compara com a leitura de um tempo atrás: o que importa é a mudança. dv em unidades reais, a partir de v. */
export const queda = (i: number, de: number, para: number, ms: number, hold: number): Recipe => (x) => {
  const delta = x.at(i, para) - x.at(i, de);
  const change = delta > 0 ? 'leitura - anterior' : 'anterior - leitura';
  return {
    vars: ['anterior = 0', 'conferiu = 0', `alerta = -${hold}`, 'primeira = True'],
    body: [`leitura = ${x.read(i)}`, 'if primeira:', '    anterior = leitura', '    primeira = False', `if ${change} > ${Math.abs(delta)}:`, '    alerta = agora', `if agora - conferiu > ${ms}:`, '    anterior = leitura', '    conferiu = agora'],
    on: [`agora - alerta < ${hold}`],
    hints: ['O valor sozinho não assusta. O que assusta é a pressa com que ele muda.', ''],
    last: `Guarde a leitura a cada ${secs(ms)}. Se ${change} > ${Math.abs(delta)}, ligue por ${secs(hold)}.`,
    study: 'memoria',
    lang: ['python', 'Guardar a leitura anterior mostra a mudança, e não só o valor.'],
  };
};

/** Primeiro uma resposta leve; se continuar, uma forte. */
export const escala = (c: Cond, t1: number, t2: number): Recipe => (x) => ({
  vars: ['calmo = 0'],
  body: [`if not (${x.is(c)}):`, '    calmo = agora', 't = agora - calmo'],
  on: [`t > ${t1}`, `t > ${t2}`],
  hints: ['A mesma situação pede respostas diferentes conforme ela se arrasta.', ''],
  last: `t conta desde a última vez em que estava tudo bem. Acima de ${t1}, a primeira resposta. Acima de ${t2}, a segunda também.`,
  study: 'memoria',
  lang: ['python', 'Um relógio e duas comparações formam a escada.'],
});

/** Soma o tempo de uso, mesmo picado; zera com outra condição. */
export const acumula = (c: Cond, ms: number, zera: Cond): Recipe => (x) => ({
  vars: ['usado = 0', 'ultima = 0'],
  body: [`if ${x.is(c)}:`, '    usado = usado + (agora - ultima)', 'ultima = agora', `if ${x.is(zera)}:`, '    usado = 0'],
  on: [`usado > ${ms}`],
  hints: ['O uso vem em pedaços. Some cada pedaço e não perca a conta quando ele para.', ''],
  last: `A cada volta com ${x.is(c)}, some agora - ultima em usado. Passou de ${ms}, avise.`,
  study: 'memoria',
  lang: ['cpp', 'Um long soma milissegundos por semanas sem perder a conta.'],
});

const PWM = new Set(['vento', 'branco', 'verde', 'vermelho']);
const wantOf = (o: Out, w: W): Want | undefined =>
  w === null ? undefined : Array.isArray(w) ? w : o.part === 'servo' ? [Math.max(0, o.set[w] - 10), o.set[w] + 10] : w ? 'on' : 'off';

/** Embaralha sempre do mesmo jeito para o mesmo texto. */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 7;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return items.map((item, i) => ({ item, key: (h * (i + 3) * 2654435761) % 4294967291 })).sort((a, b) => a.key - b.key).map((x) => x.item);
}

export interface Draft {
  id: string;
  title: string;
  level: Level;
  summary: string;
  brief: string;
  goal: string;
  sensors: SensorRole[];
  outs: Out[];
  how: Recipe;
  phases: Fala[];
  /** Ideia, explicação, onde existe de verdade e o que experimentar. */
  lesson: [idea: string, text: string, real: string, tryIt: string];
}

export function project(scene: SceneId, d: Draft): Challenge & { lesson: ProjectLesson } {
  const pin = (i: number) => (useOf(d.sensors[i].part).kind === 'analog' ? `A${i}` : `${i + 2}`);
  const read = (i: number) => (pin(i)[0] === 'A' ? `analogRead(${pin(i)})` : `digitalRead(${pin(i)})`);
  const at = (i: number, v: number) => readingOf(d.sensors[i].part, v);
  const is = (c: Cond, flip = false): string => {
    const { part } = d.sensors[c.i];
    if ('yes' in c) {
      const level = SENSES[part]![0];
      return `${read(c.i)} == ${(c.yes !== flip) === (level === 'HIGH') ? 'HIGH' : 'LOW'}`;
    }
    // Em algumas peças o número desce quando a medida sobe
    const falls = at(c.i, 60) < at(c.i, 20);
    return `${read(c.i)} ${(c.op === '<') !== falls ? '<' : '>'} ${at(c.i, c.v)}`;
  };
  const ctx: Ctx = { ...d, is: (c) => is(c), not: (c) => is(c, true), read, at };
  const made = d.how(ctx);

  const limits: number[][] = d.sensors.map(() => []);
  d.how({ ...ctx, at: (i, v) => (limits[i].push(v), at(i, v)), is: (c) => ('v' in c && limits[c.i].push(c.v), is(c)) });
  const reads = (p: Fala): R[] => (Array.isArray(p[1]) ? p[1] : [p[1]]);
  const numbers = d.sensors.map((s, i) => {
    const use = useOf(s.part);
    if (use.kind === 'digital') return `${read(i)} dá ${SENSES[s.part]![0]} ${SENSES[s.part]![1]}.`;
    if (s.part === 'dial') return `${read(i)} vai de 0 a 1023, conforme a posição do controle.`;
    const say = (v: number) => `${String(v).replace('.', ',')}${use.unit}`;
    const seen = [...new Set(d.phases.map((p) => reads(p)[i] as number))].sort((a, b) => a - b);
    const edges = seen.length > 1 ? `Com ${say(seen[0])}, ${read(i)} fica perto de ${at(i, seen[0])}. Com ${say(seen[seen.length - 1])}, perto de ${at(i, seen[seen.length - 1])}.` : '';
    const cut = [...new Set(limits[i])];
    return `${edges}${cut.length ? ` ${cut.length > 1 ? 'Os limites' : 'O limite'} de ${cut.map(say).join(' e ')} ${cut.length > 1 ? 'dão' : 'dá'} cerca de ${cut.map((v) => at(i, v)).join(' e ')}.` : ''}`;
  });

  const wants = (p: Fala): Phase['want'] => {
    let w = p[2];
    if (w === undefined) {
      // Só no modelo mais simples: a resposta sai da própria leitura
      const v = reads(p)[0];
      const c = (d as { rule?: Cond }).rule!;
      w = ('yes' in c ? v === c.yes : c.op === '<' ? (v as number) < c.v : (v as number) > c.v) ? 1 : 0;
    }
    const all = d.outs.length === 1 && (!Array.isArray(w) || w.length === 2) ? [w as W] : Array.isArray(w) ? (w as W[]) : d.outs.map(() => w as W);
    return Object.fromEntries(d.outs.flatMap((o, i) => {
      const want = wantOf(o, all[i] ?? null);
      return want === undefined ? [] : [[o.part, want]];
    }));
  };

  const set = (o: Out, on: string): string[] => {
    const n = useOf(o.part).pin!.slice(1);
    if (o.part === 'servo') return [`servo.write(${o.set[1]} if ${on} else ${o.set[0]})`];
    if (o.part === 'buzzer') return [`if ${on}:`, `    tone(8, ${o.set[0]})`, 'else:', '    noTone(8)'];
    return [`digitalWrite(${n}, ${o.part === 'rele' ? 'LOW' : 'HIGH'} if ${on} else ${o.part === 'rele' ? 'HIGH' : 'LOW'})`];
  };
  const body = [...(made.body ?? []), ...(made.raw ?? d.outs.flatMap((o, i) => set(o, made.on[i] ?? made.on[made.on.length - 1])))];
  const vars = made.vars ?? [];
  const setup = [
    ...d.sensors.flatMap((_, i) => (pin(i)[0] === 'A' ? [] : [`pinMode(${pin(i)}, INPUT)`])),
    ...d.outs.flatMap((o) => (o.part === 'servo' ? [`servo.write(${o.set[0]})`] : [`pinMode(${useOf(o.part).pin!.slice(1)}, OUTPUT)`, ...(o.part === 'rele' ? ['digitalWrite(7, HIGH)'] : [])])),
  ];
  const names = vars.map((v) => v.split(' ')[0]);
  const python = [
    ...(d.outs.some((o) => o.part === 'servo') ? ['servo = Servo(9)'] : []),
    ...vars, '', 'def setup():', ...setup.map((l) => `    ${l}`), '', 'def loop():',
    ...(names.length ? [`    global ${names.join(', ')}`] : []),
    ...(body.some((l) => l.includes('agora')) ? ['    agora = millis()'] : []),
    ...body.map((l) => `    ${l}`), '    delay(20)',
  ].join('\n');

  const relay = d.outs.some((o) => o.part === 'rele') ? ' O relé liga com LOW.' : '';
  if (made.raw && d.outs[0].part !== 'servo' && !PWM.has(d.outs[0].part)) throw new Error(`${d.id}: esta saída não tem força variável`);
  const [idea, text, real, tryIt] = d.lesson;
  return {
    id: `${scene}-${d.id}`,
    scene,
    title: d.title,
    level: d.level,
    summary: d.summary,
    brief: d.brief,
    goal: d.goal,
    sensors: d.sensors.map((s, i) => ({ ...s, options: shuffled(s.options, `${d.id}${i}`) })),
    outputs: d.outs.map(({ part, device, label }) => ({ part, device, label })),
    phases: d.phases.map((p) => ({ say: p[0], secs: p[4] ?? 1.4, ...(p[5] === undefined ? {} : { settle: p[5] }), read: reads(p), want: wants(p), house: p[3] })),
    hints: [made.hints[0], numbers.join(' ').trim(), `${made.last}${relay}`],
    language: { best: made.lang[0], why: made.lang[1] },
    study: made.study ?? 'memoria',
    solution: { python },
    lesson: { idea, text, real, tryIt },
  };
}

type Head = [id: string, title: string, summary: string, brief: string, goal: string];
/** Atalhos para escrever a lista de um cenário. */
export const writer = (scene: SceneId) => {
  const make = (level: Level) => (head: Head, sensors: SensorRole | SensorRole[], outs: Out | Out[], how: Recipe, phases: Fala[], lesson: Draft['lesson']) =>
    project(scene, { id: head[0], title: head[1], summary: head[2], brief: head[3], goal: head[4], level, sensors: [sensors].flat(), outs: [outs].flat(), how, phases, lesson });
  return {
    /** Projeto inicial: uma condição, uma resposta. O esperado de cada situação sai da leitura. */
    inicial: (head: Head, s: SensorRole, out: Out, rule: Cond, phases: Array<[say: string, read: R, house: HouseState, secs?: number]>, lesson: Draft['lesson']) =>
      project(scene, { id: head[0], title: head[1], summary: head[2], brief: head[3], goal: head[4], level: 'inicial', sensors: [s], outs: [out], how: se(rule), rule, phases: phases.map(([a, b, h, t]): Fala => [a, b, undefined, h, t]), lesson } as Draft),
    medio: make('medio'),
    dificil: make('dificil'),
  };
};

/** A lista de um cenário, do nível mais simples ao mais difícil. */
export function byLevel(scene: SceneId, ...lists: Challenge[][]): Challenge[] {
  const all = lists.flat();
  return (['inicial', 'medio', 'dificil'] as const).flatMap((level) => all.filter((c) => c.level === level)).map((c) => ({ ...c, scene }));
}
