import type { LegoColor, LegoPiece, LegoPort, LegoSection } from '@lacor/schema';
import { DEVICES, HUBS } from '../lego/config.js';
import { touches, type Body } from '../lego/joints.js';
import { SOLID, beamBody, layoutRobot, partBody, type BuildStage, type PlacedPart, type RobotLayout } from '../lego/parts.js';
import { PIECES } from '../lego/pieces.js';
import { total, type Link, type Manual, type ManualStep, type PieceRow, type Source } from './types.js';

// Transforma o robô da tela em um manual de montagem, na ordem em que as mãos conseguem montar.

const STOCK = [2, 3, 5, 7, 9, 11, 13, 15];
/** Vigas que existem de verdade para fazer uma deste tamanho, e quantos furos sobram. */
export function realBeams(holes: number): { sizes: number[]; spare: number } {
  // Duas vigas emendadas dividem três furos, para a emenda não dobrar
  if (holes > 15) {
    const rest = realBeams(holes - 15 + 3);
    return { sizes: [15, ...rest.sizes], spare: rest.spare };
  }
  const size = STOCK.find((n) => n >= holes)!;
  return { sizes: [size], spare: size - holes };
}

/** Quantas destas vêm na caixa principal: SPIKE Prime 45678 e EV3 45544. */
const IN_KIT: Record<LegoSection['hub'], Record<string, number>> = {
  spike: { hub: 1, motor_medium: 2, motor_large: 1, color: 1, distance: 1, touch: 1 },
  ev3: { hub: 1, motor_medium: 1, motor_large: 2, color: 1, distance: 1, touch: 2, gyro: 1 },
};

type Stage = BuildStage | 'motors' | 'wheels' | 'touch' | 'extra';
const ORDER: Stage[] = ['motors', 'frame', 'support', 'wheels', 'hub', 'color', 'distance', 'touch', 'hub2', 'gyro', 'board', 'camera', 'arm', 'extra'];
const stageOf = ({ kind, slot }: PlacedPart): Stage | null => {
  if (kind === 'motor') return 'motors';
  if (kind === 'wheel') return 'wheels';
  if (kind === 'hub') return slot === 'hub2' ? 'hub2' : 'hub';
  if (kind === 'caster') return 'support';
  if (kind === 'tool' || kind === 'arm' || kind === 'claw' || kind === 'claw_motor') return 'arm';
  if (kind === 'module') return 'board';
  return kind === 'battery' || kind === 'structure' ? null : kind;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const cm = (mm: number) => `${(mm / 10).toFixed(1).replace('.', ',')} cm`;
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

interface Words {
  title: string;
  text: string;
  say: string;
}
function wordsFor(stage: Exclude<Stage, 'extra'>, layout: RobotLayout, lego: LegoSection): Words {
  const { build, eyes } = layout;
  const hub = HUBS[lego.hub].name;
  const colors = Object.values(eyes);
  switch (stage) {
    case 'motors':
      return {
        title: 'Os dois motores',
        text: 'Ponha os motores lado a lado, de costas um para o outro, com o eixo das rodas para fora. Eles são a base de tudo.',
        say: 'Confira: um é o espelho do outro. Se os dois estiverem iguais, vire um deles.',
      };
    case 'frame':
      return {
        title: 'O esqueleto do robô',
        text: 'Ponha as vigas compridas em cima dos motores, da frente para trás. Depois feche com as vigas atravessadas.',
        say: 'Empurre o pino até ouvir o clique. Robô que faz clique não desmonta na pista!',
      };
    case 'support':
      return {
        title: layout.frontSupportMm > 0 ? 'As esferas de apoio' : 'A esfera de apoio',
        text: `Prenda ${layout.frontSupportMm > 0 ? 'uma esfera atrás e outra na frente' : 'a esfera atrás'}. Ela encosta no chão e deixa o robô girar sem travar.`,
        say: 'Gire a esfera com o dedo. Se ela arranhar, limpe a poeira de dentro.',
      };
    case 'wheels':
      return {
        title: 'As rodas',
        text: `Passe o eixo pela roda e pelo motor, dos dois lados. Do meio de uma roda ao meio da outra são ${cm(build.trackMm)}.`,
        say: 'Deixe um fio de cabelo de folga entre a roda e o motor, para ela não raspar.',
      };
    case 'hub':
      return {
        title: `A central ${hub}`,
        text: 'Encaixe a bateria na central e prenda a central em cima do esqueleto, com a tela virada para cima.',
        say: 'A central é a peça mais pesada. Presa no meio, ela deixa o robô firme.',
      };
    case 'color':
      return {
        title: colors.length > 1 ? 'Os olhos do chão' : 'O olho do chão',
        text: `Prenda ${colors.length > 1 ? `os ${colors.length} sensores de cor` : 'o sensor de cor'} na frente, olhando para baixo, a ${cm(Math.min(...colors.map((e) => e.heightMm)))} do chão.`,
        say: 'Muito alto ele não vê a linha; muito baixo ele raspa na rampa. Meça com uma régua.',
      };
    case 'distance':
      return { title: 'O olho da frente', text: 'Prenda o sensor de distância virado para a frente, sem nenhuma peça no caminho dele.', say: 'Se algo tapar este sensor, o robô acha que tem uma parede colada nele.' };
    case 'touch':
      return { title: 'O sensor de toque', text: 'Prenda o sensor de toque na frente. Ele precisa ser a primeira coisa a encostar na parede.', say: 'Aperte com o dedo: o botão tem de voltar sozinho.' };
    case 'hub2':
      return {
        title: 'A segunda central',
        text: `Una as duas centrais com as vigas dos lados, furo com furo. ${layout.hub2Held ? `São ${plural(layout.hub2Held, 'peça segurando', 'peças segurando')} a segunda.` : ''}`.trim(),
        say: 'Levante o robô pela central de cima. Se nada balançar, as duas viraram um robô só.',
      };
    case 'gyro':
      return { title: 'O giroscópio', text: 'Prenda o giroscópio deitado e bem firme. É ele que diz quanto o robô girou.', say: 'Não mexa no robô enquanto liga: é nessa hora que o giroscópio acerta o zero.' };
    case 'board':
      return { title: 'A placa de eletrônica', text: 'Prenda o suporte da placa em cima e leve cada módulo ao lugar dele. Ligue os fios só no fim, com tudo desligado.', say: 'Metal encostado na placa dá curto. Deixe um espaço embaixo dela.' };
    case 'camera':
      return { title: 'A câmera', text: `Prenda a câmera no mastro, a ${cm(lego.camera?.heightMm ?? 110)} do chão, inclinada ${Math.round(lego.camera?.tiltDeg ?? 55)}° para baixo.`, say: 'Tire a película da lente! Metade das fotos borradas é isso.' };
    case 'arm':
      return {
        title: layout.clawArmMm === null ? 'O braço' : 'O braço e a garra',
        text: `Prenda o motor do braço na frente da central e monte o braço no eixo dele${layout.clawArmMm === null ? '' : '. Depois ponha o motor da garra e os dedos na ponta'}.`,
        say: 'Mova o braço com a mão, devagar, do alto até o chão. Ele não pode bater em nada.',
      };
  }
}

interface Item {
  id: string;
  body: Body;
  rows: PieceRow[];
  /** Motor, sensor ou outra parte do robô, com o nome para o título. */
  name?: string;
  kind: string;
  piece?: LegoPiece;
}

export function legoManual(lego: LegoSection, layout = layoutRobot(lego)): Manual {
  const { hub } = lego;
  const { parts, beams, beamStages, build } = layout;
  const extras = lego.build?.extras ?? [];
  const bare = lego.build?.bare ?? false;
  const here = (kit: string): Source => (kit === 'team' ? 'team' : kit === 'both' || kit === hub ? 'kit' : 'buy');
  const boxed = (piece: LegoPiece, count = 1, color?: LegoColor): PieceRow => {
    const { name, kit } = PIECES[piece];
    return { key: color ? `${piece}-${color}` : piece, name, count, source: here(kit), piece };
  };
  const pins = (count: number) => boxed('pin2', count);

  const rowsOf = (index: number): PieceRow[] => {
    const part = parts[index];
    const sample = `part:${index}`;
    const row = (key: string, name: string, source: Source = 'kit', note?: string): PieceRow => ({ key, name, count: 1, source, sample, ...(note && { note }) });
    const size = (spec: PlacedPart['spec']) => (spec.name.includes('grande') ? 'motor_large' : 'motor_medium');
    switch (part.kind) {
      case 'motor':
      case 'tool':
      case 'claw_motor':
        return [row(size(part.spec), part.spec.name)];
      case 'hub':
        return [row('hub', hub === 'spike' ? 'Central SPIKE com a bateria' : 'Bloco EV3 com a bateria')];
      case 'wheel': {
        const own = build.wheelId === 'w56';
        const modules = Math.min(12, Math.max(3, Math.ceil((build.wheel.width + 10) / 8)));
        return [row(`wheel-${build.wheelId}`, part.spec.name, own ? 'kit' : 'buy', hub === 'spike' && build.wheelId === 'w88' ? 'Vem na expansão 45680' : undefined), boxed(`axle${modules}` as LegoPiece)];
      }
      case 'caster':
        return [boxed('caster')];
      case 'arm': {
        const rails = realBeams(Math.round(part.spec.size[2] / 8)).sizes;
        return [...rails.map((n) => boxed(`beam${n}` as LegoPiece, 2)), boxed('beam11', 2), boxed('axle12'), pins(8)];
      }
      case 'claw':
        return [boxed('finger', 2), boxed('beam13', 2)];
      case 'camera':
      case 'board':
      case 'module':
        return [row(part.spec.name, part.spec.name, 'buy')];
      case 'extra': {
        const { piece, color } = extras[part.extra!];
        return [{ ...boxed(piece, 1, color), sample, piece: undefined }];
      }
      default:
        return [row(part.kind, part.spec.name)];
    }
  };
  const beamRows = (index: number): PieceRow[] => {
    const { sizes, spare } = realBeams(beams[index].holes);
    return [
      ...sizes.map((n): PieceRow => ({ ...boxed(`beam${n}` as LegoPiece), ...(spare > 0 && n === sizes.at(-1) && { note: `${plural(spare, 'furo sobra', 'furos sobram')} para fora` }) })),
      pins(4),
    ];
  };

  const steps: ManualStep[] = [];
  const push = (words: Words, rows: PieceRow[], show: string[], links: Link[] = []) => steps.push({ ...words, rows: total(rows), links, show });
  const placed: Body[] = [];
  const bodyAt = (i: number) => partBody(parts[i], hub, extras);

  // Com a estrutura de fábrica, a ordem já é conhecida. Do zero, ela sai de quem encosta em quem
  const solo = (i: number) => bare && SOLID(parts[i]) && parts[i].slot !== 'hub' && parts[i].kind !== 'claw_motor';
  for (const stage of bare ? (['hub'] as const) : ORDER) {
    if (stage === 'extra') continue;
    const mine = parts.flatMap((p, i) => (p.extra === undefined && stageOf(p) === stage ? [i] : []));
    const held = beams.flatMap((_, i) => (beamStages[i] === stage ? [i] : []));
    if (mine.length + held.length === 0) continue;
    const words = bare
      ? { title: `A central ${HUBS[hub].name}`, text: 'Comece pela central, com a bateria já encaixada. Tudo vai se prender a partir dela.', say: 'Deixe a central na mesa, com a tela para cima. Ela é o centro do seu projeto!' }
      : wordsFor(stage, layout, lego);
    push(words, [...mine.flatMap(rowsOf), ...held.flatMap(beamRows)], [...mine.map((i) => `part:${i}`), ...held.map((i) => `beam:${i}`)]);
    placed.push(...mine.filter((i) => SOLID(parts[i])).map(bodyAt), ...held.map((i) => beamBody(beams[i])));
  }

  const waiting: Item[] = parts.flatMap((p, i): Item[] => {
    if (p.extra !== undefined) return [{ id: `part:${i}`, body: bodyAt(i), rows: rowsOf(i), kind: extras[p.extra].piece, piece: extras[p.extra].piece }];
    return solo(i) ? [{ id: `part:${i}`, body: bodyAt(i), rows: rowsOf(i), kind: p.kind, name: p.kind === 'motor' && p.device ? DEVICES[p.device] : p.spec.name }] : [];
  });
  /** As que já têm onde se prender, com a peça mais nova que as segura. */
  const ready = new Map<Item, number>();
  const offer = (body: Body, order: number) => {
    for (const item of waiting) if (touches(item.body, body)) ready.set(item, order);
  };
  placed.forEach(offer);
  const low = ({ body }: Item) => body.at[1] - body.size[1] / 2;
  let chunk: Item[] = [];
  const flush = () => {
    if (chunk.length === 0) return;
    const rows = total(chunk.flatMap((c) => c.rows));
    const named = [...new Set(chunk.flatMap((c) => (c.name ? [c.name] : [])))];
    const all = rows.map((r) => `${r.count} × ${r.name.toLowerCase()}`);
    const inserts = chunk.some((c) => c.body.insert !== undefined);
    const own = named.length > 0 ? `Prenda: ${named.join(' e ').toLowerCase()}` : rows.length === 1 && rows[0].count === 1 ? rows[0].name : `Mais ${plural(chunk.length, 'peça', 'peças')}`;
    push(
      {
        title: own,
        text: `Ponha ${all.join(', ')}. As peças deste passo estão com o contorno laranja no desenho.`,
        say: inserts ? 'Alinhe os furos antes de empurrar o pino. Se ele não entra macio, algo está torto.' : TIPS[steps.length % TIPS.length],
      },
      rows,
      chunk.map((c) => c.id),
    );
    chunk = [];
  };
  while (ready.size > 0) {
    const [next] = [...ready].sort(([a, i], [b, j]) => j - i || low(a) - low(b) || a.body.at[0] - b.body.at[0])[0];
    ready.delete(next);
    waiting.splice(waiting.indexOf(next), 1);
    // Um motor ou sensor por vez; peças da caixa, de quatro em quatro
    if (chunk.length >= 4 || (next.name && chunk.some((c) => c.name && c.kind !== next.kind))) flush();
    chunk.push(next);
    placed.push(next.body);
    offer(next.body, placed.length - 1);
  }
  flush();
  const warnings = waiting.length > 0 ? [`${plural(waiting.length, 'peça ainda não está presa', 'peças ainda não estão presas')} em nada. Elas aparecem no último passo de montagem: prenda com vigas na tela e abra o manual de novo.`] : [];
  if (waiting.length > 0) {
    push({ title: 'Peças ainda soltas', text: `Estas peças não encostam no resto do robô: ${[...new Set(waiting.map((w) => w.name ?? w.rows[0].name))].join(', ')}. Falta uma viga ou um pino que chegue até elas.`, say: 'Aqui o projeto ainda está incompleto. Volte à tela, aproxime a peça e use Encaixar.' }, waiting.flatMap((w) => w.rows), waiting.map((w) => w.id));
  }
  if (bare) {
    const mine = parts.flatMap((p, i) => (p.extra === undefined && stageOf(p) === 'arm' && !solo(i) ? [i] : []));
    if (mine.length > 0) push(wordsFor('arm', layout, lego), mine.flatMap(rowsOf), mine.map((i) => `part:${i}`));
  }

  const links: Link[] = [];
  const cables: string[] = [];
  for (const [n, ports] of [[1, lego.ports], [2, lego.second?.ports ?? {}]] as const) {
    for (const port of (Object.keys(ports) as LegoPort[]).sort()) {
      links.push({ from: lego.second ? `Central ${n}, porta ${port}` : `Porta ${port}`, to: DEVICES[ports[port]!] });
      cables.push(`cable${n}:${port}`);
    }
  }
  if (links.length > 0) {
    push(
      { title: 'Os cabos', text: 'Ligue cada cabo na porta certa. Se trocar uma porta, o programa não acha o motor ou o sensor.', say: 'Prenda os cabos longe das rodas. Cabo enroscado é o campeão de robô parado!' },
      hub === 'ev3' ? [{ key: 'cable', name: 'Cabo do EV3', count: links.length, source: 'kit', sample: cables[0] }] : [],
      cables,
      links,
    );
  }

  // O que passa do que vem na caixa principal precisa ser conseguido
  const pieces = total(steps.flatMap((s) => s.rows)).flatMap((row): PieceRow[] => {
    const have = IN_KIT[hub][row.key];
    if (have === undefined || row.count <= have) return [{ ...row, note: row.key.startsWith('beam') || row.key === 'pin2' ? undefined : row.note }];
    const extra = hub === 'spike' && (row.key === 'color' || row.key === 'motor_large') ? 'A expansão 45680 traz mais 1' : undefined;
    return [{ ...row, count: have }, { ...row, key: `${row.key}+`, count: row.count - have, source: 'buy', note: extra }];
  });

  return {
    kind: 'lego',
    title: `Robô ${HUBS[hub].name}`,
    before: [
      'Separe as peças por tipo, em potinhos, antes de começar.',
      'Carregue a bateria. Um robô fraco erra até com o programa certo.',
      'Monte em uma mesa clara e vazia, com uma régua por perto.',
      'Dividam o trabalho: um lê, um acha as peças e outro monta. Troquem a cada passo.',
      ...(bare ? [] : ['O desenho é um guia. Na bancada, pode ser preciso andar um furo para o lado para o pino entrar.']),
    ],
    steps: steps.map((s) => ({ ...s, title: capital(s.title) })),
    pieces,
    checks: [
      'Empurro o robô com a mão e as rodas giram livres.',
      'Nenhum cabo encosta nas rodas nem no chão.',
      'Balanço de leve e nada se solta.',
      ...(Object.keys(layout.eyes).length > 0 ? [`O sensor de cor está a ${cm(Math.min(...Object.values(layout.eyes).map((e) => e.heightMm)))} do chão.`] : []),
      `Na balança, o robô pesa perto de ${Math.round(layout.grams)} g.`,
      'Cada cabo está na porta que o programa usa.',
    ],
    warnings: [...warnings, ...layout.issues.filter((i) => i.includes('atravessa') || i.includes('tomba')).slice(0, 4)],
  };
}
const TIPS = [
  'Compare com o desenho: gire a imagem com o dedo e olhe por trás.',
  'Duas vigas presas por um pino só giram. Com dois pinos, ficam firmes.',
  'Ficou torto? Volte um passo. Desmontar cedo é mais rápido do que consertar no fim.',
  'Conte os furos em voz alta. É assim que as equipes campeãs não erram.',
  'Triângulos não entortam. Se algo balança, feche um triângulo ali.',
];
