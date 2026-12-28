import { Suspense, lazy, type ComponentType } from 'react';

const solids = () => import('./solidos.js');
const machines = () => import('./maquinas.js');
const logic = () => import('./logica.js');
const systems = () => import('./sistemas.js');
const part = <M,>(load: () => Promise<M>, pick: (m: M) => ComponentType) => lazy(() => load().then((m) => ({ default: pick(m) })));

export const VIZ = {
  rastreio: ['Acompanhe o laço linha a linha', part(logic, (m) => m.Rastreio)],
  verdade: ['Compare duas expressões', part(logic, (m) => m.Verdade)],
  tangente: ['Mova o ponto e veja a inclinação', part(logic, (m) => () => <m.Calculo />)],
  area: ['Some retângulos até chegar na área', part(logic, (m) => () => <m.Calculo area />)],
  dados: ['Jogue os dados', part(logic, (m) => m.Dados)],
  crescimento: ['Aumente a entrada e compare', part(logic, (m) => m.Crescimento)],
  funil: ['Filtrar, transformar e juntar', part(logic, (m) => m.Funil)],
  automato: ['Este autômato reconhece múltiplos de 3', part(logic, (m) => m.Automato)],
  tokens: ['Escreva uma conta e veja a árvore', part(logic, (m) => m.Tokens)],
  ordenacao: ['Ordene as barras em 3D', part(solids, (m) => m.Ordenacao)],
  pilha: ['Pilha e fila em 3D', part(solids, (m) => m.Pilha)],
  matriz: ['Transforme o cubo com a matriz', part(solids, (m) => m.Matriz)],
  gradiente: ['Desça até o menor erro', part(solids, (m) => m.Gradiente)],
  luz: ['Luz, material e triângulos', part(solids, (m) => m.Luz)],
  portas: ['Ligue as entradas da porta lógica', part(machines, (m) => m.Portas)],
  cpu: ['Um programa dentro do processador', part(machines, (m) => m.Cpu)],
  escalonador: ['Quem usa o processador primeiro?', part(machines, (m) => m.Escalonador)],
  pid: ['Ajuste o robô seguidor de linha', part(machines, (m) => m.Pid)],
  arvore: ['Monte uma árvore de busca', part(systems, (m) => m.Arvore)],
  grafo: ['Percorra o grafo', part(systems, (m) => m.Grafo)],
  camadas: ['Siga um pedido pela rede', part(systems, (m) => m.Camadas)],
  replicas: ['Derrube servidores', part(systems, (m) => m.Replicas)],
  cifra: ['Gire o disco da cifra de César', part(systems, (m) => m.Cifra)],
  tabelas: ['Consulte um banco de verdade', part(systems, (m) => () => <m.Tabelas />)],
  pagina: ['Edite a página ao vivo', part(systems, (m) => m.Pagina)],
  contraste: ['Teste as cores da sua tela', part(systems, (m) => m.Contraste)],
  classes: ['Crie objetos a partir da classe', part(systems, (m) => m.Classes)],
  quadro: ['Um quadro com limite de trabalho', part(systems, (m) => m.Quadro)],
  lgpd: ['Que tipo de dado é este?', part(systems, (m) => m.Lgpd)],
} satisfies Record<string, [string, ComponentType]>;
export type VizId = keyof typeof VIZ;

export function Viz({ id }: { id: VizId }) {
  const [title, View] = VIZ[id];
  return (
    <figure className="rounded-lg bg-panel p-5" data-testid={`viz-${id}`}>
      <figcaption className="text-[15px] font-medium mb-4">{title}</figcaption>
      <Suspense fallback={<p className="text-[13px] text-ink-2 min-h-[200px]">Carregando…</p>}>
        <View />
      </Suspense>
    </figure>
  );
}
