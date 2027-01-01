import { devicesOf } from '../lego/parts.js';
import type { AgentId, GuideContext } from './types.js';

export interface Agent {
  id: AgentId;
  /** Nome curto do botão. */
  name: string;
  does: string;
  /** O que ele diz ao abrir, olhando para o projeto. */
  hello: (c: GuideContext) => string;
  /** Papel dele quando a pergunta vai para uma IA de fora. */
  role: string;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const AGENTS: Agent[] = [
  {
    id: 'montagem',
    name: 'Montagem',
    does: 'Peças, encaixes, equilíbrio e peso',
    hello: ({ snap, layout }) => {
      if (snap.tab === 'electronics') return 'Aqui eu ajudo com a parte mecânica. Abra a aba EV3 e SPIKE para eu olhar o seu robô.';
      const [w, h, d] = layout.sizeMm.map((v) => Math.round(v / 10));
      const loose = layout.parts.filter((p) => p.extra !== undefined).length;
      const state = layout.issues.length > 0 ? `Achei ${count(layout.issues.length, 'ponto para arrumar', 'pontos para arrumar')}.` : 'Não achei nada solto nem atravessado.';
      return `Olhei o seu robô: ${Math.round(layout.grams)} g, ${w} × ${h} × ${d} cm${loose ? ` e ${count(loose, 'peça da caixa', 'peças da caixa')}` : ''}. ${state}`;
    },
    role: 'Seu papel é montagem mecânica: peças, encaixes, equilíbrio, peso e a ordem de montar.',
  },
  {
    id: 'programacao',
    name: 'Programação',
    does: 'Blocos, Python e erros do programa',
    hello: ({ snap }) => {
      if (snap.tab === 'electronics') return snap.firmwareError ? 'Seu código do Arduino não passou no compilador. Posso ajudar a achar o motivo.' : 'Seu código do Arduino está compilando. Em que parte você travou?';
      if (snap.legoRun.error) return 'Seu programa parou com um erro. Vamos olhar juntos?';
      return `Seu programa tem ${count(snap.lego.code.split('\n').filter((l) => l.trim()).length, 'linha', 'linhas')}. Em que parte você travou?`;
    },
    role: 'Seu papel é programação: explicar a lógica, achar erros e ensinar, com trechos pequenos.',
  },
  {
    id: 'eletronica',
    name: 'Eletrônica',
    does: 'Placas, sensores, fios e bateria',
    hello: ({ snap }) => {
      const bad = snap.issues.filter((i) => i.severity !== 'INFO').length;
      if (snap.parts.length === 0) return 'Sua bancada está vazia. Quer saber por onde começar?';
      return `Sua bancada tem ${count(snap.parts.length, 'peça', 'peças')} e ${count(snap.wires.length, 'fio', 'fios')}. ${bad ? `A verificação elétrica achou ${count(bad, 'problema', 'problemas')}.` : 'A verificação elétrica não achou problema.'}`;
    },
    role: 'Seu papel é eletrônica: placas, sensores, fios, energia e segurança elétrica.',
  },
  {
    id: 'estrategia',
    name: 'Estratégia',
    does: 'Pista, prova, tempo e testes',
    hello: ({ snap, layout }) => `Seu robô tem ${count(devicesOf(snap.lego).filter((d) => !d.startsWith('motor')).length, 'sensor', 'sensores')} e pesa ${Math.round(layout.grams)} g. Vamos pensar no que faz mais diferença na prova?`,
    role: 'Seu papel é estratégia de competição: prioridades, testes, riscos e uso do tempo. Lembre a equipe de conferir o regulamento da edição dela.',
  },
  {
    id: 'equipe',
    name: 'Equipe',
    does: 'Liderança, organização e conflitos',
    hello: () => 'Robô bom sai de equipe organizada. Posso ajudar com papéis, prazos, reuniões e conversas difíceis.',
    role: 'Seu papel é liderança e organização de equipe de robótica: papéis, prazos, reuniões, apresentação e conflitos.',
  },
  {
    id: 'duvidas',
    name: 'Dúvidas',
    does: 'Como usar cada parte do sistema',
    hello: () => 'Me conte o que você quer fazer no laboratório. Se não souber como perguntar, toque em uma das opções abaixo.',
    role: 'Seu papel é tirar dúvidas gerais de robótica e de uso do laboratório.',
  },
];
export const agentOf = (id: AgentId): Agent => AGENTS.find((a) => a.id === id)!;
