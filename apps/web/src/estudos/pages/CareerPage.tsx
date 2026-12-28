import { useState } from 'react';
import { SUBJECT } from '../bank/subjects.js';
import type { SubjectId } from '../bank/types.js';
import { progressOf } from '../progress.js';
import { useStudyStore } from '../store.js';
import { Bar, CARD, Title } from '../ui.js';

interface Area {
  id: string;
  name: string;
  does: string;
  day: string;
  tools: string;
  project: string;
  subjects: SubjectId[];
}
const AREAS: Area[] = [
  { id: 'front', name: 'Front-end', does: 'Constrói o que a pessoa vê e toca: telas, formulários e animações.', day: 'Transformar um desenho em tela, ligar botões à API, corrigir o que quebra no celular e testar acessibilidade.', tools: 'HTML, CSS, JavaScript, TypeScript e um framework, como React.', project: 'Um painel que mostra dados de uma API pública, funciona no celular e tem busca e filtro.', subjects: ['web', 'ihc', 'algoritmos', 'engsoft'] },
  { id: 'back', name: 'Back-end', does: 'Cuida das regras, dos dados e das APIs que as telas usam.', day: 'Criar rotas, escrever consultas, tratar erros, revisar código e investigar lentidão.', tools: 'Uma linguagem (Java, Python, C#, Node.js ou Go), SQL e Git.', project: 'Uma API de agenda com login, banco de dados, testes automáticos e documentação.', subjects: ['banco', 'poo', 'redes', 'estruturas', 'engsoft'] },
  { id: 'mobile', name: 'Aplicativos', does: 'Faz programas para celular, com câmera, localização e uso sem internet.', day: 'Montar telas, guardar dados no aparelho, publicar versões e ler relatórios de falha.', tools: 'Kotlin, Swift, Flutter ou React Native.', project: 'Um app de lista de compras que funciona sem internet e sincroniza depois.', subjects: ['poo', 'ihc', 'algoritmos', 'banco'] },
  { id: 'dados', name: 'Dados', does: 'Transforma registros soltos em respostas para o negócio.', day: 'Limpar dados, escrever SQL, montar painéis e explicar o resultado para quem não é da área.', tools: 'SQL, Python, planilhas e uma ferramenta de painéis.', project: 'Uma análise de dados abertos da sua cidade, com três perguntas e três gráficos.', subjects: ['banco', 'estatistica', 'algoritmos', 'algebra'] },
  { id: 'ia', name: 'Inteligência artificial', does: 'Treina, avalia e coloca modelos para funcionar em produtos.', day: 'Preparar dados, comparar modelos, medir erros e acompanhar o modelo depois de publicado.', tools: 'Python, bibliotecas de aprendizado de máquina e SQL.', project: 'Um classificador de imagens simples, com a medida de acerto em dados que ele nunca viu.', subjects: ['ia', 'estatistica', 'algebra', 'calculo'] },
  { id: 'nuvem', name: 'Nuvem e DevOps', does: 'Mantém os sistemas no ar e deixa a publicação automática e segura.', day: 'Configurar servidores, automatizar publicações, criar alertas e resolver incidentes.', tools: 'Linux, Docker, um provedor de nuvem e scripts.', project: 'Um site publicado sozinho a cada mudança no Git, com teste antes e alerta se cair.', subjects: ['so', 'redes', 'distribuidos', 'seguranca'] },
  { id: 'seguranca', name: 'Segurança', does: 'Encontra falhas antes dos atacantes e responde quando algo acontece.', day: 'Revisar permissões, analisar registros, testar sistemas com autorização e treinar pessoas.', tools: 'Redes, Linux, Python e ambientes de treino CTF.', project: 'Um relato passo a passo de um desafio CTF resolvido, com a defesa correspondente.', subjects: ['seguranca', 'redes', 'so', 'web'] },
  { id: 'embarcados', name: 'Embarcados e robótica', does: 'Programa máquinas: robôs, sensores, carros e automação.', day: 'Ler folhas de dados, programar microcontroladores, medir sinais e testar na bancada.', tools: 'C, C++, Python, Arduino ou ESP32 e noções de eletrônica.', project: 'Um seguidor de linha com PID, o circuito montado aqui no laboratório e um vídeo dele na pista.', subjects: ['embarcados', 'digitais', 'arquitetura', 'calculo'] },
  { id: 'jogos', name: 'Jogos e 3D', does: 'Cria jogos, simuladores e visualizações.', day: 'Programar mecânicas, ajustar desempenho e trabalhar junto com artistas.', tools: 'Unity, Godot, Unreal ou Three.js.', project: 'Um jogo pequeno e terminado, publicado para qualquer pessoa jogar no navegador.', subjects: ['grafica', 'algebra', 'estruturas', 'poo'] },
  { id: 'qualidade', name: 'Qualidade e testes', does: 'Garante que o sistema faz o que promete, versão após versão.', day: 'Escrever casos de teste, automatizar, reproduzir defeitos e descrever bem o problema.', tools: 'Uma linguagem de script e ferramentas de teste de tela e de API.', project: 'Testes automáticos de um site conhecido, com relatório do que você achou.', subjects: ['engsoft', 'algoritmos', 'web', 'banco'] },
];

const QUESTIONS: Array<[string, string]> = [
  ['Fale sobre um projeto seu.', 'Conte em ordem: qual era o problema, o que você fez, o que deu errado e o resultado. Dois minutos bastam. Diga "eu fiz" para a sua parte e "o time fez" para o resto.'],
  ['Conte sobre um erro que você cometeu.', 'Escolha um erro real e pequeno. Mostre como descobriu, como corrigiu e o que mudou no seu jeito de trabalhar. Dizer que nunca erra passa má impressão.'],
  ['Resolva este problema de código.', 'Repita o problema com as suas palavras, pergunte os limites e dê um exemplo. Comece pela solução simples, fale o custo dela e só depois melhore.'],
  ['Você não sabe a resposta. E agora?', 'Diga que não sabe e mostre como descobriria: o que pesquisaria, o que testaria primeiro. O raciocínio conta mais que a resposta decorada.'],
  ['Você tem alguma pergunta?', 'Sempre tenha. Boas perguntas: como é a primeira semana, quem revisa o código de quem começa e qual é o maior desafio do time hoje.'],
];
const PORTFOLIO = [
  'Três projetos terminados valem mais que quinze começados.',
  'Cada projeto tem um README: o que faz, uma imagem, como rodar e o que você aprendeu.',
  'O link funciona. Quem avalia abre pelo celular e desiste rápido.',
  'Um dos projetos resolve um problema real de alguém: da família, da escola ou de um comércio do bairro.',
  'Senhas e chaves nunca entram no repositório, nem em commits antigos.',
  'Projeto de grupo diz qual parte foi sua.',
];
const START = [
  'Estágio, monitoria, iniciação científica, empresa júnior e competição de robótica contam como experiência.',
  'Leia dez vagas da área que você quer e anote o que se repete. Essa é a sua lista de estudo.',
  'Mostre o que está aprendendo: um texto curto por semana já deixa rastro.',
  'Inglês para ler documentação abre muitas portas. Comece lendo mensagens de erro sem traduzir.',
  'Candidate-se mesmo sem cumprir todos os itens da vaga: a lista costuma descrever a pessoa ideal.',
  'Desconfie de vaga que cobra taxa ou curso para contratar.',
];
const List = ({ title, items }: { title: string; items: string[] }) => (
  <section>
    <h2 className="text-[20px] font-medium">{title}</h2>
    <ul className="mt-3 space-y-2.5 text-[16px] leading-relaxed list-disc pl-5 marker:text-ink-3">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  </section>
);

export function CareerPage() {
  const study = useStudyStore((s) => s.study);
  const [id, setId] = useState('front');
  const area = AREAS.find((a) => a.id === id)!;
  const ready = (a: Area) => a.subjects.reduce((s, x) => s + progressOf(study, x), 0) / a.subjects.length;
  return (
    <>
      <Title lead="O que cada área faz, o que estudar aqui para chegar nela e como se preparar para a primeira vaga.">Mercado</Title>
      <div className="grid md:grid-cols-[230px_minmax(0,1fr)] gap-6 items-start">
        <div role="tablist" aria-label="Áreas" className="flex md:flex-col gap-1 max-md:overflow-x-auto [scrollbar-width:none]">
          {AREAS.map((a) => (
            <button key={a.id} type="button" role="tab" aria-selected={a.id === id} onClick={() => setId(a.id)} className={`px-3 py-2.5 rounded-md text-left text-[15px] whitespace-nowrap ${a.id === id ? 'bg-accent/15 font-medium' : 'text-ink-2 hover:bg-panel hover:text-ink'}`}>
              {a.name}
            </button>
          ))}
        </div>
        <section role="tabpanel" className={`${CARD} md:p-7!`} data-testid="career-area">
          <h2 className="text-[22px] font-medium">{area.name}</h2>
          <p className="mt-1 text-[17px] leading-relaxed">{area.does}</p>
          <dl className="mt-6 grid lg:grid-cols-2 gap-x-8 gap-y-5 text-[15px] leading-relaxed">
            <div>
              <dt className="text-ink-2 text-[14px]">Um dia de trabalho</dt>
              <dd>{area.day}</dd>
            </div>
            <div>
              <dt className="text-ink-2 text-[14px]">Ferramentas comuns</dt>
              <dd>{area.tools}</dd>
            </div>
            <div className="lg:col-span-2">
              <dt className="text-ink-2 text-[14px]">Projeto para o portfólio</dt>
              <dd>{area.project}</dd>
            </div>
          </dl>
          <h3 className="mt-7 mb-3 text-[16px] font-medium">
            Matérias que mais ajudam <span className="text-[14px] font-normal text-ink-2 tabular-nums">({Math.round(ready(area) * 100)}% do caminho feito)</span>
          </h3>
          <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
            {area.subjects.map((s) => (
              <li key={s} className="text-[15px]">
                <a href={`#/materias/${s}`} className="hover:underline">
                  {SUBJECT[s].name}
                </a>
                <div className="mt-1.5">
                  <Bar label={SUBJECT[s].name} value={progressOf(study, s)} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="mt-12 grid lg:grid-cols-2 gap-x-12 gap-y-10">
        <List title="Portfólio que ajuda" items={PORTFOLIO} />
        <List title="Para a primeira vaga" items={START} />
      </div>
      <section className="mt-12 max-w-[820px]">
        <h2 className="text-[20px] font-medium">Treine a entrevista</h2>
        <p className="mt-1 text-[15px] text-ink-2">Responda em voz alta antes de abrir a dica.</p>
        <div className="mt-3 divide-y divide-line border-y border-line">
          {QUESTIONS.map(([q, tip]) => (
            <details key={q} className="py-3.5">
              <summary className="cursor-pointer text-[16px]">{q}</summary>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2 max-w-[70ch]">{tip}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
