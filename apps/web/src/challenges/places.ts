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
} satisfies Record<string, Spot>;

export type SpotId = keyof typeof HOUSE_SPOTS;
export const spotOf = (id: SpotId): Spot => HOUSE_SPOTS[id];
export const isSpotId = (id: string): id is SpotId => Object.hasOwn(HOUSE_SPOTS, id);

/** O que na casa cada saída do projeto comanda. */
export type Device = 'sirene' | 'varanda' | 'luzPorta' | 'luzAlarme' | 'disjuntor' | 'ventilador' | 'irrigador' | 'lampada' | 'toldo' | 'persiana' | 'exaustor' | 'valvula' | 'bomba' | 'aquecedor' | 'portao' | 'fechadura';

/** Como a casa está em um momento do teste. */
export interface HouseState {
  sky: 'dia' | 'noite' | 'chuva';
  /** Onde há uma pessoa. */
  person?: 'porta' | 'sala' | 'quarto' | 'cozinha' | 'garagem';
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
}
