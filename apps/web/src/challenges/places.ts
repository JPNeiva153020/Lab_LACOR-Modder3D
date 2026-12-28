export type Vec3 = [x: number, y: number, z: number];

export interface Spot {
  name: string;
  /** Metros, com o chão em y = 0. O desenho da casa está em challenges/houseScene.ts. */
  at: Vec3;
  /** Como é o lugar. Ajuda a escolher e explica por que ele não serve. */
  trait: string;
}

const s = (name: string, at: Vec3, trait: string): Spot => ({ name, at, trait });

export const HOUSE_SPOTS = {
  telhado: s('Telhado', [-1.6, 2.93, -0.9], 'fica a céu aberto, no ponto mais alto da casa'),
  varal: s('Poste do varal', [4.0, 1.95, -0.5], 'fica a céu aberto, ao lado das roupas'),
  horta: s('Terra da horta', [4.6, 0.38, 1.25], 'fica enterrado, junto das raízes'),
  janela: s('Janela da sala', [-0.6, 1.04, -1.42], 'recebe a luz da rua, protegido da chuva pelo vidro'),
  porta: s('Porta da rua', [1.05, 1.45, -1.42], 'fica no batente, onde a porta encosta e as pessoas chegam'),
  parede: s('Parede da sala', [0.12, 1.55, -1.42], 'fica no meio da casa, coberto, na altura da mão'),
  quarto: s('Ao lado da cama', [1.4, 0.66, -1.12], 'fica coberto, na altura de quem dorme'),
  fogao: s('Teto, em cima do fogão', [-2.42, 2.1, -1.2], 'fica no alto, para onde o ar quente sobe'),
  botijao: s('Rente ao piso, perto do botijão', [-1.6, 0.2, -0.36], 'fica no ponto mais baixo da cozinha'),
  quadro: s('Dentro do quadro de luz', [-2.82, 1.5, 0.62], 'fica encostado nos fios que alimentam a casa'),
  bocas: s('Parede atrás do fogão', [-2.2, 1.32, -1.42], 'fica de frente para as bocas do fogão'),
  cozinha: s('Parede da cozinha', [-1.24, 1.5, -1.0], 'vê quem está em volta do fogão'),
  geladeira: s('Dentro da geladeira', [-2.72, 1.5, -0.96], 'fica fechado no escuro e no frio'),
  lavadora: s('Lateral da máquina de lavar', [-2.3, 0.62, 1.32], 'fica colado na máquina e treme junto com ela'),
  aquario: s('Água do aquário', [0.86, 0.86, 0.36], 'fica mergulhado na água dos peixes'),
  caixa: s('Dentro da caixa d’água', [-5.7, 3.0, -0.35], 'fica mergulhado na água da caixa'),
  garagem: s('Moldura do portão da garagem', [-4.02, 1.7, 1.55], 'fica virado para a entrada, onde passam as pessoas e o carro'),
  vaga: s('Fundo da garagem', [-5.45, 0.95, -1.42], 'fica no fundo da vaga, coberto, na altura do para-choque e do escapamento'),
  correio: s('Boca da caixa de correio', [-1.0, 0.92, 2.88], 'fica dentro da caixa de correio, por onde a carta entra'),
  remedios: s('Armário de remédios', [2.72, 1.3, -1.24], 'fica na borda do armário, onde a portinha encosta'),
  cisterna: s('Tonel de água da chuva', [3.62, 0.8, -1.3], 'fica mergulhado na água que desce da calha'),
  piscina: s('Beira da piscina', [6.5, 0.45, 1.2], 'fica virado para a borda da piscina, a céu aberto'),
  casinha: s('Casinha do cachorro', [6.45, 0.86, 2.55], 'fica no canto do cachorro, longe dos quartos'),
  pote: s('Pote de água do cachorro', [5.45, 0.16, 2.72], 'fica mergulhado na água do cachorro'),
  pia: s('Embaixo da pia', [-2.12, 0.2, -0.78], 'fica no piso do armário, onde a água de um cano solto pinga'),
  vaso: s('Vaso da sala', [0.12, 0.36, -1.18], 'fica enterrado, junto das raízes da planta'),
  tomada: s('Tomada da TV', [-0.18, 0.62, -1.42], 'fica no fio que alimenta a televisão'),
  bici: s('Quadro da bicicleta', [-4.36, 0.62, 0.35], 'fica preso à bicicleta e se inclina junto com ela'),
  lixeira: s('Frente da lixeira', [1.6, 0.36, 2.62], 'fica virado para quem chega com o lixo na mão'),
  tampa: s('Tampa da lixeira, por dentro', [1.6, 0.66, 2.35], 'olha de cima para dentro da lixeira'),
  painel: s('Painel solar', [2.1, 3.04, -0.75], 'fica nos fios do painel, em cima do telhado'),
} satisfies Record<string, Spot>;

export type SpotId = keyof typeof HOUSE_SPOTS;
export const spotOf = (id: SpotId): Spot => HOUSE_SPOTS[id];
export const isSpotId = (id: string): id is SpotId => Object.hasOwn(HOUSE_SPOTS, id);

/** O que na casa cada saída do projeto comanda. */
export type Device = 'sirene' | 'varanda' | 'luzPorta' | 'luzAlarme' | 'disjuntor' | 'ventilador' | 'irrigador' | 'lampada' | 'toldo' | 'persiana' | 'exaustor' | 'valvula' | 'bomba' | 'aquecedor' | 'portao' | 'fechadura' | 'luzAviso' | 'luzCama' | 'tremor' | 'cafeteira' | 'comedouro' | 'bebedouro' | 'calha' | 'vagaVerde' | 'vagaAmarela' | 'vagaVermelha' | 'lixeira' | 'registro' | 'tomada';

/** Como a casa está em um momento do teste. */
export interface HouseState {
  sky: 'dia' | 'noite' | 'chuva';
  /** Onde há uma pessoa. */
  person?: 'porta' | 'sala' | 'quarto' | 'cozinha' | 'garagem' | 'correio' | 'piscina' | 'lixeira';
  doorOpen?: boolean;
  /** Vazamento, de 0 a 1. */
  gas?: number;
  /** Fio esquentando no quadro. */
  hotWire?: boolean;
  /** Dia de calor. */
  heat?: boolean;
  dryGarden?: boolean;
  /** Água na caixa, de 0 a 1. Em 1 ela transborda. */
  tank?: number;
  fridgeOpen?: boolean;
  washing?: boolean;
  /** Fogo aceso no fogão. */
  flame?: boolean;
  baby?: 'dorme' | 'chora';
  /** Cartas na caixa de correio. */
  mail?: number;
  /** Carro: 0 na vaga, 1 na rua. Sem valor, está parado com o portão fechado. */
  car?: number;
  /** Fumaça na cozinha, de 0 a 1. */
  smoke?: number;
  /** Fumaça do escapamento na garagem, de 0 a 1. */
  exhaust?: number;
  /** Ar pesado no quarto, de 0 a 1. */
  stuffy?: number;
  /** Alguém bate no vidro da janela. */
  knock?: boolean;
  medicineOpen?: boolean;
  /** Água no tonel da chuva, de 0 a 1. */
  barrel?: number;
  /** Água no pote do cachorro, de 0 a 1. */
  bowl?: number;
  dog?: 'dorme' | 'acordado' | 'late';
  /** Água no piso da cozinha, de 0 a 1. */
  leak?: number;
  /** Televisão ligada por alguém. Sem energia na tomada ela apaga. */
  tv?: boolean;
  bikeDown?: boolean;
  /** Lixo na lixeira, de 0 a 1. */
  trash?: number;
  dryPlant?: boolean;
  /** Vento forte no varal. */
  wind?: boolean;
  /** Terra encharcada, com poça. */
  soggy?: boolean;
}
