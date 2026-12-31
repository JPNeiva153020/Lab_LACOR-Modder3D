export type Vec3 = [x: number, y: number, z: number];

export type SceneId = 'casa' | 'fazenda' | 'hospital' | 'cidade' | 'fabrica';

export interface Spot {
  name: string;
  /** Metros, com o chão em y = 0. O desenho de cada cenário está em challenges/*Scene.ts. */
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

export const FARM_SPOTS = {
  cocho: s('Dentro do cocho', [-4.6, 0.62, 2.15], 'fica mergulhado na água que os animais bebem'),
  ninhada: s('Dentro do galinheiro', [0.75, 1.42, -1.25], 'fica coberto, virado para os poleiros e para a entrada'),
  portinhola: s('Portinhola do galinheiro', [0.3, 0.72, -0.72], 'fica na passagem estreita por onde as galinhas entram'),
  mourao: s('Mourão no meio do pasto', [-2.75, 1.2, 0.65], 'fica a céu aberto, longe de qualquer sombra'),
  estufaDentro: s('Dentro da estufa', [4.7, 1.0, -1.05], 'fica entre as mudas, no ar abafado da estufa'),
  roca: s('Poste no meio da roça', [3.75, 1.15, 1.15], 'fica virado para as fileiras de milho'),
  siloTopo: s('Tampa do silo, por dentro', [-2.1, 2.95, -1.35], 'olha de cima para a pilha de grãos'),
  roscaMotor: s('Fio do motor da rosca', [-0.85, 0.75, -1.75], 'fica no fio que alimenta o motor que sobe os grãos'),
  tanque: s('Tanque de leite', [-3.22, 1.12, -0.7], 'fica encostado no leite, dentro do tanque'),
  porteira: s('Porteira do curral', [-3.35, 0.9, 1.05], 'fica no batente por onde o gado sai para o pasto'),
  torre: s('Caixa d’água da torre', [2.6, 2.3, -1.3], 'fica mergulhado na água que abastece a fazenda'),
  chocadeira: s('Dentro da chocadeira', [-0.6, 0.86, 0.95], 'fica fechado com os ovos, no ar parado e morno'),
  colmeia: s('Dentro da colmeia', [6.8, 0.75, 1.8], 'fica entre os favos, no meio das abelhas'),
  lago: s('Beira do tanque de peixes', [-0.3, 0.2, 2.78], 'fica mergulhado na água dos peixes'),
  estacao: s('Mastro do tempo', [0.55, 1.8, 0.45], 'fica a céu aberto, no alto, onde o vento bate primeiro'),
  trator: s('Capô do trator', [-1.35, 1.0, 1.9], 'fica preso ao trator, e se inclina e esquenta junto com ele'),
  cerca: s('Arame da cerca', [-5.6, 0.8, 2.85], 'fica preso à cerca e se mexe junto com ela'),
  ninho: s('Calha dos ovos', [1.95, 0.55, -0.95], 'fica no caminho estreito por onde rola um ovo de cada vez'),
  canteiro: s('Terra da estufa', [4.1, 0.55, -1.0], 'fica enterrado, junto das raízes das mudas'),
  comedouro: s('Depósito de ração', [-6.45, 1.0, 2.35], 'olha de cima para a ração que cai no cocho'),
  milharal: s('Terra do milharal', [5.7, 0.25, 1.6], 'fica enterrado entre as fileiras de milho'),
  celeiro: s('Porta do celeiro', [-5.1, 1.62, -0.65], 'fica no alto da porta e vê quem chega ao celeiro'),
  bomba: s('Fio da bomba do poço', [2.05, 0.6, -0.95], 'fica no fio que alimenta a bomba de água'),
} satisfies Record<string, Spot>;

export const HOSPITAL_SPOTS = {
  soro: s('Frasco de soro', [-3.02, 1.95, -1.2], 'fica dentro do frasco que pinga no paciente'),
  leito: s('Lateral da cama', [-2.2, 0.85, -0.45], 'fica ao alcance da mão de quem está deitado'),
  batente: s('Batente da porta do quarto', [-1.32, 1.35, 0.55], 'fica por onde a enfermeira entra no quarto'),
  gel: s('Embaixo do frasco de álcool', [-0.75, 1.15, -1.42], 'fica virado para a mão de quem se aproxima do frasco'),
  vacinas: s('Dentro da geladeira de vacinas', [0.95, 1.25, -1.2], 'fica fechado no frio, junto das doses'),
  antecamara: s('Teto da antecâmara', [2.35, 2.2, -0.4], 'vê quem está entre as duas portas'),
  isolamento: s('Porta do isolamento', [2.02, 1.2, 0.72], 'fica do lado de fora, na altura da mão'),
  rampa: s('Entrada das ambulâncias', [-4.85, 1.1, 1.75], 'fica virado para a rampa por onde a ambulância chega'),
  urgencia: s('Porta da urgência', [-4.75, 0.75, -0.9], 'fica na passagem estreita por onde entra a maca'),
  peito: s('Peito do paciente', [-2.95, 1.0, -0.95], 'fica encostado em quem está deitado e sente cada batida'),
  grade: s('Grade da cama', [-3.42, 0.95, 0.0], 'fica na beirada por onde o paciente desce da cama'),
  quartoParede: s('Parede do quarto', [-3.35, 1.5, -1.88], 'fica na altura do rosto, no ar que o paciente respira'),
  incubadora: s('Dentro da incubadora', [-4.0, 1.12, 1.25], 'fica fechado com o bebê, no ar morno'),
  carrinho: s('Carrinho de remédios', [-2.1, 1.05, 1.5], 'fica na frente das gavetas, à mão de quem pega o remédio'),
  cadeira: s('Cadeira de rodas', [-2.95, 0.72, 2.5], 'fica embaixo do assento e vai junto com a cadeira'),
  recepcao: s('Balcão da recepção', [0.0, 1.2, 1.2], 'fica ao alcance da mão de quem chega e de quem atende'),
  espera: s('Placa da sala de espera', [3.85, 1.25, 2.3], 'fica virado para o banco onde as pessoas esperam'),
  jardim: s('Terra do jardim', [0.4, 0.42, 2.65], 'fica enterrado, junto das raízes das flores'),
  autoclave: s('Porta da autoclave', [3.6, 1.05, 1.55], 'fica encostado na máquina que esteriliza com vapor'),
  sangue: s('Geladeira do banco de sangue', [4.55, 1.05, 1.5], 'fica fechado no frio, junto das bolsas'),
  oxigenio: s('Central de oxigênio', [5.75, 1.25, -1.0], 'fica ao lado dos cilindros e das válvulas'),
  gerador: s('Quadro do gerador', [6.35, 1.15, 0.25], 'fica nos fios que trazem a energia da rua e a do gerador'),
  lixo: s('Tampa do lixo hospitalar', [5.7, 0.95, 1.35], 'olha de cima para dentro do cesto de lixo'),
  caixaTelhado: s('Caixa d’água do hospital', [-3.4, 3.35, -0.95], 'fica mergulhado na água que abastece o prédio'),
  telhadoHospital: s('Telhado do hospital', [-1.2, 2.85, -0.75], 'fica a céu aberto, em cima do prédio'),
} satisfies Record<string, Spot>;

export const CITY_SPOTS = {
  bueiro: s('Boca do bueiro', [-3.7, 0.22, 2.35], 'fica no ponto mais baixo da rua, para onde a água corre'),
  trilho: s('Colado ao trilho', [5.55, 0.3, -1.35], 'fica preso ao aço e treme quando o trem vem longe'),
  semaforo: s('Poste do semáforo', [-1.75, 1.15, 2.45], 'fica na calçada, ao alcance de quem vai atravessar'),
  lombada: s('Dentro da lombada', [0.75, 0.22, 1.35], 'fica embaixo do pneu de quem passa'),
  asfalto: s('Enterrado depois da lombada', [2.55, 0.18, 1.35], 'fica debaixo do asfalto, dois metros à frente da lombada'),
  coreto: s('Caixa de som da praça', [-6.35, 1.0, -0.7], 'fica ao lado de onde a banda toca'),
  telhadoEscola: s('Telhado da escola', [2.1, 2.42, -2.0], 'fica a céu aberto, acima das árvores'),
  posteRua: s('Poste da calçada', [-3.05, 1.6, 0.35], 'fica virado para a calçada, acima de quem passa'),
  vagaRua: s('Vaga de estacionamento', [1.55, 0.35, -1.0], 'fica no fundo da vaga, na altura do para-choque'),
  lixeiraRua: s('Tampa da lixeira da rua', [0.25, 0.95, 2.78], 'olha de cima para dentro da lixeira'),
  ponto: s('Teto do ponto de ônibus', [-6.0, 1.68, 2.65], 'vê quem espera embaixo da cobertura'),
  bicicletario: s('Bicicletário', [3.75, 0.55, -0.55], 'fica preso ao suporte onde as bicicletas encostam'),
  canteiroRua: s('Terra do canteiro', [2.3, 0.4, 2.8], 'fica enterrado, junto das raízes do canteiro'),
  antena: s('Mastro no alto do prédio', [-0.95, 3.25, -1.95], 'fica a céu aberto, no ar que a cidade inteira respira'),
  caixaPredio: s('Caixa d’água do prédio', [-3.85, 3.6, -1.95], 'fica mergulhado na água que abastece os apartamentos'),
  tampao: s('Embaixo da tampa do esgoto', [-5.0, 0.2, 1.35], 'fica no túnel do esgoto, embaixo da rua'),
  loja: s('Vitrine da loja', [-2.3, 0.6, -1.5], 'fica colado no vidro da loja'),
  padaria: s('Teto da padaria', [-3.85, 1.1, -1.55], 'fica em cima do forno, para onde a fumaça sobe'),
  solar: s('Painel solar da escola', [1.2, 2.3, -1.85], 'fica nos fios do painel, virado para o sol'),
  carregador: s('Carregador de carros', [2.5, 0.85, -0.85], 'fica no fio que leva energia da tomada para o carro'),
  chafariz: s('Bacia da fonte', [-5.2, 0.45, -0.85], 'fica mergulhado na água da fonte'),
  portaoEscola: s('Portão da escola', [2.75, 0.95, -1.45], 'fica no batente por onde os alunos entram'),
  cano: s('Cano embaixo da calçada', [-0.35, 0.2, 0.15], 'fica no chão, bem em cima do cano que passa ali'),
  poste: s('Meio do poste de luz', [-3.05, 1.15, 0.15], 'fica preso ao poste e balança junto com ele'),
} satisfies Record<string, Spot>;

export const FACTORY_SPOTS = {
  prensa: s('Boca da prensa', [-4.55, 1.2, -0.4], 'fica na entrada da prensa, por onde a mão passaria'),
  etiqueta: s('Rente à lateral da esteira', [-1.7, 1.25, 0.92], 'fica a um dedo de distância da lateral da caixa'),
  calhaPecas: s('Calha que solta as peças', [-0.45, 1.72, 0.3], 'fica no tubo por onde cai uma peça de cada vez'),
  painelFabrica: s('Painel do operador', [0.65, 1.35, 1.55], 'fica na altura da mão de quem comanda a linha'),
  portico: s('Pórtico em cima da esteira', [2.0, 2.05, 0.3], 'olha de cima para as caixas que passam'),
  mancal: s('Carcaça do motor grande', [5.35, 1.05, -1.3], 'fica colado no motor: treme e esquenta junto com ele'),
  janelao: s('Janela da fábrica', [2.6, 2.05, -2.35], 'recebe a luz da rua, longe das máquinas'),
  tanqueFab: s('Tanque de água da fábrica', [-2.55, 1.55, -1.45], 'fica mergulhado na água que refrigera as máquinas'),
  fornoFab: s('Boca do forno', [-1.05, 1.35, -1.35], 'fica na porta do forno, no ar que sai dele'),
  celula: s('Entrada da célula do robô', [-2.35, 0.75, 2.45], 'fica na cerca, por onde alguém entraria'),
  elevadorCarga: s('Poço do elevador de carga', [3.75, 0.35, -1.65], 'fica no fundo do poço, embaixo da plataforma'),
  corredorFab: s('Corredor da empilhadeira', [-5.0, 0.3, 2.65], 'fica rente ao chão, na linha por onde ela passa'),
  tubulacao: s('Emenda do cano de gás', [0.75, 1.5, -2.35], 'fica colado na emenda, onde um vazamento começa'),
  quadroForca: s('Quadro de força', [1.75, 1.2, -2.3], 'fica nos fios por onde passa a energia da fábrica inteira'),
  chaoMotor: s('Chão ao lado do motor', [4.75, 0.12, -0.55], 'fica no piso, para onde o óleo escorre'),
  telhaFab: s('Telhado da fábrica', [-1.3, 3.95, -1.6], 'fica a céu aberto, no sol e na chuva'),
  fimEsteira: s('Fim da esteira', [4.0, 1.15, 0.85], 'fica na ponta, onde a caixa precisa ser retirada'),
  meioEsteira: s('Meio da esteira', [0.95, 1.1, 0.85], 'fica na lateral, no caminho de todas as caixas'),
  sobreCacamba: s('Em cima da caçamba', [2.95, 1.3, 1.88], 'olha de cima para dentro da caçamba'),
  compressorAr: s('Compressor de ar', [4.95, 0.75, 2.5], 'fica no corpo do compressor, que treme quando ele trabalha'),
  tetoFab: s('Viga do teto', [-0.3, 2.95, -0.6], 'fica no alto, para onde sobem o calor e a fumaça'),
  pontoFab: s('Relógio de ponto', [-6.2, 1.25, 0.45], 'fica na entrada, onde cada pessoa encosta o cartão'),
} satisfies Record<string, Spot>;

/** Os lugares de cada cenário. */
export const SCENE_SPOTS = { casa: HOUSE_SPOTS, fazenda: FARM_SPOTS, hospital: HOSPITAL_SPOTS, cidade: CITY_SPOTS, fabrica: FACTORY_SPOTS } satisfies Record<SceneId, Record<string, Spot>>;

export type SpotId = keyof typeof HOUSE_SPOTS | keyof typeof FARM_SPOTS | keyof typeof HOSPITAL_SPOTS | keyof typeof CITY_SPOTS | keyof typeof FACTORY_SPOTS;
const SPOTS: Record<SpotId, Spot> = { ...HOUSE_SPOTS, ...FARM_SPOTS, ...HOSPITAL_SPOTS, ...CITY_SPOTS, ...FACTORY_SPOTS };
export const spotOf = (id: SpotId): Spot => SPOTS[id];
export const isSpotId = (id: string): id is SpotId => Object.hasOwn(SPOTS, id);
export const spotsIn = (scene: SceneId): SpotId[] => Object.keys(SCENE_SPOTS[scene]) as SpotId[];

/** O que na casa cada saída do projeto comanda. */
export type Device = 'sirene' | 'varanda' | 'luzPorta' | 'luzAlarme' | 'disjuntor' | 'ventilador' | 'irrigador' | 'lampada' | 'toldo' | 'persiana' | 'exaustor' | 'valvula' | 'bomba' | 'aquecedor' | 'portao' | 'fechadura' | 'luzAviso' | 'luzCama' | 'tremor' | 'cafeteira' | 'comedouro' | 'bebedouro' | 'calha' | 'vagaVerde' | 'vagaAmarela' | 'vagaVermelha' | 'lixeira' | 'registro' | 'tomada'
  | 'avisoCocho' | 'espantalho' | 'janelaEstufa' | 'roscaSilo' | 'roscaTravada' | 'portinhola'
  | 'bombaGel' | 'avisoVacina' | 'luzQuarto' | 'cancelaRampa' | 'luzUrgencia' | 'portaIsolamento' | 'exaustorIsolamento' | 'luzIsolamento'
  | 'placaRua' | 'cancelaTrem' | 'luzTrem' | 'fonte' | 'sinalVerde' | 'sinalAmarelo' | 'sinalVermelho' | 'radarVerde' | 'radarVermelho'
  | 'prensa' | 'luzEtiqueta' | 'esteira' | 'loteCheio' | 'desvio' | 'cacambaCheia' | 'motorGrande' | 'avisoMotor'
  | 'luzCeleiro' | 'porteiraGado' | 'bombaPoco' | 'lampadaChoca' | 'regaMilho' | 'aerador' | 'nevoaEstufa' | 'ventEstufa' | 'luzCultivo' | 'aquecedorEstufa' | 'comedouroGado' | 'fazVerde' | 'fazAmarelo' | 'fazVermelho' | 'farolTrator' | 'resfriador' | 'luzGalinheiro' | 'coleira' | 'tampaTanque'
  | 'luzCabeceira' | 'luzCorredor' | 'grade' | 'camaSobe' | 'hospVerde' | 'hospAmarelo' | 'hospVermelho' | 'gerador' | 'valvulaO2' | 'lampIncubadora' | 'arHosp' | 'bombaHosp' | 'autoclave' | 'gaveta' | 'pulseira' | 'luzEspera' | 'bombaInfusao' | 'umidificador' | 'regaJardim'
  | 'posteLuz' | 'vagaLivre' | 'vagaOcupada' | 'cidVerde' | 'cidAmarelo' | 'cidVermelho' | 'luzPonto' | 'tampaLixo' | 'regaCanteiro' | 'bombaPredio' | 'ventPadaria' | 'portaoEscola' | 'luzVitrine' | 'portaLoja' | 'carregadorLiga' | 'luzFaixa' | 'painelGira' | 'bombaBueiro' | 'botaoTreme'
  | 'fabVerde' | 'fabAmarelo' | 'fabVermelho' | 'luzGalpao' | 'bombaTanque' | 'fornoLiga' | 'exaustorFab' | 'elevador' | 'bracoRobo' | 'luzCorredorFab' | 'valvulaGas' | 'chuveiroFogo' | 'compressor' | 'chaveGeral' | 'pulseiraFab';

/** O que acontece nos cenários além da casa. Cada cena diz o que faz com o número. */
export type Fx =
  | 'cocho' | 'raposa' | 'galinhas' | 'passaros' | 'calor' | 'grao' | 'pedra'
  | 'soro' | 'chamando' | 'enfermeira' | 'mao' | 'vacinaAberta' | 'vacinaQuente' | 'ambulancia' | 'maca' | 'visitante'
  | 'enchente' | 'trem' | 'musica' | 'pedestre' | 'carro'
  | 'maoPrensa' | 'caixa' | 'semEtiqueta' | 'pecas' | 'caixaGrande' | 'cheias' | 'operador' | 'treme' | 'fumaca'
  | 'leite' | 'leiteQuente' | 'bezerro' | 'gado' | 'caixaFaz' | 'choca' | 'abelhas' | 'lago' | 'vento' | 'fumacaTrator' | 'tombaTrator' | 'cercaCaida' | 'ovo' | 'racao' | 'milhoSeco' | 'mudaSeca' | 'vaqueiro' | 'fogoPalha' | 'geada'
  | 'levanta' | 'caido' | 'batida' | 'vazaO2' | 'semLuz' | 'fumacaGerador' | 'espera' | 'cadeira' | 'cadeiraAnda' | 'sangueQuente' | 'vapor' | 'caixaHosp' | 'jardimSeco' | 'barulho' | 'calorHosp' | 'lixoHosp' | 'bebe' | 'arRuim' | 'goteira'
  | 'onibus' | 'passageiro' | 'carroVaga' | 'lixoRua' | 'bicis' | 'ladrao' | 'fumacaPadaria' | 'gasBueiro' | 'arCidade' | 'caixaPredio' | 'canteiroSeco' | 'canoFurado' | 'alunos' | 'posteBate'
  | 'tanqueFab' | 'fornoQuente' | 'fogoFab' | 'empilhadeira' | 'visitanteFab' | 'vazaGas' | 'oleo' | 'cargaElevador' | 'poeiraFab' | 'goteiraFab';

/** Como o cenário está em um momento do teste. */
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
  /** Só nos cenários além da casa. */
  fx?: Partial<Record<Fx, number>>;
}
