import { CATALOG_BY_ID } from '@lacor/catalog';
import { LEGO_PIECES, type LegoPiece } from '@lacor/schema';
import { KIT_NAMES, PIECES, pieceHoles, piecePegs, type PieceGroup } from '../lego/pieces.js';
import { SLOT_NAME } from '../lego/freeBuild.js';
import type { GuideContext, Topic } from './types.js';

// Dúvidas que nascem do que está na tela: o aviso da montagem, a peça escolhida, o erro do programa.

const USES: Record<PieceGroup, string> = {
  Vigas: 'A viga é o osso do robô: liga uma parte à outra. Com um pino ela gira; com dois pinos fica firme.',
  'Vigas em ângulo': 'Serve para fazer cantos e contornos, e para levar uma peça para o lado sem perder firmeza.',
  'Quadros e placas': 'Fecha uma área grande de uma vez. É boa para a base do robô e para prender várias coisas no mesmo lugar.',
  Conectores: 'Prende duas peças. Com atrito, segura firme; lisa, deixa girar.',
  'Ligar centrais': 'Une duas centrais em um robô só, com vários furos dos dois lados.',
  Eixos: 'Leva o giro do motor para uma roda ou engrenagem. A ponta em cruz não deixa a peça rodar em falso.',
  Engrenagens: 'Passa o giro adiante. Pequena girando grande dá força; grande girando pequena dá velocidade.',
  'Rodas e apoio': 'Encosta no chão. As rodas empurram; a esfera e o patim só apoiam.',
  Contrapesos: 'Muda o lugar do peso. Use do lado oposto ao que está tombando, e o mais baixo que der.',
  'Para a OBR': 'Foi pensada para a pista de resgate: pegar vítimas, proteger sensor ou passar obstáculo.',
  Eletrônica: 'Na montagem, ela ocupa lugar e pesa. Para ler sensores de verdade no programa, ligue a placa de eletrônica em uma porta.',
  'Feitas pela equipe': 'É uma peça para imprimir em 3D ou cortar. Ela já tem furos na distância da LEGO, de 8 em 8 mm.',
};
const SPECIAL: Partial<Record<LegoPiece, string>> = {
  worm: 'A rosca sem fim dá muita força e trava sozinha: o motor gira a engrenagem, mas a engrenagem não gira o motor. É ótima para braço que não pode cair.',
  differential: 'O diferencial deixa uma roda girar mais que a outra na curva, usando um motor só.',
  pinFree: 'O pino liso não segura: ele deixa a peça girar. Use em braços e dobradiças.',
  bush: 'A bucha é uma trava: ela não deixa o eixo escorregar para o lado.',
  shade: 'A capa tapa a luz da sala. Com ela, o sensor de cor lê quase igual em qualquer lugar.',
  rack: 'A cremalheira transforma giro em movimento reto. Boa para garra que abre para os lados e para elevador.',
  turntable: 'A mesa giratória faz uma parte inteira do robô girar em cima da outra.',
  universal: 'A junta universal passa o giro mesmo com os eixos tortos entre si.',
  finger: 'O dedo emborrachado segura sem apertar demais. Use dois, um de frente para o outro.',
};
const decimal = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

/** O que dizer sobre qualquer peça da caixa. */
export function pieceTopic(piece: LegoPiece): Topic {
  const { name, group, size, grams, estimated, kit } = PIECES[piece];
  const holes = pieceHoles(piece).length;
  const insert = piecePegs(piece);
  return {
    id: `peca-${piece}`,
    agent: 'montagem',
    ask: `Para que serve: ${name.toLowerCase()}?`,
    words: `${name} ${group} peca`,
    when: () => 0,
    tips: [
      SPECIAL[piece] ?? USES[group],
      `Ela mede ${size.map(decimal).join(' × ')} mm e pesa ${estimated ? 'cerca de ' : ''}${decimal(grams)} g. ${insert ? 'Ela entra nos furos das outras peças.' : holes > 0 ? `Tem ${holes} ${holes === 1 ? 'furo' : 'furos'} para prender.` : 'Ela não tem furo: precisa ficar apoiada ou presa por outra peça.'} ${kit === 'loose' ? 'Não vem nos kits: é comprada à parte.' : kit === 'team' ? 'A própria equipe faz.' : `Vem no kit: ${KIT_NAMES[kit]}.`}`,
      `Para usar: em Montar peça por peça, toque na peça do robô onde você quer prender. Depois procure “${name}” na caixa e toque nela. Ela chega encaixada. Se ficar longe, arraste e use Encaixar.`,
    ],
  };
}
let pieceTopics: Topic[] | null = null;
export const allPieceTopics = (): Topic[] => (pieceTopics ??= LEGO_PIECES.map(pieceTopic));

/** Explica um aviso da montagem com o nome das peças dele. */
function issueTips(issue: string): string[] {
  if (issue.includes('atravessa')) {
    return [
      'Duas peças estão no mesmo lugar. Na bancada isso não existe: uma precisa sair.',
      'Veja qual das duas é mais fácil de mudar. Muitas vezes basta andar um furo, que são 8 mm.',
      'Toque na peça que vai sair, escolha Passo 8 e use as setas do teclado ou as setas do desenho. Quando o aviso sumir, use Encaixar para ela achar o furo.',
    ];
  }
  if (issue.includes('dentro do chão')) return ['A peça passou para baixo do chão.', 'Aumente o campo Altura dela até o aviso sumir. O botão Encostar faz isso sozinho.'];
  if (issue.includes('tomba')) {
    return [
      'O peso do robô passou do último ponto que toca o chão. É como sentar na ponta do banco.',
      'Há dois caminhos: levar peso para o outro lado ou pôr um apoio mais longe. Qual deles atrapalha menos o seu projeto?',
      'Peça pesada para mexer: a central, a bateria e os motores. Apoio: uma esfera a mais, no chão, do lado para onde ele tomba.',
    ];
  }
  if (issue.includes('sensor de distância')) return ['O sensor de distância enxerga em linha reta. Ele está vendo uma peça do próprio robô.', 'Suba o sensor, ou abaixe a peça da frente, até o caminho ficar livre.'];
  if (issue.startsWith('Falta prender')) {
    return [
      'Encostar não é prender. Falta uma viga ou um pino que chegue até ela.',
      'Procure o caminho mais curto até algo que já está preso à central. Que tamanho de viga cobre essa distância? Cada furo são 8 mm.',
      'Toque na peça solta, abra Vigas na caixa e escolha o tamanho. A viga chega encaixada nela. Depois prenda a outra ponta.',
    ];
  }
  return [
    'Esta peça não encosta em nada do robô: se ele andar, ela fica para trás.',
    'Aproxime a peça da parte onde ela deve ficar. Depois toque nela e use Encaixar: ela vai para o furo mais perto.',
  ];
}

function errorTips(error: string): string[] {
  const line = /linha (\d+)/.exec(error)?.[1];
  return [
    `O programa parou aqui: ${error}`,
    `${line ? `Comece pela linha ${line} e pela de cima dela.` : 'Comece pela última coisa que você mudou.'} Os erros mais comuns são: nome escrito de dois jeitos, dois-pontos esquecido no fim de um if ou while, e espaços diferentes no começo da linha.`,
    'Use o botão Uma linha para rodar devagar e ver em que ponto o robô faz o que você não esperava. Se ainda não achar, volte ao último programa que funcionava e mude uma coisa por vez.',
  ];
}

/** Dúvidas do momento, da mais urgente para a menos. */
export function liveTopics({ snap, layout, pick, manual }: GuideContext): Topic[] {
  const found: Topic[] = [];
  const lego = snap.tab === 'lego';
  if (lego) {
    if (manual) {
      found.push({
        id: `manual-${manual}`,
        agent: 'montagem',
        ask: `O que eu confiro no passo “${manual}”?`,
        when: () => 12,
        tips: [
          'Olhe só para as peças com contorno laranja. Gire o desenho com o dedo e compare com o que está na sua mão.',
          'Três perguntas resolvem quase tudo: a peça está do lado certo? Os furos estão alinhados? Sobrou alguma peça do quadro deste passo?',
          'Se não encaixa, volte um passo no manual e compare de novo. O erro quase sempre está na peça anterior.',
        ],
      });
    }
    layout.issues.slice(0, 5).forEach((issue, i) =>
      found.push({ id: `aviso-${issue}`, agent: 'montagem', ask: `Como resolvo: “${issue.replace(/\.$/, '')}”?`, when: () => 10 - i, tips: issueTips(issue) }),
    );
    if (pick !== null) {
      if (typeof pick === 'number') {
        const piece = snap.lego.build?.extras?.[pick]?.piece;
        if (piece) found.push({ ...pieceTopic(piece), when: () => 11 });
      } else {
        found.push({
          id: `lugar-${pick}`,
          agent: 'montagem',
          ask: `Onde é melhor pôr: ${SLOT_NAME[pick].toLowerCase()}?`,
          when: () => 11,
          tips: PLACE[pick.startsWith('color') ? 'color' : pick.startsWith('tof') ? 'tof' : pick] ?? ['Deixe perto do meio do robô, baixa e presa por dois pontos.'],
        });
      }
    }
    if (snap.legoRun.error) found.push({ id: `erro-${snap.legoRun.error}`, agent: 'programacao', ask: 'Por que o meu programa parou?', when: () => 12, tips: errorTips(snap.legoRun.error) });
  }
  if (snap.tab === 'electronics' || snap.tab === 'arena') {
    if (snap.firmwareError) found.push({ id: `compila-${snap.firmwareError}`, agent: 'programacao', ask: 'Por que o meu código não compila?', when: () => 12, tips: errorTips(snap.firmwareError) });
    const names = new Map(snap.parts.map((p) => [p.instanceId, CATALOG_BY_ID[p.componentId]?.shortName]));
    snap.issues
      .filter((i) => i.severity !== 'INFO')
      .slice(0, 5)
      .forEach((i, k) => {
        const where = (i.affectedPartIds).map((id) => names.get(id)).filter(Boolean);
        found.push({
          id: `erc-${i.id}`,
          agent: 'eletronica',
          ask: `O que é este aviso: “${i.title.replace(/\.$/, '')}”?`,
          when: () => (i.severity === 'CRITICAL' ? 12 : 9) - k * 0.1,
          tips: [
            `${i.severity === 'CRITICAL' ? 'É sério: na vida real, isso pode queimar uma peça.' : 'Não queima nada na hora, mas pode falhar na prova.'}${where.length ? ` Olhe para: ${[...new Set(where)].join(', ')}.` : ''}`,
            i.message,
            ...(i.suggestion ? [i.suggestion] : ['Arrume um fio por vez e veja o aviso mudar. Assim você aprende qual deles era o problema.']),
          ],
        });
      });
  }
  return found;
}

const PLACE: Record<string, string[]> = {
  hub: ['No meio do robô e o mais baixo que der: é a peça mais pesada.', 'Deixe a tela e os botões livres para o dedo, e as portas com espaço para o cabo dobrar.'],
  hub2: ['Em cima da primeira, ela não aumenta o tamanho do robô, mas deixa ele mais alto. Atrás, ela ajuda a equilibrar um braço na frente.', 'Nos dois casos, ela precisa de vigas ligando os furos das duas centrais. Use Prender a segunda central se não quiser fazer uma por uma.'],
  caster: ['Longe das rodas e do lado para onde o peso cai. Quanto mais longe, mais firme o robô fica.', 'Longe demais, ela enrosca na rampa. Teste na pista com rampa antes de decidir.'],
  color: ['Na frente das rodas, para o robô ter tempo de corrigir antes de perder a linha.', 'Perto do chão: teste entre meio e dois centímetros. Longe demais do eixo, o robô balança; perto demais, ele corrige tarde.', 'Mude um centímetro por vez e compare o tempo de volta. Anote: é assim que se acha o melhor lugar.'],
  distance: ['Na frente, no centro, sem nada na linha de visão dele.', 'Na altura do obstáculo que ele precisa ver. Alto demais, ele passa por cima de coisas baixas.'],
  touch: ['É a primeira peça a encostar. Ponha mais à frente do que tudo.', 'Um para-choque largo ligado a ele faz o robô sentir batidas que não são bem no centro.'],
  gyro: ['Deitado e longe de peças que tremem.', 'O lugar no robô quase não muda a leitura de giro. O que atrapalha é ele estar frouxo ou torto.'],
  board: ['Longe do chão e com espaço embaixo, para nada de metal encostar nela.', 'Perto da porta que ela usa: fio curto dá menos problema.'],
  camera: ['Alta e inclinada para baixo, para ver a linha antes do robô chegar nela.', 'Mais alta, ela vê mais longe e treme mais. Prenda em dois pontos.'],
  line8: ['Bem na frente e bem baixa, paralela ao chão.', 'Se um lado ficar mais alto que o outro, os oito valores saem diferentes na mesma cor.'],
  tof: ['Virado para o lado, na altura da parede que ele precisa acompanhar.', 'Recue um pouco: muito perto, esse sensor não mede bem.'],
};
