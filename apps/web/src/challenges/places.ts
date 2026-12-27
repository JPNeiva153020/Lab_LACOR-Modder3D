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
} satisfies Record<string, Spot>;

export type SpotId = keyof typeof HOUSE_SPOTS;
export const spotOf = (id: SpotId): Spot => HOUSE_SPOTS[id];
export const isSpotId = (id: string): id is SpotId => Object.hasOwn(HOUSE_SPOTS, id);

/** O que na casa cada saída do projeto comanda. */
export type Device = 'sirene' | 'varanda' | 'luzPorta' | 'luzAlarme' | 'disjuntor' | 'ventilador' | 'irrigador' | 'lampada' | 'toldo' | 'persiana' | 'exaustor' | 'valvula';

/** Como a casa está em um momento do teste. */
export interface HouseState {
  sky: 'dia' | 'noite' | 'chuva';
  /** Onde há uma pessoa. */
  person?: 'porta' | 'sala' | 'quarto';
  doorOpen?: boolean;
  /** Vazamento, de 0 a 1. */
  gas?: number;
  /** Fio esquentando no quadro. */
  hotWire?: boolean;
  /** Dia de calor. */
  heat?: boolean;
  dryGarden?: boolean;
}
