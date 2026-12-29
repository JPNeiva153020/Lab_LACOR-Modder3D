import type { WorkspaceTab } from '../store/useLabStore.js';
import type { HomePage } from '../store/useUiStore.js';

export interface TourStep {
  /** O que fica em destaque; sem alvo, o cartão vai para o centro. */
  target?: string;
  /** Estúdio que precisa estar aberto; sem ele, o passo acontece na tela inicial. */
  studio?: WorkspaceTab;
  /** Página da tela inicial; sem ela, o Início. */
  area?: HomePage;
  title: string;
  text: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Conheça o laboratório',
    text: 'Em uns dois minutos você vê onde fica cada coisa. Nada do que aparecer aqui é salvo.',
  },
  {
    target: '[data-testid="goal-circuit"]',
    title: 'Escolha o que quer fazer',
    text: 'Cada atalho abre um projeto pronto, já no lugar certo: circuito, peça em 3D, pista, sumô ou EV3 e SPIKE. Role a página para conhecer cada um.',
  },
  {
    target: 'nav[aria-label="Área"]',
    title: 'As áreas do laboratório',
    text: 'Treino é para aulas e estudo. Eventos tem os robôs de prova e a pista. Em Meus projetos fica tudo o que você criou.',
  },
  {
    area: 'scenarios',
    target: '[data-testid="scenario-next"]',
    title: 'Projetos reais',
    text: 'Um morador conta um problema. Você entra na casa em 3D, escolhe a peça e o lugar, monta, programa e testa.',
  },
  {
    area: 'learn',
    target: '[data-testid="module-eletricidade"]',
    title: 'Aprender do zero',
    text: 'Módulos com aulas curtas e quiz, e a explicação de cada peça do sistema.',
  },
  {
    area: 'training',
    target: '[data-testid="template-training-blink"]',
    title: 'Comece por um modelo',
    text: 'Cada cartão abre um projeto pronto para você mudar. Se preferir criar do zero, use o Projeto em branco.',
  },
  {
    area: 'training',
    target: '#missoes',
    title: 'Missões',
    text: 'Aqui você aprende fazendo: cada missão tem passos curtos e o sistema confere se deu certo.',
  },
  {
    studio: 'electronics',
    target: 'nav[aria-label="Estúdios"]',
    title: 'Os estúdios de um projeto',
    text: 'Este é um seguidor de linha. O mesmo projeto tem a parte elétrica, as peças, a montagem e a pista, uma em cada aba.',
  },
  {
    studio: 'electronics',
    target: '[data-testid="catalog-search"]',
    title: 'Peças',
    text: 'Procure uma peça e clique nela para colocar na bancada. Para ligar, clique em um pino e depois no outro.',
  },
  {
    studio: 'electronics',
    target: '[data-testid="btn-erc-status"]',
    title: 'Conferência da ligação',
    text: 'O sistema avisa aqui se algo está ligado errado, antes de você queimar uma peça de verdade.',
  },
  {
    studio: 'electronics',
    target: '[data-testid="btn-code-drawer"]',
    title: 'Código',
    text: 'Abra para programar o Arduino em texto ou em blocos.',
  },
  {
    studio: 'electronics',
    target: '[data-testid="btn-sim-toggle"]',
    title: 'Simular',
    text: 'Roda o código no Arduino virtual. LEDs, motores e sensores reagem na bancada.',
  },
  {
    studio: 'cad',
    target: '[data-testid="tab-cad"]',
    title: 'Criar peças',
    text: 'Desenhe o chassi e outras peças em 3D. Dá para exportar para impressora 3D ou corte a laser.',
  },
  {
    studio: 'assembly',
    target: '[data-testid="tab-assembly"]',
    title: 'Montagem',
    text: 'Junte peças e componentes no robô, confira o tamanho e o peso do regulamento e mande para a Arena.',
  },
  {
    studio: 'arena',
    target: '[data-testid="tab-arena"]',
    title: 'Arena',
    text: 'Teste o robô na pista, na rampa ou no sumô, com física e com o seu código no comando.',
  },
  {
    studio: 'lego',
    target: '[data-testid="tab-lego"]',
    title: 'EV3 e SPIKE',
    text: 'Programe robôs EV3 e SPIKE em blocos ou Python e teste com sensores e câmera.',
  },
  {
    studio: 'electronics',
    target: '[data-testid="btn-export"]',
    title: 'Salvar e levar',
    text: 'O projeto é salvo sozinho neste navegador. Exporte um arquivo para guardar uma cópia ou mandar a alguém.',
  },
  {
    title: 'Pronto',
    text: 'Escolha um modelo para começar. O botão Tutorial, nesta tela, mostra tudo de novo.',
  },
];
