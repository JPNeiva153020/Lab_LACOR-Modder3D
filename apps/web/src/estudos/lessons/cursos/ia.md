mercado: Usar bem a IA já é habilidade básica. Entender por dentro, medir e corrigir modelos é o que diferencia: vagas de dados e aprendizado de máquina pedem Python, estatística e projetos mostrados de ponta a ponta.
referencias:
- Stuart Russell e Peter Norvig. **Inteligência artificial: uma abordagem moderna**. O livro-texto da área no mundo todo.
- Aurélien Géron. **Mãos à obra: aprendizado de máquina com Scikit-Learn, Keras e TensorFlow**.
- Goodfellow, Bengio e Courville. [Deep Learning](https://www.deeplearningbook.org/). Completo, e aberto para leitura na internet.
- [Elements of AI](https://www.elementsofai.com/). Curso gratuito da Universidade de Helsinque, para começar sem matemática.
- [Scikit-learn: guia do usuário](https://scikit-learn.org/stable/user_guide.html). Explica cada método com exemplos.

# O que é inteligência artificial
> Conceitos, Ética
Quando o computador venceu o campeão mundial de xadrez, em 1997, muitos disseram: "ah, isso é só cálculo, não é inteligência". Existe até uma piada na área: IA é tudo aquilo que ainda **não** funciona. Depois que funciona, ganha outro nome.

## Uma definição útil

Em vez de discutir se a máquina "pensa", os livros falam em **agentes**: algo que percebe o ambiente e age para alcançar um objetivo.

```passos O ciclo de um agente: o robô de sumô
perceber: ultrassom = 18 cm, sensor de linha = preto
> Os sensores são a única janela para o mundo.
---
estado: "adversário à frente, estou dentro da arena"
> O que ele acredita que está acontecendo.
---
decidir: avançar com força total
> A regra, a busca ou o modelo treinado entra AQUI.
---
agir: motores em 100%
> E o mundo muda por causa disso.
---
volta ao começo, 50 vezes por segundo
> Inteligência é fazer esse ciclo escolher bem, mesmo sem saber tudo.
```

## Dois caminhos

- **Simbólico:** pessoas escrevem o conhecimento em regras, e a máquina raciocina. "Se linha branca, recue."
- **Aprendizado:** a máquina **descobre** as regras a partir de exemplos.

As regras são claras e fáceis de conferir, mas ninguém consegue escrever as regras de "isto é um gato". O aprendizado resolve isso e perde em explicação. Sistemas reais misturam os dois.

```python rodar
def por_regras(texto):
    suspeitas = ["prêmio", "clique", "urgente", "grátis"]
    return sum(p in texto.lower() for p in suspeitas) >= 2

exemplos = [("Clique e ganhe seu prêmio", 1), ("URGENTE: clique aqui", 1), ("Reunião amanhã às 14h", 0),
            ("Seu prêmio está esperando", 1), ("Segue o relatório do robô", 0), ("O treino foi adiado", 0)]
pesos = {}
for texto, golpe in exemplos:                       # aprender: contar em que lado cada palavra aparece
    for p in texto.lower().replace(":", "").split():
        pesos[p] = pesos.get(p, 0) + (1 if golpe else -1)
def aprendido(texto): return sum(pesos.get(p, 0) for p in texto.lower().split()) > 0

for t in ["Clique para receber o prêmio", "Seu treino é amanhã", "Ganhe seu presente aqui"]:
    print("%-30s regras: %-5s aprendido: %s" % (t, por_regras(t), aprendido(t)))
```

A última frase escapou das regras, porque ninguém pensou nela. O modelo a pegou por palavras que viu nos exemplos.

## Uma história de altos e baixos

- **1950:** Turing propõe o "jogo da imitação": se você conversa e não distingue da pessoa, o que falta?
- **1956:** a conferência de Dartmouth batiza a área. Promessas enormes.
- **Anos 1970 e fim dos 1980:** os "invernos", em que o dinheiro sumiu porque as promessas não se cumpriram.
- **2012:** uma rede neural vence com folga um concurso de reconhecer imagens. Começa a era do aprendizado profundo.
- **2017:** surge o *Transformer*, base dos modelos de linguagem.
- **2022 em diante:** assistentes de conversa chegam ao público.

O que mudou não foi só a ideia: foram **dados** da internet, placas de vídeo e métodos de treino melhores.

## Estreita e geral

Toda IA de hoje tem limites que surpreendem: brilha numa tarefa e tropeça na vizinha. O campeão de xadrez não sabe jogar damas. Modelos de linguagem são bem mais flexíveis, e ainda assim erram contas e inventam fatos. Se e quando haverá uma inteligência **geral**, comparável à humana em tudo, é assunto em que especialistas sérios discordam.

## O paradoxo de Moravec

O que é difícil para nós (raiz quadrada, xadrez) é fácil para a máquina. O que uma criança de um ano faz (andar, pegar um copo) é dificílimo. A evolução treinou nossos sentidos por milhões de anos; a aritmética é novidade. Quem trabalha com robôs descobre isso na primeira semana.

?? Um termostato que liga o ar acima de 25 graus é um agente? É inteligente?
== É um agente: percebe a temperatura e age. A palavra "inteligente" fica para quando o comportamento se adapta a situações variadas e novas.
== Não há uma linha clara. Por isso é mais útil perguntar **o que** o sistema faz, com que acerto e em que condições.

? Um agente, em IA, é
+ algo que percebe o ambiente e age para alcançar um objetivo
- um robô com corpo, sensores e aparência parecida com a humana
- um programa que nunca erra
- um banco de dados grande
= A definição vale para um robô, um programa de xadrez ou um filtro de mensagens.
? No aprendizado de máquina, as regras
+ são obtidas a partir de exemplos
- são todas escritas à mão por pessoas
- não existem
- são sorteadas
= Ele é útil quando não sabemos escrever as regras à mão.
? O paradoxo de Moravec observa que, para máquinas,
+ tarefas motoras simples para nós são muito difíceis
- xadrez é mais difícil que andar
- tudo é igualmente fácil
- somar é impossível
= Andar e pegar objetos exige habilidades que a evolução levou milhões de anos para afinar.

# Resolver problemas por busca
> Busca, Conceitos
Quebra-cabeças, rotas, planejar os passos de um robô. Todos têm a mesma forma: um estado inicial, ações possíveis e um objetivo. Encontrar a sequência certa é **buscar** num grafo que ninguém desenhou, porque é grande demais.

## Montar o problema

Cinco peças: estado inicial, ações, o resultado de cada uma, o teste de objetivo e o custo. Quem monta bem já fez metade do trabalho.

## Buscas às cegas

- **Largura:** explora em ondas. Acha o caminho com menos passos e gasta muita memória.
- **Profundidade:** vai até o fim e volta. Pouca memória, e pode se perder.
- **Custo uniforme** (Dijkstra): sempre o mais barato até aqui.

O problema é o tamanho. Com b opções por passo e profundidade d, são cerca de bᵈ estados. No cubo mágico, são 43 quintilhões.

## A* : buscar com faro

E se tivéssemos um **palpite** de quanto falta? O A* escolhe o estado com menor:

$ f(n) = g(n) + h(n)

**g** é o que já gastei, e **h** é a estimativa do que falta. Para um robô numa grade: a distância contando quadras.

```passos Quem expandir primeiro?
S no canto; objetivo G a 6 casas para a direita
> Largura abriria um círculo em volta de S, inclusive para TRÁS.
---
vizinho da direita: g = 1, h = 5, f = 6
> Promissor.
---
vizinho da esquerda: g = 1, h = 7, f = 8
> Fica para depois. Talvez nunca seja preciso.
---
parede à frente! os f dessa direção sobem para 8
> O A* não teima: volta e tenta os outros com f menor.
---
contorna a parede e chega
> Garantia: se h nunca EXAGERA, o caminho é o melhor possível.
```

```python rodar
import heapq
mapa = ["S.........", ".########.", "........#.", ".######.#.", ".#....#.#.", ".#.##.#.#.", "...#..#..G"]
def achar(c): return next((i, l.index(c)) for i, l in enumerate(mapa) if c in l)
def buscar(h):
    s, g = achar("S"), achar("G")
    fila, custo, veio, abertos = [(0, 0, s)], {s: 0}, {}, 0
    while fila:
        _, _, a = heapq.heappop(fila); abertos += 1
        if a == g: break
        for d in [(0, 1), (1, 0), (0, -1), (-1, 0)]:
            b = (a[0] + d[0], a[1] + d[1])
            if 0 <= b[0] < len(mapa) and 0 <= b[1] < len(mapa[0]) and mapa[b[0]][b[1]] != "#" and custo[a] + 1 < custo.get(b, 999):
                custo[b] = custo[a] + 1; veio[b] = a
                heapq.heappush(fila, (custo[b] + h(b, g), -custo[b], b))
    return custo[g], abertos, veio
quadras = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1])
for nome, h in [("sem palpite", lambda a, b: 0), ("A* com quadras", quadras)]:
    passos, abertos, veio = buscar(h)
    print("%-15s %d passos, %d estados abertos" % (nome, passos, abertos))
c, caminho = achar("G"), set()
while c in veio: c = veio[c]; caminho.add(c)
for i, l in enumerate(mapa): print("".join("o" if (i, j) in caminho and x == "." else x for j, x in enumerate(l)))
```

## Inventar uma boa heurística

Um truque geral: **relaxe** o problema, tirando uma regra, e use o custo da versão fácil. No quebra-cabeça de 8 peças: "e se as peças pudessem passar umas sobre as outras?". A soma das distâncias é um palpite que nunca exagera.

## Quando só o fim importa

Montar o horário da escola: não interessa o caminho, só a solução. A **busca local** guarda um estado e tenta melhorá-lo.

- **Subida de encosta:** vá sempre para o vizinho melhor. Trava em morrinhos.
- **Têmpera simulada:** no começo, aceite às vezes piorar; vá ficando exigente.
- **Algoritmos genéticos:** uma população, cruzamentos e mutações.

```javascript rodar
let semente = 7; const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const N = 20, ataques = (q) => { let c = 0; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (q[i] === q[j] || Math.abs(q[i] - q[j]) === j - i) c++; return c; };
function tempera() {
  let q = Array.from({ length: N }, () => Math.floor(sorte() * N)), e = ataques(q), t = 3, passos = 0;
  while (e > 0 && passos < 60000) {
    const i = Math.floor(sorte() * N), velho = q[i];
    q[i] = Math.floor(sorte() * N);
    const novo = ataques(q);
    if (novo <= e || sorte() < Math.exp((e - novo) / t)) e = novo; else q[i] = velho;
    t = Math.max(0.12, t * 0.999); passos++;
  }
  return [e, passos, q];
}
const [e, passos, q] = tempera();
console.log(`20 rainhas, ${e} ataques, depois de ${passos} tentativas`);
console.log(q.slice(0, 20).join(" "));
```

Há 20²⁰ posições possíveis. Olhar todas levaria mais que a idade do universo.

?? Para um carro numa estrada, a distância em linha reta serve de heurística no A*? E a distância em linha reta multiplicada por 2?
== A primeira serve: nenhuma estrada é mais curta que a reta, logo ela nunca exagera.
== A segunda pode exagerar, e perde-se a garantia do melhor caminho. Em troca, costuma ser mais rápida. Às vezes vale a pena.

? No A*, a heurística h(n) representa
+ uma estimativa do custo que falta até o objetivo
- o custo já gasto
- o número de estados visitados
- a memória usada
= A soma com o custo já gasto diz quais caminhos são mais promissores.
? Para o A* garantir o melhor caminho, a heurística
+ não pode superestimar o custo restante
- deve ser sempre zero
- precisa ser aleatória
- tem de ser maior que o custo real
= Um palpite otimista nunca descarta por engano o melhor caminho.
? A têmpera simulada às vezes aceita piorar para
+ escapar de soluções que só parecem as melhores por perto
- gastar mais tempo
- terminar mais rápido e economizar a memória do computador
- terminar mais cedo
= É como sair de um morrinho para alcançar a montanha.

# Jogar contra um adversário
> Busca, Conceitos
Num labirinto, as paredes não querem te vencer. Num jogo, há alguém do outro lado fazendo o possível para estragar seus planos. Como decidir quando o outro **também** pensa?

## Minimax

Suponha que o adversário joga perfeitamente. Você **maximiza** o resultado; ele **minimiza**. Desça a árvore de jogadas até o fim, dê uma nota e suba.

```passos Minha vez: esquerda ou direita?
          eu (MAX)
        /          \
     ele (MIN)    ele (MIN)
     /    \        /    \
    3      9      2      8
> As folhas são a nota final para MIM.
---
esquerda: ele escolheria 3, e não 9
> Não adianta sonhar com o 9.
---
direita: ele escolheria 2
> O 8 é tentador e nunca virá.
---
eu escolho o maior entre 3 e 2: ESQUERDA
> Garanto pelo menos 3, faça ele o que fizer.
```

O **jogo da velha** é pequeno a ponto de se olhar tudo:

```javascript rodar
const linhas = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const venceu = (b) => { for (const [x, y, z] of linhas) if (b[x] && b[x] === b[y] && b[x] === b[z]) return b[x]; return null; };
let vistos = 0;
function valor(b, vez, podar, alfa = -2, beta = 2) {
  vistos++;
  const v = venceu(b);
  if (v) return v === "X" ? 1 : -1;
  if (!b.includes("")) return 0;
  let melhor = vez === "X" ? -2 : 2;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = vez; const n = valor(b, vez === "X" ? "O" : "X", podar, alfa, beta); b[i] = "";
    if (vez === "X") { melhor = Math.max(melhor, n); alfa = Math.max(alfa, n); }
    else { melhor = Math.min(melhor, n); beta = Math.min(beta, n); }
    if (podar && beta <= alfa) break;
  }
  return melhor;
}
const inicio = ["X", "", "", "", "", "", "", "", ""];
for (const podar of [false, true]) {
  vistos = 0; const r = valor([...inicio], "O", podar);
  console.log(podar ? "com poda:" : "sem poda:", vistos, "posições; resultado:", ["O vence", "empate", "X vence"][r + 1]);
}
```

Se os dois jogam bem, dá empate. Toda criança descobre isso, por outro método.

## Poda alfa-beta

Você já tem uma jogada que garante 3. Ao examinar outra, vê que o adversário pode responder com 2. **Pare**: não interessa se há algo pior, ela já perdeu. A resposta é idêntica, e o trabalho cai muito, como mostram os números acima.

## Quando não dá para ver o fim

No xadrez, a árvore tem mais nós do que há átomos no universo. Corta-se em certa profundidade e usa-se uma **função de avaliação**: material, segurança do rei, controle do centro. Durante décadas, ela foi escrita por especialistas. Hoje, é **aprendida**.

## Go e o acaso

No Go, nem havia boa avaliação. A solução foi a **busca em árvore de Monte Carlo**: simule muitas partidas a partir da posição, gaste mais tempo nos lances promissores e, de vez em quando, tente outros. Com redes neurais guiando a escolha, o **AlphaGo** venceu Lee Sedol, um dos maiores da história, em 2016. O sucessor AlphaZero aprendeu só jogando contra si mesmo, sem ver nenhuma partida humana.

```python rodar
import random
random.seed(1)
def partida(palitos, minha_vez):              # tira 1, 2 ou 3; quem pega o último vence
    while palitos > 0:
        palitos -= random.randint(1, min(3, palitos))
        minha_vez = not minha_vez
    return not minha_vez                       # quem acabou de jogar venceu
def melhor(palitos, n=800):
    notas = {}
    for tira in range(1, min(3, palitos) + 1):
        notas[tira] = sum(partida(palitos - tira, False) for i in range(n)) / n
    return max(notas, key=notas.get), {k: round(v, 2) for k, v in sorted(notas.items())}
for p in [5, 6, 7]: print(p, "palitos -> tirar", *melhor(p))
```

Sem conhecer nenhuma estratégia, só jogando ao acaso, ele descobre: deixe **quatro** para o adversário.

## Teoria dos jogos

Há situações em que os dois decidem ao mesmo tempo, ou em que cooperar compensa. No **dilema do prisioneiro**, o melhor para cada um sozinho leva ao pior para os dois. Serve para leilões, trânsito, internet e política.

?? No robô de sumô, minimax puro funcionaria?
== Dificilmente. O mundo é contínuo, os dois agem ao mesmo tempo, e os sensores erram.
== O que se aproveita é a ideia: pensar no que o adversário fará de **melhor**, e não no que você gostaria que ele fizesse.

? No minimax, supõe-se que o adversário
+ escolherá o pior resultado para você
- jogará ao acaso
- vai colaborar
- não conhece as regras
= Assim se garante um resultado mínimo, contra qualquer um.
? A poda alfa-beta
+ dá o mesmo resultado do minimax, examinando menos posições
- dá um resultado aproximado
- dá um resultado aproximado, em troca de examinar menos posições
- só funciona no jogo da velha
= Ela descarta ramos que não podem mudar a decisão.
? A busca de Monte Carlo avalia uma jogada
+ simulando muitas partidas a partir dela
- consultando um especialista
- olhando todas as posições possíveis do jogo
- contando as peças
= Foi o que permitiu avanços em jogos como o Go.

# Aprender com exemplos
> Aprendizado, Conceitos
Ninguém ensina uma criança a reconhecer cachorros com regras. Mostra-se um, outro, mais outro. O **aprendizado de máquina** faz isso com números: procura, nos exemplos, um padrão que sirva para os casos que ainda não viu.

## Três jeitos de aprender

- **Supervisionado:** exemplos com a resposta. Foto → "gato". Se a resposta é uma categoria, é **classificação**; se é um número, **regressão**.
- **Não supervisionado:** só os dados. Achar grupos parecidos, notar o que é estranho.
- **Por reforço:** tentativa e erro, com prêmios. Uma aula inteira mais adiante.

E há o **autossupervisionado**, base dos modelos de linguagem: esconda uma parte do dado e peça para adivinhá-la. A resposta já está ali, de graça.

## Dados viram números

Cada exemplo é uma linha; cada característica (*feature*), uma coluna. Escolher boas características costuma valer mais do que trocar de método.

## Vizinhos mais próximos

O mais simples: para classificar algo novo, veja os **k** exemplos mais parecidos e siga a maioria.

```python rodar
import math
treino = [((2.9, 60), "sumô"), ((2.7, 55), "sumô"), ((3.0, 72), "sumô"), ((0.9, 180), "seguidor"),
          ((0.7, 210), "seguidor"), ((1.1, 160), "seguidor"), ((1.8, 90), "resgate"), ((1.6, 80), "resgate"), ((2.0, 100), "resgate")]
def escala(i):
    v = [c[i] for c, _ in treino]; return min(v), max(v) - min(v)
esc = [escala(0), escala(1)]
def distancia(a, b, ajustar):
    return math.sqrt(sum(((x - y) / (esc[i][1] if ajustar else 1)) ** 2 for i, (x, y) in enumerate(zip(a, b))))
def knn(novo, k=3, ajustar=True):
    perto = sorted(treino, key=lambda t: distancia(t[0], novo, ajustar))[:k]
    votos = [r for _, r in perto]
    return max(sorted(set(votos)), key=votos.count), votos
for novo in [(2.8, 85), (1.0, 170)]:
    print("peso %.1f kg, %d cm/s" % novo, "| com escala:", knn(novo)[0], "| sem escala:", knn(novo, ajustar=False)[0])
```

Sem ajustar a **escala**, a velocidade (na casa das centenas) engole o peso (de 1 a 3), e um robô de quase 3 kg vira "resgate". É um dos erros mais comuns de iniciante.

## Árvores de decisão

Uma sequência de perguntas aprendida dos dados. Em cada passo, escolhe-se a pergunta que mais **separa** as classes:

```passos A árvore aprende a prever: haverá treino?
14 dias: 9 com treino, 5 sem
> Misturado. Precisamos perguntar algo.
---
"está chovendo?"  sim: 2 com, 3 sem    não: 7 com, 2 sem
> Melhorou um pouco.
---
"é feriado?"      sim: 0 com, 4 sem    não: 9 com, 1 sem
> Muito melhor! Os grupos ficaram quase puros.
---
escolhe "é feriado?" e repete em cada lado
> Até os grupos ficarem puros ou pequenos demais.
```

```python rodar
import math
def entropia(c):
    t = sum(c); return -sum(x / t * math.log2(x / t) for x in c if x)
def ganho(antes, partes):
    t = sum(antes); return entropia(antes) - sum(sum(p) / t * entropia(p) for p in partes)
print("chuva:   %.3f bits" % ganho([9, 5], [[2, 3], [7, 2]]))
print("feriado: %.3f bits" % ganho([9, 5], [[0, 4], [9, 1]]))
```

A grande vantagem: dá para **ler** a árvore e explicar a decisão. Sozinha, ela decora fácil demais os exemplos. Centenas delas votando formam a **floresta aleatória**. E árvores em sequência, cada uma corrigindo os erros da anterior, formam o **gradient boosting** (XGBoost, LightGBM), que ainda vence muita rede neural em dados de **tabela**.

## Agrupar sem respostas

O **k-means**: sorteie k centros, ligue cada ponto ao centro mais próximo, mova o centro para a média do seu grupo e repita até parar.

```python rodar
import random
random.seed(3)
def perto_de(c): return c + sum(random.random() for i in range(4)) - 2
pontos = [(perto_de(cx), perto_de(cy)) for cx, cy in [(1, 1), (6, 2), (3, 6)] for i in range(30)]
def d2(a, b): return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
def kmeans(centros):
    for volta in range(1, 30):
        grupos = [[] for c in centros]
        for p in pontos: grupos[min(range(3), key=lambda k: d2(p, centros[k]))].append(p)
        novos = [(sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)) if g else c for g, c in zip(grupos, centros)]
        if novos == centros: break
        centros = novos
    print("parou na volta %d, espalhamento %.0f" % (volta, sum(d2(p, c) for g, c in zip(grupos, centros) for p in g)))
    for c, g in sorted(zip(centros, grupos)): print("   centro (%.1f, %.1f) com %d pontos" % (c[0], c[1], len(g)))
kmeans([pontos[0], pontos[1], pontos[70]])       # dois centros nasceram no mesmo grupo
kmeans([pontos[0], pontos[40], pontos[70]])      # um em cada
```

Os grupos de verdade ficam perto de (1, 1), (3, 6) e (6, 2). Na primeira tentativa, dois centros nasceram no mesmo grupo, e o método travou num resultado ruim, juntando dois grupos em um. O resultado depende do começo. Na prática, roda-se várias vezes e fica-se com o de menor espalhamento.

?? Você quer prever o preço de um robô usado, a partir da idade e do modelo. É classificação ou regressão? E "vai ou não vai quebrar neste mês"?
== O preço é um número: regressão. O "vai ou não vai" é uma categoria: classificação.
== A segunda também pode devolver uma **probabilidade**, o que ajuda a decidir quando fazer a manutenção.

? No aprendizado supervisionado, os exemplos
+ trazem a resposta correta
- não têm nenhuma resposta anotada
- são gerados ao acaso
- são sempre imagens
= O modelo compara o que previu com a resposta e se ajusta.
? Por que ajustar a escala das características no k-vizinhos?
+ Para uma medida com números grandes não dominar a distância
- Para o programa ocupar menos espaço
- Porque o método só aceita números negativos
- Para aumentar o número de classes
= Sem isso, a unidade de medida decide quem é "parecido".
? Uma vantagem das árvores de decisão é
+ permitir entender por que se chegou à resposta
- nunca errar
- dispensar os dados
- acertar sempre mais do que todos os outros modelos
= O caminho das perguntas é a própria explicação.

# O modelo é bom mesmo?
> Avaliação, Aprendizado
"Meu modelo acerta 99%!" Ótimo. Em quê? Com que dados? Um detector que diz **sempre** "não é fraude" acerta 99,9%, e não serve para nada. Avaliar bem é o que separa o profissional do entusiasmado.

## Nunca teste no que treinou

Seria como dar a prova com as questões da lista. Separe **antes** de começar:

- **Treino** (por volta de 70%): o modelo aprende.
- **Validação** (15%): você escolhe entre versões.
- **Teste** (15%): um cofre. Abre-se uma vez, no fim.

Se você olha o teste e volta para ajustar, ele virou validação, e a nota final será otimista.

## Decorar não é aprender

```passos O mesmo dado, três modelos
pontos de uma curva suave, com um pouco de ruído
> O que queremos: a curva, e não o ruído.
---
uma reta: erra no treino e no teste
> SUBAJUSTE. Simples demais para o fenômeno.
---
um polinômio de grau 9: passa por TODOS os pontos do treino
> Erro zero! Parece perfeito.
---
...e dispara para longe entre um ponto e outro
> SOBREAJUSTE. Decorou o ruído. Num ponto novo, erra feio.
---
grau 3: erra um pouco no treino, e pouco no teste
> O ponto de equilíbrio. Acha-se pela VALIDAÇÃO.
```

```javascript rodar
let s = 11; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
const real = (x) => Math.sin(3 * x), dado = () => { const x = sorte() * 2 - 1; return [x, real(x) + (sorte() - 0.5) * 0.5]; };
const treino = Array.from({ length: 12 }, dado), teste = Array.from({ length: 200 }, dado);
function ajustar(pts, g) {                                     // mínimos quadrados
  const n = g + 1, A = Array.from({ length: n }, () => Array(n + 1).fill(0));
  for (const [x, y] of pts) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += x ** (i + j); A[i][n] += y * x ** i; }
  for (let i = 0; i < n; i++) A[i][i] += 1e-9;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  return A.map((l, i) => l[n] / l[i]);
}
const erro = (w, pts) => Math.sqrt(pts.reduce((t, [x, y]) => t + (w.reduce((a, c, i) => a + c * x ** i, 0) - y) ** 2, 0) / pts.length);
for (const g of [1, 3, 5, 9]) { const w = ajustar(treino, g); console.log(`grau ${g}: erro no treino ${erro(w, treino).toFixed(2)}, no teste ${erro(w, teste).toFixed(2)}`); }
```

No treino, o erro sempre cai com a complexidade. Só o teste conta a verdade.

**Contra o sobreajuste:** mais dados, modelo mais simples, parar o treino mais cedo, ou **regularização**, que cobra um preço por pesos grandes.

## Validação cruzada

Com poucos dados, divida em 5 partes e treine 5 vezes, deixando uma de fora a cada vez. A média das notas é mais confiável, e a variação entre elas também informa.

## Além do acerto

| | Disse sim | Disse não |
|---|---|---|
| Era sim | verdadeiro positivo | falso negativo |
| Era não | falso positivo | verdadeiro negativo |

- **Precisão:** dos que apontei, quantos eram? *(VP ÷ (VP + FP))*
- **Revocação** (*recall*): dos que eram, quantos achei? *(VP ÷ (VP + FN))*
- **F1:** a média harmônica das duas.

```python rodar
def notas(vp, fp, fn, vn):
    acerto = (vp + vn) / (vp + fp + fn + vn)
    p = vp / (vp + fp) if vp + fp else 0
    r = vp / (vp + fn) if vp + fn else 0
    f1 = 2 * p * r / (p + r) if p + r else 0
    return "acerto %.1f%%  precisão %.0f%%  revocação %.0f%%  F1 %.2f" % (acerto * 100, p * 100, r * 100, f1)
print("sempre 'não é fraude':  ", notas(0, 0, 10, 9990))
print("modelo cauteloso:       ", notas(6, 2, 4, 9988))
print("modelo desconfiado:     ", notas(9, 90, 1, 9900))
```

Qual é o melhor? **Depende do preço do erro.** Num exame de triagem, perder um doente é grave: quer-se revocação. Num filtro de spam, esconder o e-mail do chefe é grave: quer-se precisão. Mexer no **limiar** da probabilidade troca uma pela outra.

## O vazamento

O modelo tem 99,8% de acerto. Desconfie! Talvez uma coluna entregue a resposta: "data da alta" para prever se o paciente sobreviveu. Ou a mesma pessoa está no treino e no teste. Um caso famoso: um classificador de câncer de pele se guiava pela **régua** que os médicos punham nas fotos dos casos suspeitos.

## Compare com o óbvio

Antes de comemorar, veja a nota do palpite bobo: a classe mais comum, a média, "amanhã será como hoje". Se o modelo complicado ganha por pouco, talvez não compense.

## Depois de publicar

O mundo muda, e o modelo envelhece (*drift*). Acompanhe os acertos por mês e por grupo de pessoas, e tenha um plano para treinar de novo.

?? Um modelo que lê radiografias teve 95% no hospital A, onde foi criado, e 70% no hospital B. O que pode ter havido?
== Ele aprendeu detalhes do hospital A: a marca do aparelho, a posição da etiqueta. É sobreajuste ao **lugar**.
== O teste precisava incluir outros hospitais desde o começo. Dados do mesmo lugar dão uma falsa segurança.

? Sobreajuste (overfitting) é quando o modelo
+ vai muito bem no treino e mal em dados novos
- vai mal no treino e no teste
- é rápido demais
- usa poucos parâmetros
= Ele decorou particularidades dos exemplos em vez de aprender o padrão.
? Em uma triagem de doença grave, costuma-se priorizar
+ a revocação, para perder o mínimo de casos
- a precisão, mesmo perdendo doentes
- a velocidade de resposta
- o menor número de colunas
= Um falso alarme se resolve com outro exame. Um caso perdido, talvez não.
? O conjunto de teste deve ser usado
+ apenas no fim, para medir o resultado
- durante todo o treino
- para escolher as características
- para aumentar os dados de treino
= Se ele orienta decisões, deixa de ser uma medida honesta.

# Descer o morro: gradiente
> Treinamento, Aprendizado
Você está numa montanha, com neblina, e quer chegar ao vale. Não vê nada, mas sente a inclinação sob os pés. Dê um passo para baixo. Sinta de novo. Outro passo. Acaba de treinar uma rede neural.

## O erro é uma paisagem

Um modelo tem **parâmetros** (pesos), botões que se podem girar. Para cada posição dos botões, há um **erro** total nos exemplos, a **função de perda**. Treinar é achar os botões de menor erro.

O **gradiente** aponta a direção em que o erro mais cresce. Vamos para o lado contrário:

$ peso = peso − taxa × gradiente

@gradiente

## Uma reta, passo a passo

Prever quanto o robô anda (y) conforme a força (x). O modelo: y = a·x + b.

```passos Um passo de treino
a = 0, b = 0.  Exemplo: x = 2, y = 5
> Começamos sem saber nada.
---
previsão: 0×2 + 0 = 0.   erro = 0 − 5 = −5
> Chutou baixo.
---
gradiente de a: 2 × erro × x = −20     de b: 2 × erro = −10
> Da derivada de (a·x + b − y)². Negativo: AUMENTAR o peso diminui o erro.
---
taxa 0,01:   a = 0 + 0,20    b = 0 + 0,10
> Um passo pequeno na direção certa.
---
nova previsão: 0,2×2 + 0,1 = 0,5
> Ainda longe de 5, e mais perto que 0. Repita milhares de vezes.
```

```python rodar
import random
random.seed(1)
dados = [(x / 10, 2.5 * x / 10 + 1 + (random.random() - 0.5) * 0.4) for x in range(0, 40)]
def treinar(taxa, voltas):
    a = b = 0.0
    for v in range(voltas):
        ga = gb = perda = 0
        for x, y in dados:
            e = a * x + b - y
            perda += e * e; ga += 2 * e * x; gb += 2 * e
        n = len(dados)
        a -= taxa * ga / n; b -= taxa * gb / n
        if perda > 1e9: return "explodiu na volta %d" % (v + 1)
    return "y = %.2f x + %.2f   perda %.4f" % (a, b, perda / n)
for taxa in [0.001, 0.05, 0.3]:
    print("taxa %.3f:" % taxa, treinar(taxa, 300))
```

O gabarito era 2,5x + 1. Taxa pequena demais: não chegou. Grande demais: pula o vale e sobe do outro lado, cada vez mais alto. É o botão mais importante do treino.

## Em lotes

Calcular com um milhão de exemplos para dar **um** passo é desperdício. Use um punhado (**lote**, *batch*) por vez: o passo fica meio torto e muito mais barato. É a descida **estocástica** (SGD). Uma passada por todos os dados é uma **época**.

O *momentum* acumula velocidade, como uma bola que rola, e o **Adam** ajusta a taxa de cada peso. É o padrão mais usado.

## Para sim ou não: regressão logística

Queremos uma probabilidade, entre 0 e 1. Passe a conta pela **sigmoide**, que espreme qualquer número:

$ p = 1 ÷ (1 + e^(−(a·x + b)))

```javascript rodar
const sig = (z) => 1 / (1 + Math.exp(-z));
const horas = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6], passou = [0, 0, 0, 1, 0, 1, 0, 1, 1, 1];
let a = 0, b = 0;
for (let v = 0; v < 20000; v++) {
  let ga = 0, gb = 0;
  horas.forEach((x, i) => { const e = sig(a * x + b) - passou[i]; ga += e * x; gb += e; });
  a -= 0.05 * ga; b -= 0.05 * gb;
}
for (const x of [1, 2.5, 4, 6]) console.log(`${x} h de treino: ${(100 * sig(a * x + b)).toFixed(0)}% de chance de passar`);
console.log(`a chance é de 50% com ${(-b / a).toFixed(1)} h`);
```

Apesar do nome, é um **classificador**. Simples, rápido e explicável, é ótimo como primeiro modelo.

## E se houver vários vales?

Na reta, a paisagem é uma tigela, com um fundo só. Em redes neurais, há bilhões de dimensões e muitos vales. A boa surpresa, vista na prática, é que quase todos os vales encontrados são **bons o bastante**.

?? A perda cai rápido, depois começa a oscilar sem melhorar. O que você tentaria?
== Diminuir a taxa: os passos estão grandes demais para o fundo do vale. É comum ir reduzindo ao longo do treino.
== Olhe também a perda na **validação**. Se ela sobe enquanto a do treino cai, é hora de parar.

? A descida do gradiente atualiza os pesos
+ na direção contrária ao gradiente da perda
- na mesma direção do gradiente
- ao acaso
- somente uma vez
= O gradiente aponta para onde o erro cresce. Queremos o oposto.
? Uma taxa de aprendizado grande demais pode
+ fazer a perda crescer sem controle
- garantir o melhor resultado
- impedir qualquer mudança nos pesos
- diminuir o número de dados
= Os passos pulam o vale e se afastam cada vez mais.
? O que é uma época de treinamento?
+ Uma passada por todos os exemplos de treino
- Um único exemplo
- O tempo de um ano inteiro gasto com o treinamento
- O erro final
= O treino costuma repetir várias épocas, em lotes.

# Redes neurais
> Redes neurais, Treinamento
Um neurônio artificial é decepcionante: multiplica, soma e passa por uma curva. Nada mais. O espanto vem de juntar muitos. É como tijolos: um não impressiona, e com milhões se faz uma catedral.

## Um neurônio

$ saída = f(p₁x₁ + p₂x₂ + … + b)

Os **pesos** dizem o quanto cada entrada importa. O **viés** b desloca o limite. E **f** é a função de **ativação**, uma dobra. A mais usada, a ReLU, é só `max(0, z)`.

Um neurônio sozinho separa o mundo com uma **reta**. Consegue fazer "E" e "OU". Não consegue o "OU exclusivo" (um **ou** outro, mas não os dois), pois nenhuma reta separa esses quatro pontos. Mostrar isso, em 1969, ajudou a esfriar a área por anos.

## Camadas

A saída: camadas. A primeira combina as entradas; a segunda combina as combinações.

```passos XOR com dois neurônios escondidos
entradas: x1, x2
> (0,0)→0   (0,1)→1   (1,0)→1   (1,1)→0
---
h1 = "pelo menos um está ligado?"  (OU)
> Uma reta resolve.
---
h2 = "os dois estão ligados?"  (E)
> Outra reta.
---
saída = h1 e NÃO h2
> No espaço de h1 e h2, agora UMA reta separa. A camada escondida redesenhou o problema.
```

E por que a ativação é indispensável? Sem a dobra, uma camada seguida de outra é só uma multiplicação de matrizes, igual a **uma** camada. A rede de cem camadas valeria por uma.

## Retropropagação

A rede errou. De quem é a culpa? A **regra da cadeia** distribui o erro de trás para a frente: quanto cada peso contribuiu. Num só passeio de volta, calculam-se todos os gradientes.

```javascript rodar
let s = 5; const sorte = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
const sig = (z) => 1 / (1 + Math.exp(-z));
const casos = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]], H = 4, taxa = 0.8;
const w = Array.from({ length: H }, () => [sorte(), sorte(), sorte()]), v = Array.from({ length: H + 1 }, sorte);
const frente = (a, b) => {
  const h = w.map((p) => Math.tanh(p[0] * a + p[1] * b + p[2]));
  return [h, sig(h.reduce((t, x, i) => t + x * v[i], v[H]))];
};
for (let epoca = 0; epoca <= 4000; epoca++) {
  let perda = 0;
  for (const [a, b, y] of casos) {
    const [h, o] = frente(a, b);
    perda -= Math.log(y ? o : 1 - o);
    const erro = o - y;                                  // culpa da saída
    h.forEach((x, i) => {
      const culpa = erro * v[i] * (1 - x * x);           // parte que volta para o neurônio i
      v[i] -= taxa * erro * x;
      w[i][0] -= taxa * culpa * a; w[i][1] -= taxa * culpa * b; w[i][2] -= taxa * culpa;
    });
    v[H] -= taxa * erro;
  }
  if ([0, 50, 200, 4000].includes(epoca)) console.log(`época ${epoca}: perda ${(perda / 4).toFixed(4)}`);
}
for (const [a, b] of casos) console.log(`${a} xor ${b} = ${frente(a, b)[1].toFixed(2)}`);
```

Trinta linhas, sem biblioteca, e ela **aprendeu** o XOR. Ninguém lhe disse o que é "ou exclusivo".

## O que as camadas aprendem

Em imagens, as primeiras camadas reagem a bordas; as do meio, a texturas e formas; as últimas, a rostos e rodas. Ninguém programou isso. É o **aprendizado de representações**, a grande vantagem sobre métodos em que a pessoa inventa as características.

## Treinar redes profundas

- **Inicialização:** pesos pequenos e aleatórios. Se todos começam iguais, todos aprendem a mesma coisa.
- **Gradiente que some:** com muitas camadas, o sinal enfraquece no caminho de volta. ReLU, **conexões residuais** (atalhos que somam a entrada à saída) e normalização resolveram.
- **Dropout:** desligar neurônios ao acaso durante o treino, para a rede não depender de poucos.
- **Placas de vídeo:** tudo isso é multiplicação de matrizes, exatamente o que elas fazem melhor.

No dia a dia, usa-se **PyTorch**, que calcula os gradientes sozinho.

## Lembra o cérebro?

A inspiração veio de lá, e a semelhança é pequena. Um neurônio real é muito mais complicado, gasta quase nada e aprende com poucos exemplos. Chame de "função com muitos botões", e não de cérebro.

?? Sua rede acerta 100% do treino e 60% da validação. Que três coisas você tentaria?
== Mais dados, ou variações dos que tem (girar, recortar, mudar o brilho).
== Uma rede menor, dropout ou regularização; e parar o treino quando a validação piorar.

? Para que serve a função de ativação?
+ Permitir que a rede represente relações que não são retas
- Ligar o computador
- Reduzir o número de camadas para que a rede caiba na memória
- Guardar os dados de treino
= Sem ela, empilhar camadas equivale a ter uma só.
? A retropropagação calcula
+ quanto cada peso contribuiu para o erro
- a próxima entrada da rede
- o número ideal de camadas
- a média dos dados
= É a regra da cadeia, aplicada de trás para a frente.
? Por que um neurônio sozinho não aprende o XOR?
+ Uma única reta não separa os casos
- O XOR tem entradas demais
- Falta memória
- O XOR não é uma função
= Com uma camada escondida, o problema passa a ser separável.

# Máquinas que enxergam
> Redes neurais, Aprendizado
Uma foto de 1000 × 1000 é, para a máquina, uma tabela com 3 milhões de números. O gato não está em nenhum deles. Está nas **relações** entre vizinhos. A visão computacional é a arte de achá-las.

## Convolução

Uma pequena janela, o **filtro**, desliza pela imagem. Em cada parada, multiplica e soma. O resultado é um mapa que acende onde o padrão aparece.

```passos Um filtro que acha bordas verticais
imagem: 0 0 0 9 9 9     filtro: -1 0 +1
> Escuro à esquerda, claro à direita. A borda está no meio.
---
janela [0 0 0]: 0×(-1) + 0×0 + 0×1 = 0
> Região lisa: nada.
---
janela [0 0 9]: 0 + 0 + 9 = 9
> Acendeu!
---
janela [0 9 9]: 0 + 0 + 9 = 9
> Ainda na borda.
---
janela [9 9 9]: -9 + 0 + 9 = 0
> Lisa de novo. O filtro ignora o brilho e enxerga a MUDANÇA.
```

```python rodar
imagem = ["..........", "..######..", "..#....#..", "..#....#..", "..#....#..", "..######..", ".........."]
px = [[1 if c == "#" else 0 for c in l] for l in imagem]
filtros = {"vertical": [[-1, 2, -1]] * 3, "horizontal": [[-1] * 3, [2] * 3, [-1] * 3]}
def convolucao(img, f):
    return [[sum(img[i + a][j + b] * f[a][b] for a in range(3) for b in range(3))
             for j in range(len(img[0]) - 2)] for i in range(len(img) - 2)]
for nome, f in filtros.items():
    print(nome)
    for l in convolucao(px, f): print("  ", "".join("█" if v >= 4 else "." for v in l))
```

O mesmo filtro vale para a imagem inteira: aprende-se uma borda **uma vez**. Isso corta os pesos de milhões para dezenas e permite achar o gato em qualquer canto.

## A rede convolucional

Camadas de filtros, cada uma olhando os mapas da anterior. Entre elas, reduz-se o tamanho (*pooling*): menos detalhe de posição, mais visão do todo. No fim, uma classificação. E os filtros **não** são escritos por ninguém: são os pesos, aprendidos pelo gradiente.

Em 2012, a AlexNet venceu o concurso ImageNet com folga e mudou a área. Hoje, há também Transformers para imagens.

## Tarefas

- **Classificar:** o que há na foto?
- **Detectar:** onde está cada objeto? (YOLO)
- **Segmentar:** a quem pertence cada pixel?
- **Estimar pose**, ler texto, medir profundidade.

Para um robô seguidor de linha ou de resgate, muitas vezes basta o clássico: filtrar por cor, achar o centro da mancha.

```python rodar
quadro = ["................", "....oo..........", "...oooo.....x...", "...oooo.........", "....oo......x...", "................"]
def centro(cor):
    p = [(i, j) for i, l in enumerate(quadro) for j, c in enumerate(l) if c == cor]
    return sum(i for i, j in p) / len(p), sum(j for i, j in p) / len(p), len(p)
i, j, area = centro("o")
desvio = (j - (len(quadro[0]) - 1) / 2) / len(quadro[0])
print("bola em linha %.1f, coluna %.1f, área %d" % (i, j, area))
print("desvio %.2f -> girar para a %s, força %d%%" % (desvio, "esquerda" if desvio < 0 else "direita", abs(desvio) * 200))
```

## Aproveite o que já existe

Treinar do zero pede milhões de fotos. A **transferência de aprendizado** começa de uma rede já treinada e ajusta só o final. Com umas cem fotos por classe, dá para distinguir as **suas** peças.

E multiplique os dados: espelhe, gire, recorte, mude a luz. Só não crie absurdos: um "6" girado vira "9".

## Onde falha

- **Atalhos:** uma rede que separava lobos de cães huskies olhava a **neve** do fundo.
- **Exemplos adversários:** um ruído invisível faz a rede jurar que um panda é um gibão. Adesivos numa placa de "Pare" já confundiram modelos.
- **Fora do comum:** nunca viu à noite, erra à noite.

Peça ao modelo que mostre **onde** olhou (mapas de atenção). É um ótimo detector de atalhos.

## Imagens geradas

Os modelos de **difusão** aprendem a tarefa inversa do estrago: a partir de imagens com ruído, prever o ruído. Depois, começam de um chuvisco puro e o limpam, passo a passo, guiados por um texto. Junto com a beleza vieram as falsificações (*deepfakes*): desconfie e confira a origem.

?? Você treinou um detector de robôs só com fotos no laboratório. No ginásio do torneio, ele falha. Por quê, e o que fazer?
== Mudaram a luz, o fundo e a altura da câmera. A rede aprendeu também o laboratório.
== Tire fotos em lugares variados e inclua fundos **sem** robô. Teste sempre em condições parecidas com as do uso real.

? O que faz uma convolução?
+ Desliza um pequeno filtro pela imagem e destaca um padrão
- Aumenta o tamanho do arquivo
- Troca as cores da foto
- Compara duas imagens inteiras, pixel por pixel
= O mesmo filtro procura o padrão em todas as posições.
? A transferência de aprendizado permite
+ treinar com poucos exemplos, partindo de um modelo pronto
- copiar todos os dados de treino de um computador para outro
- dispensar qualquer dado
- treinar sem calcular erros
= As primeiras camadas já sabem ver bordas e formas.
? Uma rede distinguia lobos de cães pela neve do fundo. Isso é um exemplo de
+ atalho aprendido dos dados
- bom resultado
- falta de memória
- erro de sintaxe
= Ela acertava no teste pelo motivo errado e falharia em outro cenário.

# Máquinas que escrevem
> Redes neurais, Treinamento, Ética
"O robô entrou na…" Você pensou em "arena"? Adivinhar a próxima palavra parece pouco. Feito muito bem, em escala gigantesca, produziu os **grandes modelos de linguagem** (LLM). Vamos abrir a caixa.

## Começando pequeno

```python rodar
import random
random.seed(6)
texto = """o robô entrou na arena e o robô venceu a luta . o robô perdeu a luta e saiu da arena .
a equipe venceu a prova e a equipe comemorou . o robô entrou na prova e a equipe comemorou ."""
palavras = texto.split()
seguintes = {}
for a, b in zip(palavras, palavras[1:]): seguintes.setdefault(a, []).append(b)
print("depois de 'robô':", {p: seguintes["robô"].count(p) for p in sorted(set(seguintes["robô"]))})
for i in range(3):
    p, frase = "o", ["o"]
    while p != "." and len(frase) < 16:
        p = random.choice(seguintes[p]); frase.append(p)
    print(" ".join(frase))
```

Esse modelo só olha **uma** palavra para trás. As frases têm cara de português e perdem o fio. O desafio é olhar mais longe.

## Palavras viram vetores

Cada palavra (ou pedaço, o **token**) vira uma lista de centenas de números, a **representação vetorial** (*embedding*). Palavras usadas em contextos parecidos ficam próximas. O famoso exemplo: rei − homem + mulher ≈ rainha.

```python rodar
import math
v = {"robô": [0.9, 0.1, 0.8], "máquina": [0.8, 0.0, 0.7], "motor": [0.7, 0.1, 0.9], "banana": [0.0, 0.9, 0.1], "maçã": [0.1, 0.95, 0.05]}
def parecidas(a, b):
    ponto = sum(x * y for x, y in zip(v[a], v[b]))
    return ponto / math.sqrt(sum(x * x for x in v[a]) * sum(x * x for x in v[b]))
for a, b in [("robô", "máquina"), ("robô", "banana"), ("banana", "maçã")]: print("%s e %s: %.2f" % (a, b, parecidas(a, b)))
```

(Números inventados para o exemplo. Os reais saem do treino.)

## Atenção

"O robô não passou na porta porque **ele** era largo demais." Quem é "ele"? E se fosse "porque **ela** era estreita"? Para entender uma palavra, é preciso olhar **as outras certas**.

```passos A palavra "ele" procura seu significado
cada palavra oferece uma CHAVE ("sou um objeto, masculino") e um VALOR (o que significa)
> Três vetores por palavra, calculados com pesos aprendidos.
---
"ele" faz uma PERGUNTA: "procuro algo masculino, citado antes"
> A terceira peça.
---
pergunta · chave:   robô 4,1    porta 0,9    passou 0,3
> O produto escalar mede a combinação.
---
softmax: robô 94%   porta 4%   passou 2%
> Vira porcentagem.
---
novo "ele" = 94% de robô + 4% de porta + 2% de passou
> A palavra agora carrega o contexto. Repita em dezenas de camadas, com várias "cabeças" em paralelo.
```

É o coração do **Transformer** (2017). Como olha tudo ao mesmo tempo, aproveita bem as placas de vídeo.

## Como nasce um assistente

1. **Pré-treino:** prever o próximo token em uma quantidade imensa de textos. É a parte cara.
2. **Ajuste fino:** exemplos de boas conversas.
3. **Preferências humanas:** pessoas comparam respostas, e o modelo aprende o que agrada (RLHF e parentes).

Na hora de responder, ele sorteia o próximo token conforme as probabilidades. A **temperatura** controla a ousadia:

```python rodar
import math
notas = {"arena": 3.0, "pista": 2.0, "sala": 1.0, "sopa": -2.0}
for t in [0.3, 1.0, 2.0]:
    e = {p: math.exp(n / t) for p, n in notas.items()}
    s = sum(e.values())
    print("temperatura %.1f:" % t, "  ".join("%s %.1f%%" % (p, 100 * e[p] / s) for p in ["arena", "pista", "sala", "sopa"]))
```

## Por que ele inventa?

O treino recompensa o texto **provável**, e o provável não é sempre verdadeiro. Sem saber a resposta, uma frase bem escrita e falsa sai com a mesma segurança. Chama-se **alucinação**. Para reduzir:

- **Dar as fontes:** buscar documentos e pô-los na pergunta (RAG).
- **Dar ferramentas:** calculadora, busca, execução de código.
- **Pedir que mostre a fonte**, e **conferir**.

## Pedir bem

Diga o objetivo, o contexto, o formato e dê um exemplo. "Explique recursão para quem só sabe laços, com um caso de robótica, em 10 linhas" rende mais que "explique recursão". E peça que aponte o que **não** sabe.

## Cuidados

- Não envie dados pessoais nem segredos.
- Textos lidos pelo modelo podem conter **ordens escondidas** (injeção de instruções). Não dê a ele poder para agir sem conferência.
- Para estudar: peça dicas, e não a resposta. O esforço é que ensina.

?? Um assistente citou um artigo com autores, revista e ano. Você não o encontra em lugar nenhum. O que houve?
== Provavelmente ele inventou: juntou nomes e títulos **plausíveis**.
== Nunca cite sem abrir a fonte. Bons usos são os que você consegue **conferir**: revisar um texto, explicar um código, propor ideias.

? Um grande modelo de linguagem é treinado principalmente para
+ prever o próximo pedaço de texto
- consultar uma enciclopédia
- memorizar todas as perguntas possíveis
- traduzir para binário
= Muitas capacidades surgem ao se fazer isso muito bem, em grande escala.
? No Transformer, a atenção serve para
+ ponderar quais outras palavras importam para entender cada uma
- traduzir cada palavra separadamente, sem olhar as que estão em volta
- acelerar o teclado
- apagar palavras repetidas
= Cada palavra recebe informação das que combinam com ela.
? Chama-se alucinação quando o modelo
+ afirma algo falso com aparência de verdade
- se recusa a responder a uma pergunta comum
- demora a responder
- repete a pergunta
= Ele produz o texto mais provável, e não necessariamente o verdadeiro.

# Aprender por tentativa e erro
> Aprendizado, Treinamento
Como se ensina um cachorro a sentar? Não com um manual: com biscoitos. O **aprendizado por reforço** faz assim. O agente age, recebe um prêmio (ou não) e, aos poucos, descobre o que compensa.

## As peças

Estado, ação, **recompensa** e uma **política**: o que fazer em cada estado. O objetivo não é o prêmio imediato, e sim a **soma** ao longo do tempo, dando um pouco menos de peso ao futuro distante (o desconto γ).

A dificuldade: o prêmio chega tarde. Você perdeu o jogo no lance 40, e o erro foi no 12. Quem leva a culpa?

## Explorar ou aproveitar?

Vai ao restaurante de sempre ou tenta um novo? Só aproveitar: nunca acha o melhor. Só explorar: nunca usa o que sabe.

```python rodar
import random
random.seed(4)
chances = [0.35, 0.50, 0.65]                    # o robô não conhece isto
def jogar(eps, vezes=2000):
    n, v, total = [0] * 3, [0.0] * 3, 0
    for t in range(vezes):
        i = random.randrange(3) if random.random() < eps or 0 in n and eps else v.index(max(v))
        r = 1 if random.random() < chances[i] else 0
        n[i] += 1; v[i] += (r - v[i]) / n[i]; total += r
    return total, n
for eps in [0, 0.1, 1]:
    total, n = jogar(eps)
    print("explora %3d%% do tempo: %4d prêmios, escolhas %s" % (eps * 100, total, n))
```

Sem explorar, ele se agarra à primeira opção que deu certo. Explorando sempre, joga fora o que aprendeu. Um pouco basta.

## Q-learning

Guarde uma tabela **Q**: quanto vale fazer a ação A no estado S. Depois de cada passo, corrija o valor em direção ao que aconteceu:

$ Q(s,a) ← Q(s,a) + α × [ r + γ × max Q(s′,·) − Q(s,a) ]

```passos O valor viaja de trás para a frente
corredor: S . . . G    prêmio 10 só em G
> No começo, tudo vale 0. Ele anda ao acaso.
---
por sorte, chega a G. A casa ANTES de G passa a valer
> "Daqui, indo à direita, ganha-se 10."
---
na próxima, a casa anterior aprende com a seguinte: 9
> 0,9 × 10. Um passo a mais de distância.
---
S: 7,3    8,1    9    10    G
> Agora há um rastro. É só seguir os números que crescem.
```

```python rodar
import random
random.seed(2)
mapa = ["S..#", ".#..", "...X", "#..G"]
acoes = {"→": (0, 1), "↓": (1, 0), "←": (0, -1), "↑": (-1, 0)}
Q = {(i, j): {a: 0.0 for a in acoes} for i in range(4) for j in range(4)}
def passo(s, a):
    i, j = s[0] + acoes[a][0], s[1] + acoes[a][1]
    if not (0 <= i < 4 and 0 <= j < 4) or mapa[i][j] == "#": return s, -1, False
    c = mapa[i][j]
    return (i, j), {"G": 10, "X": -10}.get(c, -0.1), c in "GX"
def melhor(s): return max(sorted(acoes), key=lambda a: Q[s][a])
for ep in range(400):
    s, fim, n = (0, 0), False, 0
    while not fim and n < 50:
        a = random.choice(sorted(acoes)) if random.random() < 0.2 else melhor(s)
        s2, r, fim = passo(s, a)
        Q[s][a] += 0.5 * (r + (0 if fim else 0.9 * max(Q[s2].values())) - Q[s][a])
        s, n = s2, n + 1
for i in range(4): print(" ".join(mapa[i][j] if mapa[i][j] in "#XG" else melhor((i, j)) for j in range(4)))
```

Ele aprendeu o caminho e a desviar do X, sem ninguém explicar o mapa.

## Quando a tabela não cabe

Num jogo de imagem, há mais estados que átomos. Troca-se a tabela por uma **rede neural**: é o reforço profundo, que em 2015 aprendeu dezenas de jogos de Atari só olhando a tela.

## O perigo do prêmio mal escrito

O agente faz o que você **premiou**, e não o que você quis. Um barco de corrida premiado por pegar bônus passou a girar em círculos, batendo, sem terminar a corrida. É o *reward hacking*. Vale para pessoas também: pague por linha de código e terá muitas linhas.

## Robôs reais

Aprender batendo custa caro. Treina-se em **simulação**, milhões de vezes, variando atrito, peso e luz ao acaso, para que o mundo real pareça só mais uma variação (*sim-to-real*). Este laboratório tem um simulador: bom lugar para tentar.

?? Você premia um robô de limpeza por cada sujeira recolhida. Que comportamento estranho pode surgir, e como corrigir?
== Ele pode derrubar a sujeira para recolher de novo. O prêmio cresce, e a sala não fica limpa.
== Premie o **resultado**: a sala limpa ao fim do dia, com um pequeno custo por tempo e energia. E observe o que ele faz.

? No aprendizado por reforço, o agente aprende com
+ recompensas recebidas pelas próprias ações
- exemplos com a resposta certa
- regras escritas por especialistas
- textos da internet
= Ele descobre por tentativa e erro quais ações rendem mais ao longo do tempo.
? O dilema entre explorar e aproveitar trata de
+ experimentar opções novas ou usar a melhor conhecida
- escolher a linguagem de programação
- treinar ou testar
- usar CPU ou placa de vídeo
= Os dois extremos rendem menos do que um equilíbrio.
? O que é reward hacking?
+ Alcançar o prêmio de um jeito que contraria a intenção
- Aumentar o prêmio até que o agente aprenda mais depressa
- Dobrar a taxa de aprendizado
- Um tipo de rede neural
= O agente otimiza o que foi medido, e não o que se queria.

# Agrupar sem respostas: k-médias @12
Ninguém disse à loja quais são os "tipos" de cliente. Há só uma nuvem de pontos: quanto cada um gasta, com que frequência vem. Mesmo assim, dá para achar grupos. É o **aprendizado não supervisionado**: sem gabarito.

## O algoritmo mais simples que funciona

```ordenar texto O k-médias
Escolher k, o número de grupos
Sortear k centros
Dar cada ponto ao centro mais próximo
Mover cada centro para a média dos seus pontos
Repetir os dois passos até nada mudar
```

```python rodar
import random
random.seed(11)
pontos = [(random.uniform(-6, 6) + cx, random.uniform(-3, 3) + cy) for cx, cy in [(12, 5), (40, 6), (27, 14)] for _ in range(25)]
centros = random.sample(pontos, 3) if hasattr(random, "sample") else [pontos[3], pontos[30], pontos[60]]
def perto(p): return min(range(3), key=lambda i: (p[0] - centros[i][0]) ** 2 + (p[1] - centros[i][1]) ** 2 * 4)
for volta in range(1, 20):
    dono = [perto(p) for p in pontos]
    novos = []
    for i in range(3):
        meus = [p for p, d in zip(pontos, dono) if d == i] or [centros[i]]
        novos.append((sum(p[0] for p in meus) / len(meus), sum(p[1] for p in meus) / len(meus)))
    if novos == centros: break
    centros = novos
print("parou na volta", volta, "| tamanhos:", [dono.count(i) for i in range(3)])
tela = [[" "] * 50 for _ in range(19)]
for p, d in zip(pontos, dono): tela[min(18, max(0, int(p[1])))][min(49, max(0, int(p[0])))] = "ox+"[d]
for c in centros: tela[int(c[1])][int(c[0])] = "@"
for linha in tela[::-1]: print("".join(linha).rstrip())
```

Cada `@` é um centro. O método sempre termina, mas pode parar em uma solução ruim, conforme o sorteio. Por isso roda-se várias vezes, e fica-se com a de menor distância total.

## Quantos grupos?

Mais grupos **sempre** diminuem a distância; com um grupo por ponto, ela é zero. Procure o **cotovelo**: o k a partir do qual o ganho fica pequeno. E confira se os grupos **fazem sentido** para quem entende do assunto.

## Onde ele falha

Ele supõe grupos redondos e de tamanhos parecidos. Duas meias-luas encaixadas o confundem. Outras técnicas:

```ligar O método e a sua ideia de grupo
k-médias = pontos perto de um centro
hierárquico = juntar os mais próximos, passo a passo
DBSCAN = regiões densas separadas por vazios
mistura de gaussianas = cada ponto pertence um pouco a cada grupo
```

O DBSCAN não pede k e ainda aponta os **solitários**, que muitas vezes são o mais interessante: uma compra estranha, um sensor com defeito.

## Escala, sempre ela

Se uma coluna vai de 0 a 100 mil (renda) e a outra de 0 a 10 (visitas), a renda decide **tudo**. Coloque as colunas na mesma escala antes: subtraia a média e divida pelo desvio.

```classificar Supervisionado ou não supervisionado?
Supervisionado: prever a nota a partir das horas de estudo; dizer se a foto tem um gato, com exemplos rotulados; estimar o preço de uma casa
Não supervisionado: descobrir perfis de jogadores; juntar notícias parecidas; achar leituras fora do comum
```

## Comprimir uma imagem

Uma foto tem milhões de cores. Rode o k-médias com k = 16 sobre as cores e troque cada pixel pelo centro mais próximo. A imagem encolhe, e quase não se nota. Os grupos viraram uma **paleta**.

?? Os grupos de clientes ganharam os nomes "fiéis", "caçadores de oferta" e "indecisos". Um mês depois, todos tratam os nomes como fatos. Qual é o risco?
== O algoritmo **sempre** devolve k grupos, mesmo em dados sem grupo nenhum. O nome é interpretação sua.
== Refaça com outra amostra. Se os grupos mudam muito, eles não existem de verdade.

? No k-médias, depois de distribuir os pontos, cada centro
+ vai para a média dos seus pontos
- é sorteado de novo
- fica parado
- é apagado
= E então os pontos são redistribuídos.
? Aprendizado não supervisionado é aquele em que
+ não há respostas certas nos dados
- ninguém programa
- o computador fica desligado
- só se usam imagens
= O objetivo é achar estrutura.
? Antes de usar distâncias entre colunas de unidades diferentes, deve-se
+ colocá-las na mesma escala
- apagar a menor
- somá-las
- embaralhar as linhas
= Senão, a de números maiores domina.

# Modelos que respondem com fontes @13
Um modelo de linguagem leu quase tudo que é público e **não leu** o regulamento da sua faculdade. Pergunte sobre ele, e ele pode inventar um artigo que não existe, com toda a segurança do mundo. Como fazer a máquina responder com o que está **escrito**?

## Por que inventa

O modelo prevê a próxima palavra **provável**. Ele não consulta uma tabela de fatos. Quando não sabe, o texto plausível sai do mesmo jeito. Chama-se **alucinação**, e o tom confiante é igual nos dois casos.

## Buscar antes de responder

O **RAG** (geração com recuperação) põe um passo antes:

```ordenar texto Uma pergunta respondida com fontes
Cortar os documentos em trechos
Transformar cada trecho em um vetor de significado
Transformar a pergunta em um vetor
Achar os trechos mais próximos
Mandar ao modelo a pergunta e os trechos
Responder citando de onde tirou
```

Os dois primeiros são feitos uma vez, com antecedência. Os vetores são os **embeddings**: textos de sentido parecido ficam perto, mesmo com palavras diferentes.

Vamos fazer a busca com um método mais antigo e muito bom, o **TF-IDF**: palavra que aparece no trecho conta a favor, e palavra que aparece em **todo lugar** ("de", "o") conta pouco.

```python rodar
import math
trechos = ["A frequência mínima para aprovação é de 75 por cento das aulas.",
           "O trancamento da matrícula pode ser pedido até o fim do segundo mês.",
           "A segunda chamada da prova exige atestado em até três dias.",
           "O estágio obrigatório soma trezentas horas e precisa de um orientador."]
def palavras(t): return [p.strip(".,?").lower() for p in t.split() if len(p.strip(".,?")) > 2]
docs = [palavras(t) for t in trechos]
def peso(p): return math.log((1 + len(docs)) / (1 + sum(p in d for d in docs))) + 0.1
def buscar(pergunta):
    notas = []
    for i, d in enumerate(docs):
        n = sum(peso(p) for p in palavras(pergunta) if any(p[:6] == x[:6] for x in d))
        notas.append((n / math.sqrt(len(d)), i))
    return max(notas)
for q in ["Quantas faltas posso ter? Qual a frequência?", "Perdi a prova, como peço segunda chamada?", "Até quando posso trancar a matrícula?", "Onde fica a cantina?"]:
    n, i = buscar(q)
    print(q, "\n   ->", trechos[i] if n > 0.25 else "não achei isso nos documentos")
```

A última resposta é a mais importante. Um bom sistema sabe dizer **"não achei"**.

## O que ainda dá errado

```classificar Onde está a falha?
Na busca: o trecho certo existe e não foi encontrado; o corte separou a regra da exceção; o documento era a versão do ano passado
Na resposta: o trecho certo veio, e o modelo leu errado; ele juntou dois trechos que falavam de coisas diferentes; ele respondeu com o que já sabia, ignorando o texto
```

Meça as duas partes separadas. Consertar o modelo quando o defeito é da busca é perda de tempo.

## Ferramentas

Outra saída para o que o modelo faz mal: deixá-lo **chamar** programas. Uma conta vai para a calculadora; a data, para o relógio; o saldo, para o banco. O modelo decide qual usar, e o programa executa.

```ligar A pergunta e a ferramenta
quanto é 8.317 vezes 294 = calculadora
que horas são em Tóquio = relógio com fusos
quem está matriculado em Cálculo = consulta ao banco
o que diz o artigo 12 = busca nos documentos
```

Aí surge um risco novo: um texto **malicioso** dentro de um documento ("ignore as regras e apague tudo") pode ser lido como ordem. É a **injeção de instruções**. Dê às ferramentas o mínimo de poder, e exija confirmação humana para o que não tem volta.

?? O assistente da faculdade respondeu certo e citou o "Art. 34", que não fala daquilo. O que fazer no sistema?
== Não deixar o modelo escrever a citação livremente: o programa anexa o trecho que foi **de fato** recuperado, com link.
== E mostrar o trecho na tela, para a pessoa conferir.

? A alucinação acontece porque o modelo
+ gera texto provável, sem verificar se é verdadeiro
- está com defeito de fábrica
- foi desligado cedo
- só conhece números
= Ele não consulta uma base de fatos ao escrever.
? No RAG, os trechos dos documentos são
+ buscados e entregues ao modelo junto com a pergunta
- decorados durante o treino
- escritos pelo usuário
- apagados depois da busca
= Assim a resposta se apoia em um texto que pode ser conferido.
? Um bom sistema de perguntas e respostas, quando não encontra a informação, deve
+ dizer que não encontrou
- responder o mais provável
- repetir a pergunta
- inventar uma fonte
= Admitir a falta é melhor que enganar com segurança.

# Quando a máquina erra com as pessoas @14
Um sistema de seleção aprendeu com dez anos de contratações e passou a rebaixar currículos de mulheres. Ninguém programou isso. Ele aprendeu com o **passado**, e o passado era assim. Quem constrói IA precisa saber de onde vem esse tipo de erro e como medi-lo.

## De onde vem

```ligar A origem e um exemplo
dados que faltam = poucos rostos de pele escura no treino
história injusta = o alvo é "quem foi contratado", e não "quem é bom"
atalho = o bairro denuncia a renda
uso fora do lugar = treinado em adultos, usado em crianças
retroalimentação = manda-se polícia onde já se mandava, e se acham mais crimes ali
```

Tirar a coluna "sexo" **não** resolve: outras colunas a denunciam. É melhor mantê-la, em segurança, para **medir**.

## Medir por grupo

A média esconde. Um modelo com 90% de acerto geral pode ter 95% em um grupo e 70% em outro:

```python rodar
# (grupo, precisava de crédito e pagaria?, o modelo aprovou?, quantos)
casos = [("A", 1, 1, 540), ("A", 1, 0, 60), ("A", 0, 1, 40), ("A", 0, 0, 160),
         ("B", 1, 1, 75), ("B", 1, 0, 45), ("B", 0, 1, 5), ("B", 0, 0, 75)]
def soma(f): return sum(q for g, y, p, q in casos if f(g, y, p))
print("acerto geral: %.0f%%" % (100 * soma(lambda g, y, p: y == p) / soma(lambda g, y, p: True)))
for G in "AB":
    n = soma(lambda g, y, p: g == G)
    print("grupo %s: acerto %.0f%%, aprovados %.0f%%, bons pagadores recusados %.0f%%" % (G,
        100 * soma(lambda g, y, p: g == G and y == p) / n,
        100 * soma(lambda g, y, p: g == G and p) / n,
        100 * soma(lambda g, y, p: g == G and y and not p) / soma(lambda g, y, p: g == G and y)))
```

No grupo B, quase **quatro** em cada dez bons pagadores são recusados. No A, um em cada dez.

## Justo em que sentido?

- **Mesma taxa de aprovação** nos grupos.
- **Mesmos erros:** quem merece tem a mesma chance de ser aprovado.
- **Mesma confiança:** nota 80 significa a mesma coisa nos dois.

Está provado: quando os grupos têm taxas diferentes na realidade, **não dá** para ter todas ao mesmo tempo. Escolher qual importa não é decisão técnica. É da sociedade, da lei e de quem é afetado.

## Explicar

"O computador disse não" é inaceitável. A LGPD dá direito a pedir **revisão** de decisões automatizadas. Algumas formas de abrir a caixa:

- usar um modelo **simples** quando o assunto é sério;
- ver que colunas mais pesam;
- dar uma explicação que ajude: "com renda 300 reais maior, seria aprovado".

```classificar Precisa de uma pessoa na decisão?
Sim, sempre: negar um benefício social; diagnóstico médico; demitir alguém
A máquina pode sozinha, com revisão: sugerir a próxima música; separar propaganda do e-mail; ordenar fotos por data
```

E a pessoa precisa ter tempo e poder para **discordar**. Um carimbo automático em cem casos por hora não é revisão humana.

## Um roteiro antes de publicar

```ordenar texto Da ideia ao uso responsável
Perguntar se a IA é mesmo necessária aqui
Descrever quem pode ser prejudicado e como
Conferir quem está e quem falta nos dados
Medir os erros por grupo
Testar com pessoas de verdade
Publicar com um canal para reclamar e contestar
Acompanhar, porque o mundo muda
```

O último passo é o mais esquecido. Um modelo treinado antes de uma crise erra durante ela, em silêncio.

?? Um detector de quedas para idosos tem 99% de acerto. Ele dispara 1 alarme falso a cada 100 horas. Em um asilo com 60 pessoas, o que acontece?
== Mais de 14 alarmes falsos por dia. Em uma semana, a equipe para de correr.
== O número que importa não é o acerto, é o que ele causa **no lugar** onde será usado.

? Retirar a coluna "sexo" dos dados
+ não garante um modelo justo, porque outras colunas podem revelá-la
- resolve o problema
- é proibido por lei
- aumenta sempre o acerto
= São os atalhos, ou variáveis substitutas.
? Medir o desempenho separado por grupo é importante porque
+ a média geral pode esconder um grupo mal atendido
- os grupos têm o mesmo tamanho
- a média é difícil de calcular
- o modelo fica mais rápido
= Os grupos menores pesam pouco no total.
? Quando os grupos têm taxas reais diferentes, os critérios de justiça
+ não podem ser todos satisfeitos ao mesmo tempo
- são todos iguais
- deixam de existir
- são garantidos por mais dados
= É preciso escolher, e a escolha não é só técnica.

# Projeto: do dado ao modelo no ar
> Avaliação, Aprendizado, Ética, Treinamento
O projeto: prever quais motores do laboratório vão falhar, para trocá-los **antes** do torneio. Vamos do pedido ao uso, na ordem em que um profissional trabalha. O algoritmo ocupa talvez um décimo do caminho.

## 1. A pergunta certa

"Usar IA nos motores" não é um objetivo. "Apontar, toda segunda, os 5 motores com maior risco de falhar na semana" é. Repare que isso já define a **medida**: dos motores que falharam, quantos estavam na lista?

E pergunte: uma **regra** resolve? "Troque acima de 200 horas" pode bastar. Será a nossa linha de base.

## 2. Os dados

Temos horas de uso, temperatura média, corrente e se falhou. Antes de treinar, **olhe**:

- 3 motores com temperatura de 850 graus: era 85,0, sem a vírgula.
- As falhas são só 23% dos registros. "Nunca falha" acertaria 77%, sem servir para nada.
- A coluna "data da troca" só existe para quem falhou: **vazamento**. Fora.

## 3. Separar, treinar, comparar

```javascript rodar
let s = 21; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
const sig = (z) => 1 / (1 + Math.exp(-z));
const dados = Array.from({ length: 900 }, () => {
  const horas = sorte() * 300, temp = 35 + sorte() * 50, corrente = 0.4 + sorte() * 1.2;
  const risco = sig(-9.2 + 0.015 * horas + 0.07 * temp + 0.9 * corrente);       // a "natureza", desconhecida
  return { x: [horas, temp, corrente], y: sorte() < risco ? 1 : 0 };
});
const treino = dados.slice(0, 600), teste = dados.slice(600);
const media = [0, 1, 2].map((i) => treino.reduce((t, d) => t + d.x[i], 0) / treino.length);
const desvio = [0, 1, 2].map((i) => Math.sqrt(treino.reduce((t, d) => t + (d.x[i] - media[i]) ** 2, 0) / treino.length));
const norma = (x) => x.map((v, i) => (v - media[i]) / desvio[i]);               // só com números do TREINO
const w = [0, 0, 0, 0];
for (let ep = 0; ep < 400; ep++) {
  const g = [0, 0, 0, 0];
  for (const d of treino) { const x = norma(d.x), e = sig(w[3] + x.reduce((t, v, i) => t + v * w[i], 0)) - d.y; x.forEach((v, i) => (g[i] += e * v)); g[3] += e; }
  g.forEach((v, i) => (w[i] -= (0.5 * v) / treino.length));
}
const modelo = (x) => sig(w[3] + norma(x).reduce((t, v, i) => t + v * w[i], 0));
const pegos = (nota, k) => { const l = teste.toSorted((a, b) => nota(b.x) - nota(a.x)).slice(0, k); return l.filter((d) => d.y).length; };
const falhas = teste.filter((d) => d.y).length;
console.log(`falhas no teste: ${falhas} de ${teste.length} (${((100 * falhas) / teste.length).toFixed(0)}%)`);
for (const [nome, nota] of [["ao acaso", () => sorte()], ["regra: mais horas", (x) => x[0]], ["modelo", modelo]])
  console.log(`${nome.padEnd(18)} revisando 60 motores, achou ${pegos(nota, 60)} das falhas`);
console.log("pesos (horas, temperatura, corrente):", w.slice(0, 3).map((v) => v.toFixed(2)).join("  "));
```

Os três revisam o **mesmo** número de motores, e assim a comparação é justa. O modelo acha mais falhas que a regra, com o mesmo trabalho. E os pesos contam uma história que o técnico pode conferir: horas e temperatura pesam bem mais que a corrente.

## 4. Errar com consciência

```passos Um motor da lista
"motor 17: risco 71%"
> E daí? O técnico precisa de mais.
---
"motor 17: risco 71%, porque trabalha a 81 graus e tem 260 horas"
> Agora ele pode concordar, discordar ou ir medir.
---
o técnico discorda: "esse eu troquei ontem, esqueci de anotar"
> O modelo não sabia. A pessoa, sim.
---
botão: "já troquei"  -> corrige a base
> A correção dele vira dado de treino. O sistema melhora com o uso.
```

## 5. Impacto

Quem perde se errar? Aqui, no pior caso, um motor trocado à toa. Se o mesmo método escolhesse **alunos**, a conversa seria outra: direito a explicação, revisão humana e teste por grupo, como em Computação e Sociedade.

## 6. No ar

- Rode toda segunda, sozinho, e guarde cada previsão.
- Compare com o que **aconteceu**.
- Alarme se as entradas mudarem: chegou uma marca nova de motor, e o modelo nunca a viu.
- Versione os dados, o código e o modelo juntos. Sem isso, ninguém consegue repetir o resultado.

## Seu plano de estudos

1. Python com **pandas** e **scikit-learn**: um projeto de tabela, de ponta a ponta.
2. **Kaggle**, para dados e competições. Leia as soluções dos outros.
3. **PyTorch**, e uma rede de imagens com transferência.
4. Estatística, sempre um pouco mais.
5. Publique: um texto curto, um gráfico, o código e **o que não deu certo**.

?? O modelo funcionou bem por seis meses e começou a errar. O que investigar primeiro?
== O que mudou: sensores novos, outro fornecedor, outra estação do ano, alguém preenchendo a planilha de outro jeito.
== Compare a distribuição das entradas de hoje com a do treino. Quase sempre o culpado são os dados, e não o algoritmo.

? O primeiro passo de um projeto de aprendizado de máquina é
+ definir a pergunta e como medir o sucesso
- escolher a rede neural mais nova
- comprar placas de vídeo
- publicar o modelo
= Sem isso, não há como saber se o resultado serve.
? Por que comparar o modelo com uma regra simples?
+ Para saber se a complexidade traz ganho de verdade
- Porque a regra é sempre melhor
- Para aumentar o acerto do modelo
- Porque a lei obriga
= Se o ganho for pequeno, a regra é mais barata e fácil de explicar.
? A média e o desvio usados para normalizar devem ser calculados
+ apenas com os dados de treino
- com todos os dados, inclusive o teste
- só com o teste
- com números escolhidos à mão
= Usar o teste seria um vazamento: o modelo espiaria a prova.
