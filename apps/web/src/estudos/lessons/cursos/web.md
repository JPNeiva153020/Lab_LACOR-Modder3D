mercado: A web é a porta de entrada mais comum na profissão. HTML, CSS e JavaScript bem entendidos valem mais do que decorar o framework da moda, que muda a cada poucos anos.
referencias:
- [MDN Web Docs](https://developer.mozilla.org/pt-BR/), a melhor documentação da web, com boa parte em português.
- [web.dev](https://web.dev/), guias do Google sobre desempenho, acessibilidade e boas práticas.
- [JavaScript.info](https://javascript.info/), curso gratuito e muito bem escrito.
- [Documentação do React](https://pt-br.react.dev/), em português, com exemplos interativos.

# Do endereço à página
> Fundamentos, HTTP
Você digita um endereço e aperta Enter. Meio segundo depois, há uma página. Nesse meio segundo cabe quase toda a matéria. Vamos abrir essa caixa.

## Três linguagens, três papéis

- **HTML:** o conteúdo e o significado. "Isto é um título."
- **CSS:** a aparência. "Títulos são azuis."
- **JavaScript:** o comportamento. "Ao clicar, some."

Uma casa: paredes, pintura, eletricidade. Dá para morar sem pintura; não dá para morar só na pintura. Comece sempre pelo HTML.

@pagina

## O que o navegador faz

```passos De texto a pixels
GET / -> chega o HTML
> Um arquivo de texto.
---
HTML -> árvore DOM
> Lido de cima para baixo. Cada etiqueta vira um nó.
---
acha <link rel="stylesheet"> -> baixa o CSS -> árvore de estilos
> O CSS bloqueia o desenho: sem ele, a página piscaria sem estilo.
---
DOM + estilos -> disposição (layout)
> Onde fica cada caixa, e de que tamanho.
---
pintura -> composição -> tela
> Os pixels. Camadas separadas podem ser movidas pela placa de vídeo.
---
JavaScript pode mudar o DOM: volta-se ao layout ou só à pintura
> Mudar a largura refaz o layout, caro. Mudar transform ou opacity só recompõe, barato.
```

A última observação explica por que algumas animações travam e outras são lisas.

## Cliente e servidor

O **cliente** (navegador) pede; o **servidor** responde. O que está no cliente é do usuário: ele pode ler, mudar e mentir. Regras de verdade ficam no servidor.

- **Site estático:** arquivos prontos. Rápido, barato, seguro. Este laboratório é assim, e conversa com um banco à parte.
- **Renderizado no servidor (SSR):** a página é montada a cada pedido.
- **Aplicação de página única (SPA):** um JavaScript monta tudo no navegador.

Muitos sites misturam os três.

## Um servidor em poucas linhas

```python rodar
def servidor(metodo, caminho, corpo=None, dados={"notas": []}):
    if caminho == "/" and metodo == "GET":
        itens = "".join("<li>%s</li>" % n for n in dados["notas"])
        return 200, "text/html", "<h1>Notas</h1><ul>%s</ul>" % itens
    if caminho == "/notas" and metodo == "POST":
        if not corpo: return 400, "text/plain", "faltou o texto"
        dados["notas"].append(corpo)
        return 303, "Location: /", ""
    return 404, "text/plain", "não achei"

for pedido in [("GET", "/"), ("POST", "/notas", "Estudar CSS"), ("POST", "/notas"), ("GET", "/"), ("GET", "/x")]:
    print(pedido, "->", servidor(*pedido))
```

Depois de um POST, responda com um redirecionamento (303). Assim, apertar F5 não envia o formulário de novo.

(Há uma falha de segurança nesse código. Achou? O texto entra no HTML **sem escapar**. Um `<script>` seria executado.)

## Ferramentas do navegador

Aperte **F12** em qualquer site:

- **Elementos:** o DOM vivo. Mude textos e cores, só para você.
- **Console:** erros, e um lugar para testar JavaScript.
- **Rede:** cada arquivo, com tamanho e tempo.
- **Aplicação:** cookies e armazenamento.

Dez minutos por dia curiosando sites de que você gosta ensinam muito.

?? Um colega escondeu o botão "Apagar" dos alunos com CSS (`display: none`) e diz que está seguro. Está?
== Não. Qualquer um abre as ferramentas, mostra o botão ou envia o pedido direto.
== Esconder é cortesia. A permissão precisa ser conferida no servidor, a cada pedido.

? Qual linguagem define a estrutura e o significado do conteúdo?
+ HTML
- CSS
- JavaScript
- SQL
= CSS cuida da aparência, e JavaScript, do comportamento.
? Qual mudança costuma ser a mais barata para animar?
+ transform
- width
- top
- font-size
= Ela só recompõe camadas. As outras obrigam a recalcular a disposição da página.
? Onde deve ficar a conferência de permissões?
+ No servidor
- No CSS
- No HTML
- Apenas no JavaScript da página
= Tudo o que está no navegador pode ser alterado por quem o usa.

# HTML com significado
> HTML, Fundamentos
Dá para fazer um site inteiro só com `<div>`. Também dá para escrever um livro sem parágrafos. O HTML bem usado diz **o que cada coisa é**, e isso rende acessibilidade, buscas melhores e menos código.

## O esqueleto

```html
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Equipe LACOR</title>
    <link rel="stylesheet" href="estilo.css" />
  </head>
  <body>
    <header>
      <nav><a href="/">Início</a> <a href="/robos">Robôs</a></nav>
    </header>
    <main>
      <h1>Nossos robôs</h1>
      <article>
        <h2>Trovão</h2>
        <img src="trovao.webp" alt="Robô preto de sumô com rampa de metal" width="640" height="480" />
        <p>Campeão regional de 2026.</p>
      </article>
    </main>
    <footer>Aracaju, Sergipe</footer>
    <script src="app.js" type="module"></script>
  </body>
</html>
```

Cada detalhe tem um motivo: `lang` faz o leitor de tela falar português; `viewport` faz a página caber no celular; `width` e `height` na imagem reservam o espaço e evitam que o texto pule.

## Etiquetas que importam

| Etiqueta | Para |
|---|---|
| `<h1>` a `<h6>` | títulos, sem pular níveis |
| `<nav>`, `<main>`, `<header>`, `<footer>` | regiões da página |
| `<article>`, `<section>` | conteúdo completo, parte dele |
| `<ul>`, `<ol>`, `<dl>` | listas |
| `<button>` | faz uma ação |
| `<a href>` | **leva** a algum lugar |
| `<table>` | dados em tabela, e não layout |

A confusão mais comum: botão ou link? Se muda de endereço, link. Se faz algo, botão. Um `<div onclick>` não recebe foco do teclado, não responde ao Enter e o leitor de tela não o anuncia. Um `<button>` faz tudo isso de graça.

## A árvore

```passos O DOM de um pedaço
<main>
> O nó pai.
---
<main> └ <article>
> Um filho.
---
<main> └ <article> ├ <h2> "Trovão"
                   ├ <img>
                   └ <p> "Campeão..."
> Três irmãos. O texto também é um nó.
---
document.querySelector("article h2").textContent = "Relâmpago"
> O JavaScript encontra um nó e o altera. A tela acompanha.
```

O HTML é uma árvore, então um leitor é uma pilha:

```python rodar
import re
def conferir(html):
    vazias, pilha = {"img", "br", "input", "meta", "link", "hr"}, []
    while "<" in html:
        i, j = html.index("<"), html.index(">")
        dentro, html = html[i + 1:j], html[j + 1:]
        nome = dentro.strip("/ ").split(" ")[0]
        if dentro.startswith("/"):
            if not pilha or pilha[-1] != nome:
                return "erro: fechou </%s>, mas a aberta é %s" % (nome, "<%s>" % pilha[-1] if pilha else "nenhuma")
            pilha.pop()
        elif nome not in vazias:
            pilha.append(nome)
    return "faltou fechar: " + ", ".join(pilha) if pilha else "tudo certo"

print(conferir("<main><h1>Oi</h1><img src='x'><p>Texto</p></main>"))
print(conferir("<ul><li>um<li>dois</ul>"))
print(conferir("<div><p>texto</p>"))
```

(O navegador é muito mais tolerante: conserta em silêncio. O segundo exemplo, aliás, é HTML válido, pois o `</li>` é opcional. Mas não conte com consertos.)

## Formulários

```html
<form action="/inscrever" method="post">
  <label for="email">E-mail</label>
  <input id="email" name="email" type="email" required autocomplete="email" />
  <button>Inscrever</button>
</form>
```

- `label` ligado pelo `for`: tocar no texto foca o campo.
- `type="email"` abre o teclado certo no celular e valida.
- `autocomplete` deixa o navegador preencher.
- `name` é o que vai ao servidor. Sem ele, o campo não é enviado.

## Texto alternativo

Descreva o que a imagem **comunica**. "Gráfico: as vendas dobraram em março", e não "gráfico". Se for só enfeite, `alt=""`, para o leitor pular. Sem `alt` nenhum, ele lê o nome do arquivo: "IMG underline 4032 ponto jpg".

?? Um site usa `<b><font size=6>` para os títulos. Na tela, parecem iguais a um h2. Que diferença faz?
== Quem usa leitor de tela navega pulando de título em título, e ali não há nenhum. O buscador também não entende a estrutura.
== E, para mudar o tamanho, seria preciso editar todas as páginas em vez de uma linha de CSS.

? Qual elemento usar para algo que, ao ser clicado, salva um formulário?
+ button
- a
- div com onclick
- span
= O button já funciona com teclado e leitor de tela. O link é para ir a outro lugar.
? Uma imagem puramente decorativa deve ter
+ alt=""
- nenhum atributo alt
- alt="imagem"
- alt com o nome do arquivo
= O alt vazio faz o leitor de tela pular a imagem. Sem o atributo, ele tenta ler o nome do arquivo.
? Para que serve a meta viewport?
+ Ajustar a página à largura do celular
- Definir o idioma principal da página
- Carregar o CSS
- Bloquear robôs
= Sem ela, o celular finge ser uma tela larga e mostra tudo minúsculo.

# CSS: caixas e regras
> CSS, Fundamentos
CSS parece simples até a primeira vez em que nada fica no lugar. A saída não é tentar valores ao acaso: é entender três ideias, a **caixa**, a **cascata** e a **disposição**.

## Tudo é caixa

```texto
+-------------- margin (fora, transparente) ---+
|  +---------- border -----------------------+ |
|  |  +------- padding (dentro) ----------+  | |
|  |  |          conteúdo                 |  | |
|  |  +-----------------------------------+  | |
|  +-----------------------------------------+ |
+----------------------------------------------+
```

Por padrão, `width` mede só o conteúdo, e uma caixa de 200px com enchimento de 20 e borda de 1 ocupa 242. Quase todo projeto começa com:

```css
*, *::before, *::after { box-sizing: border-box; }
```

Agora `width` inclui tudo menos a margem.

## Quem vence?

Duas regras para o mesmo elemento. A ordem de desempate: importância, **especificidade** e, por último, a que vem depois.

A especificidade é um número de três casas: (ids, classes, etiquetas).

```python rodar
import re
def peso(seletor):
    ids = seletor.count("#")
    classes = seletor.count(".") + seletor.count("[") + seletor.count(":")
    etiquetas = 0
    for p in seletor.replace(">", " ").split():
        if p[0] not in ".#[:*": etiquetas += 1
    return ids, classes, etiquetas

regras = ["p", ".aviso", "main p", "main p.aviso", "#topo", "#topo .aviso", "ul li a:hover"]
for r in sorted(regras, key=peso):
    print("%-14s %s" % (r, peso(r)))
```

Um id vence **qualquer** quantidade de classes. É por isso que se evita id no CSS: para passar por cima, só com outro, ou com `!important`, e começa a guerra. Use classes, com pouca profundidade.

## Seletores

| Seletor | Pega |
|---|---|
| `.cartao` | a classe |
| `.cartao > h2` | h2 que é filho direto |
| `a:hover`, `a:focus-visible` | ao passar o mouse; ao focar pelo teclado |
| `li:nth-child(2n)` | os pares |
| `.cartao:has(img)` | cartões que **contêm** imagem |

Nunca escreva `outline: none` sem pôr outra marca de foco: quem usa teclado fica perdido.

## Unidades

- `rem`: relativa ao tamanho de letra do usuário. Use para textos e espaços, e a página respeita quem aumentou a letra.
- `%`, `vw`, `vh`, `dvh`: relativas ao pai ou à tela.
- `fr`: fração do espaço livre, na grade.
- `px`: bordas e detalhes.
- `clamp(1rem, 4vw, 2rem)`: cresce com a tela, entre um mínimo e um máximo.

## Variáveis e temas

```css
:root { --fundo: #ffffff; --texto: #1a1a1a; --marca: #0b63ce; }
@media (prefers-color-scheme: dark) {
  :root { --fundo: #14161a; --texto: #ececec; --marca: #7fb4ff; }
}
body { background: var(--fundo); color: var(--texto); }
```

```passos Mudar o tema inteiro
--fundo: branco         body { background: var(--fundo) }
> Todos os componentes usam as variáveis, nunca a cor direta.
---
o sistema do usuário passa ao modo escuro
> O navegador reavalia a consulta de mídia.
---
--fundo: quase preto     tudo que usa var(--fundo) muda sozinho
> Um lugar só. É assim que o modo escuro deste laboratório funciona.
```

Cuidado: escuro não é inverter as cores. Azuis precisam clarear, e preto puro com branco puro cansa.

## Por que não funciona?

Clique com o botão direito, Inspecionar, e olhe a aba **Estilos**. A regra aparece riscada? Outra venceu. Não aparece? O seletor não combina. Aparece e não faz efeito? Falta um contexto: `gap` só vale em flex ou grade; `top` só vale com `position`.

?? `.menu a { color: blue }` e, depois, `a { color: red }`. De que cor fica um link dentro do menu?
== Azul. A primeira tem uma classe e uma etiqueta (0,1,1) e vence (0,0,1).
== A ordem só desempata quando a especificidade é igual.

? Com box-sizing: border-box, uma caixa de width 200px e padding 20px ocupa
+ 200px
- 240px
- 220px
- 160px
= O enchimento e a borda passam a ser contados dentro da largura.
? Qual seletor tem a maior especificidade?
+ #menu
- .menu .item .ativo
- nav ul li a
- .menu
= Um id vence qualquer número de classes e etiquetas.
? Por que preferir rem a px para o tamanho dos textos?
+ Respeita o tamanho de letra que a pessoa escolheu no navegador
- Fica mais nítido
- Carrega mais rápido
- O px foi descontinuado e deixou de funcionar nos navegadores novos
= Quem precisa de letras maiores configura isso, e o rem acompanha.

# Flex, grade e telas de todo tamanho
> CSS
Durante anos, centralizar algo na web foi motivo de piada. Desde o **Flexbox** e o **Grid**, são duas linhas. E eles também resolvem o maior desafio atual: funcionar do celular de 360 pixels à TV.

## Flexbox: uma direção

```css
.barra {
  display: flex;
  justify-content: space-between;  /* ao longo do eixo */
  align-items: center;             /* no outro eixo */
  gap: 1rem;
  flex-wrap: wrap;                 /* quebra a linha se não couber */
}
```

Pense em livros numa prateleira. `flex: 1` num item significa "fique com o espaço que sobrar".

```python rodar
def flex(total, itens, gap=16):
    livre = total - sum(b for b, g in itens) - gap * (len(itens) - 1)
    soma = sum(g for b, g in itens) or 1
    return [round(b + max(0, livre) * g / soma) for b, g in itens]

print("logo 100, busca flex:1, botão 80, em 800px:", flex(800, [(100, 0), (0, 1), (80, 0)]))
print("três colunas flex 1, 2, 1:                 ", flex(800, [(0, 1), (0, 2), (0, 1)]))
```

É, simplificada, a conta que o navegador faz.

## Grid: duas direções

```css
.galeria {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: 1rem;
}
```

A linha mais útil do CSS moderno: "quantas colunas de pelo menos 16rem couberem, dividindo a sobra". Adapta-se a qualquer tela **sem nenhuma consulta de mídia**.

```passos A mesma galeria em três telas
360px:  [cartão]
        [cartão]
> Só cabe uma coluna.
---
800px:  [cartão] [cartão] [cartão]
> Três de 16rem (256px) mais os vãos.
---
1400px: [cartão] [cartão] [cartão] [cartão] [cartão]
> Cinco. O CSS não mudou uma letra.
```

A imagem mental ajuda: o Flexbox pergunta "como distribuo estes itens nesta fila?", e o Grid pergunta "que linhas e colunas esta área tem, e quem ocupa cada uma?".

**Qual usar?** Flex para uma fila: menu, botões. Grid para a estrutura: página, galeria, formulário. E um dentro do outro, sempre.

## Primeiro o celular

Mais da metade dos acessos é por telefone. Escreva o básico para a tela pequena e **acrescente**:

```css
.pagina { display: grid; gap: 1rem; }

@media (min-width: 60rem) {
  .pagina { grid-template-columns: 16rem 1fr; }
}
```

Ponha a quebra onde o **seu conteúdo** aperta, e não no tamanho de um aparelho da moda. E há as consultas de **contêiner** (`@container`), em que o componente reage ao espaço que recebeu, e não à tela.

## Centralizar, de uma vez por todas

```css
.meio { display: grid; place-items: center; }
```

## Erros que estouram a tela

| Sintoma | Causa comum | Cura |
|---|---|---|
| Rolagem para o lado | largura fixa em px | `max-width: 100%` |
| Imagem enorme | sem limite | `img { max-width: 100%; height: auto }` |
| Palavra longa vaza | não quebra | `overflow-wrap: anywhere` |
| Item flex não encolhe | `min-width: auto` | `min-width: 0` |
| Botão difícil de tocar | pequeno demais | pelo menos 44 × 44 px |
| Rodapé atrás da barra do celular | `100vh` | `100dvh` |

## Testar

O modo de dispositivo do navegador ajuda, mas **não é** um celular. Teste num aparelho de verdade, no sol, com um dedo só. E aumente o zoom para 200%: nada pode sumir.

?? Uma barra tem logo à esquerda e três botões à direita. Que duas formas de fazer isso com flex?
== `justify-content: space-between`, com os três botões dentro de um grupo.
== Ou `margin-left: auto` no primeiro botão: a margem automática engole todo o espaço livre.

? Para uma galeria com linhas e colunas, o mais indicado é
+ Grid
- Flexbox
- float
- table
= Flexbox organiza em uma direção; Grid, em duas.
? O que faz repeat(auto-fill, minmax(16rem, 1fr))?
+ Cria quantas colunas de pelo menos 16rem couberem
- Cria sempre 16 colunas
- Repete o conteúdo da página 16 vezes na tela
- Define a altura mínima
= O número de colunas se ajusta sozinho à largura disponível.
? Fazer "primeiro o celular" significa
+ escrever o estilo básico para telas pequenas e acrescentar para as maiores
- criar primeiro um aplicativo para celular e só depois fazer o site para computador
- proibir o acesso por computador
- usar letras pequenas
= O simples vale para todos, e as telas grandes ganham melhorias.

# JavaScript: a linguagem
> JavaScript
Criado em dez dias, em 1995, o JavaScript hoje roda em todos os navegadores, em servidores, celulares e até robôs. Tem manias herdadas da pressa e uma parte moderna excelente. Vamos direto a ela.

## O essencial

```javascript rodar
const equipe = { nome: "LACOR", robos: ["Trovão", "Pivete"] };   // const: não troca de valor
let pontos = 10;                                                 // let: pode mudar
pontos += 5;

const saudar = (quem) => `Olá, ${quem}!`;                        // função seta e texto com ${}
console.log(saudar(equipe.nome), pontos);

const { nome, robos: [primeiro] } = equipe;                      // desmontar
console.log(nome, primeiro);

const maior = { ...equipe, cidade: "Aracaju" };                  // copiar acrescentando
console.log(maior.cidade, equipe.cidade);
console.log(equipe.treinador?.telefone ?? "sem treinador");      // ?. e ??
```

`?.` para se algo não existe; `??` dá um valor reserva. Esqueça `var`: ele ignora os limites dos blocos e causa defeitos difíceis de achar.

Prefira `const` por padrão. Quem lê o código já sabe que aquele nome não vai mudar de dono no meio do caminho, e sobra menos coisa para acompanhar de cabeça. Use `let` só para o que de fato muda, como um contador.

## Listas sem laço

```javascript rodar
const lutas = [
  { robo: "Trovão", seg: 12, venceu: true }, { robo: "Pivete", seg: 40, venceu: false },
  { robo: "Trovão", seg: 25, venceu: true }, { robo: "Bicho", seg: 9, venceu: true },
];
console.log(lutas.filter((l) => l.venceu).map((l) => l.robo));
console.log("total de segundos:", lutas.reduce((s, l) => s + l.seg, 0));
console.log("a mais rápida:", lutas.toSorted((a, b) => a.seg - b.seg)[0].robo);
console.log([10, 9, 100].toSorted(), [10, 9, 100].toSorted((a, b) => a - b));
```

Olhe a última linha: sem a função, `sort` compara como **texto**, e 10 vem antes de 9. Um clássico.

## As manias

O JavaScript tenta ajudar convertendo tipos sozinho. Com `+`, se um dos lados é texto, ele **junta**; com `*`, transforma o texto em número. A intenção era boa, e o resultado confunde até quem tem anos de estrada:

```javascript rodar
console.log(1 + "2", "3" * "4", 0.1 + 0.2);
console.log(0 == "", 0 === "", null == undefined);
console.log(typeof null, typeof [], Array.isArray([]));
console.log([0, "", null, undefined, NaN, "0", []].map((v) => Boolean(v)).join(" "));
```

Regra de paz: use sempre `===`. E decore os falsos: `0`, `""`, `null`, `undefined`, `NaN` e `false`. Todo o resto é verdadeiro, inclusive `"0"` e `[]`.

## Closures

Uma função **lembra** das variáveis do lugar em que nasceu.

```passos criarContador() chamado duas vezes
const a = criarContador()     a -> { n: 0 }
> A função devolvida leva consigo a sua variável n.
---
a(); a()                      a -> { n: 2 }
> Ninguém de fora enxerga n.
---
const b = criarContador()     a -> { n: 2 }    b -> { n: 0 }
> Cada chamada criou um n novo. São independentes.
```

```javascript rodar
function criarContador() {
  let n = 0;
  return () => ++n;
}
const a = criarContador(), b = criarContador();
console.log(a(), a(), b());

function esperarParar(fn, ms, agora) {           // "debounce", com relógio de mentira
  let ultimo = -Infinity, pendente = null;
  return {
    chamar(valor) { ultimo = agora(); pendente = valor; },
    conferir() { if (pendente !== null && agora() - ultimo >= ms) { fn(pendente); pendente = null; } },
  };
}
let t = 0;
const busca = esperarParar((v) => console.log("buscou:", v, "em", t, "ms"), 300, () => t);
for (const letra of ["r", "ro", "rob", "robô"]) { busca.chamar(letra); t += 100; busca.conferir(); }
t += 300; busca.conferir();
```

Quatro teclas, **uma** busca. É assim que os campos de pesquisa não afogam o servidor.

## Copiar ou apontar

Objetos e listas são passados por **referência**. `const b = a` não copia: são dois nomes para a mesma coisa. Use `[...a]`, `{ ...a }` ou, para cópias profundas, `structuredClone(a)`.

## TypeScript

JavaScript com tipos, conferidos antes de rodar. `function media(n: number[]): number`. Pega erros de digitação, completa os nomes no editor e documenta. Virou padrão em projetos médios e grandes. Aprenda JavaScript primeiro; ele vem depois quase de graça.

?? O que imprime `const a = [1, 2]; const b = a; b.push(3); console.log(a.length)`? Mas `a` não é `const`?
== Imprime 3. `a` e `b` apontam para a mesma lista.
== `const` impede de **trocar** a lista por outra, e não de mudar o que há dentro dela.

? Qual comparação evita conversões automáticas de tipo?
+ ===
- ==
- =
- =>
= Com ==, o JavaScript converte os valores antes, o que gera surpresas.
? O que devolve [1, 2, 3].map((x) => x * 2)?
+ Uma lista nova, [2, 4, 6]
- A mesma lista, alterada
- O número 12
- A quantidade de itens
= map não altera a original. Para somar, usa-se reduce.
? Em JavaScript, o que é uma closure?
+ Uma função que lembra das variáveis de onde foi criada
- Uma função que fecha a janela quando a página termina
- Um laço que terminou
- Um erro de sintaxe
= É o que permite contadores independentes e valores privados.

# Eventos e assincronia
> JavaScript, Desempenho
O navegador tem **uma** linha principal: ela desenha, responde a cliques e roda seu JavaScript. Se seu código demora, tudo congela. Por isso, esperar é feito de um jeito especial.

## Reagir a eventos

```javascript
const botao = document.querySelector("#curtir");
botao.addEventListener("click", (evento) => {
  botao.textContent = "Curtido!";
});
```

Um clique **sobe** pela árvore: botão, cartão, lista, página. Dá para aproveitar e ouvir uma vez só, no pai:

```javascript
lista.addEventListener("click", (e) => {
  const item = e.target.closest("[data-id]");
  if (item) abrir(item.dataset.id);
});
```

Funciona até para itens criados depois. Chama-se **delegação**.

## O laço de eventos

```passos Em que ordem imprime?
console.log(1); setTimeout(() => log(2), 0); Promise.resolve().then(() => log(3)); log(4)
> Tente prever antes de avançar.
---
imprime 1.   fila de tarefas: [2]   fila de microtarefas: [3]
> setTimeout e Promise só AGENDAM. Nada deles roda agora.
---
imprime 4.   o código atual acabou
> Primeiro, tudo o que é síncrono.
---
imprime 3
> Depois, todas as microtarefas (promessas).
---
imprime 2
> Só então a próxima tarefa. Mesmo com tempo zero.
```

Resultado: 1, 4, 3, 2. Uma das perguntas mais comuns em entrevista.

Pense num restaurante com um garçom só. Ele termina o que está fazendo (código síncrono), entrega os bilhetes urgentes que caíram no balcão (microtarefas) e só então chama o próximo da fila (tarefas). Se um cliente segurar o garçom por dois minutos, ninguém mais é atendido, por mais simples que seja o pedido. É isso que acontece quando um laço demorado trava a página: nem o botão muda de cor.

Vamos construir um laço igual:

```javascript rodar
const tarefas = [], micro = [], saida = [];
const agendar = (f) => tarefas.push(f), prometer = (f) => micro.push(f);

function programa() {
  saida.push(1);
  agendar(() => { saida.push(2); prometer(() => saida.push("2b")); });
  prometer(() => saida.push(3));
  agendar(() => saida.push(5));
  saida.push(4);
}
programa();
while (micro.length || tarefas.length) {
  while (micro.length) micro.shift()();
  tarefas.shift()?.();
}
console.log(saida.join(" "));
```

## Promessas e async

Uma **promessa** é um recibo: "o valor virá, ou um erro". `await` pausa **esta função**, sem congelar a página. Trate sempre os três momentos: carregando, deu certo e deu errado. O terceiro é o que quase todos esquecem, e é o que o usuário no elevador vai ver.

```javascript
async function carregarRobos() {
  try {
    const r = await fetch("/api/robos");
    if (!r.ok) throw new Error(`erro ${r.status}`);   // fetch NÃO falha com 404
    return await r.json();
  } catch (e) {
    mostrarAviso("Não consegui carregar. Tente de novo.");
    return [];
  }
}
```

## Em fila ou juntas

```javascript
const a = await buscarA();       // 300 ms
const b = await buscarB();       // + 300 ms = 600
const [c, d] = await Promise.all([buscarA(), buscarB()]);   // 300 ms, juntas
```

Se uma não depende da outra, vão juntas. `Promise.all` falha se **uma** falhar; `Promise.allSettled` espera todas e conta o que houve com cada uma.

```javascript rodar
const pedidos = [["perfil", 120], ["robôs", 300], ["avisos", 90]];
const emFila = pedidos.reduce((t, [, ms]) => t + ms, 0);
const juntas = Math.max(...pedidos.map(([, ms]) => ms));
console.log(`em fila: ${emFila} ms | juntas: ${juntas} ms`);
```

## Respostas fora de ordem

Você digita "ro" e "robô". A resposta de "ro" chega **depois** e apaga a certa. Cancele a anterior com `AbortController`, ou ignore respostas antigas:

```javascript rodar
let ultimo = 0, tela = "";
function pedir(texto) { const eu = ++ultimo; return (dados) => { if (eu === ultimo) tela = dados; else console.log("ignorada:", dados); }; }
const chegouRo = pedir("ro"), chegouRobo = pedir("robô");
chegouRobo("resultados de robô");
chegouRo("resultados de ro");
console.log("na tela:", tela);
```

## Trabalho pesado

Uma conta de 2 segundos congela a página por 2 segundos. Mande-a para um **Web Worker**, outra linha, que conversa por mensagens. É num desses que seu código roda quando você aperta "Rodar" aqui.

?? Uma página tem 5 `await fetch` seguidos, de 200 ms cada, independentes. Quanto demora, e como melhorar?
== 1 segundo. Com `Promise.all`, uns 200 ms.
== Melhor ainda: um só endereço que devolva tudo, ou pedir já no HTML o que é certo que será usado.

? Qual é a ordem de log(1); setTimeout(log 2, 0); Promise.then(log 3); log(4)?
+ 1, 4, 3, 2
- 1, 2, 3, 4
- 1, 3, 4, 2
- 1, 4, 2, 3
= Primeiro o código síncrono, depois as microtarefas e, por fim, as tarefas.
? O fetch recebeu uma resposta 404. O que acontece com a promessa?
+ É cumprida normalmente, e é preciso conferir r.ok
- É rejeitada automaticamente, e o catch é executado
- Fica pendente para sempre
- Repete o pedido
= Ela só é rejeitada em falha de rede. Um 404 é uma resposta válida.
? O que faz await dentro de uma função async?
+ Pausa só aquela função, enquanto o resto da página continua
- Congela a página inteira até que a resposta do servidor chegue
- Cria outra linha de execução
- Cancela a promessa
= O navegador segue atendendo cliques e desenhando.

# Componentes e estado
> JavaScript, Arquitetura
Uma tela de verdade tem lista, filtro, contador, aviso e botão, todos ligados. Atualizar cada pedaço à mão vira um novelo. Foi esse problema que deu origem a React, Vue, Svelte e parentes.

## A ideia que mudou tudo

$ tela = função(estado)

Você não diz "acrescente um item à lista e aumente o contador". Você muda o **estado**, e a tela inteira é uma consequência dele.

```passos Duas formas de pensar
imperativo: lista.append(item); contador.textContent++; if (contador == 1) aviso.remove(); ...
> Cada ação precisa lembrar de TODOS os lugares que mudam. Esqueceu um? Defeito.
---
declarativo: estado.itens.push(item)
> Só isso.
---
tela(estado) -> { lista: 3 itens, contador: 3, aviso: nenhum }
> A função descreve como a tela DEVE ser para aquele estado.
---
a biblioteca compara com a tela anterior e muda só a diferença
> Você descreve o destino, e ela acha o caminho.
```

## Fazendo um

```javascript rodar
const h = (tag, ...filhos) => ({ tag, filhos });

function comparar(a, b, caminho = "raiz") {
  if (typeof a === "string" || typeof b === "string") return a === b ? [] : [`${caminho}: texto "${a}" -> "${b}"`];
  if (a.tag !== b.tag) return [`${caminho}: troca <${a.tag}> por <${b.tag}>`];
  const r = [];
  for (let i = 0; i < Math.max(a.filhos.length, b.filhos.length); i++) {
    const onde = `${caminho}/${i}`;
    if (!a.filhos[i]) r.push(`${onde}: cria <${b.filhos[i].tag ?? "texto"}>`);
    else if (!b.filhos[i]) r.push(`${onde}: remove`);
    else r.push(...comparar(a.filhos[i], b.filhos[i], onde));
  }
  return r;
}

const tela = (s) => h("main",
  h("h1", `${s.itens.length} tarefas`),
  h("ul", ...s.itens.map((t) => h("li", t))));

let estado = { itens: ["montar", "programar"] };
const antes = tela(estado);
estado = { itens: [...estado.itens, "testar"] };
console.log(comparar(antes, tela(estado)).join("\n"));
```

Trinta linhas, e está aí a essência do DOM virtual. O React de verdade cuida de muito mais, mas a ideia é essa.

## Um componente em React

```jsx
function Contador({ inicio = 0 }) {
  const [n, setN] = useState(inicio);
  return (
    <button onClick={() => setN(n + 1)}>
      Clicado {n} {n === 1 ? "vez" : "vezes"}
    </button>
  );
}
```

- **Propriedades** (*props*) vêm de fora e não são alteradas.
- **Estado** é de dentro e muda por `setN`.
- Nunca altere o objeto: crie outro. `setItens([...itens, novo])`.

## Onde pôr o estado?

O mais perto possível de quem usa. Dois componentes precisam? Suba ao pai comum. Muitos, espalhados? Um armazém global (Zustand, Redux). E o mais importante: **não guarde o que dá para calcular**.

```javascript rodar
const estado = { itens: [{ t: "motor", ok: true }, { t: "roda", ok: false }], filtro: "faltam" };
// NÃO guarde "quantosFaltam": calcule
const faltam = (s) => s.itens.filter((i) => !i.ok);
const visiveis = (s) => (s.filtro === "faltam" ? faltam(s) : s.itens);
console.log(faltam(estado).length, visiveis(estado).map((i) => i.t));
```

Dois estados que dizem a mesma coisa um dia vão discordar.

## A chave das listas

Em `itens.map(i => <Linha key={i.id} />)`, a `key` diz **quem é quem**. Se usar a posição e remover o primeiro item, a biblioteca pensa que o último sumiu, e o texto digitado passa para a linha errada.

## Efeitos

`useEffect` conversa com o que está **fora** do React: conexão, relógio, título da página. Se algo pode ser calculado durante o desenho, ou feito no clique, não precisa de efeito. O uso em excesso é a maior fonte de defeitos em React.

## Preciso de uma biblioteca?

Para um site de conteúdo, muitas vezes não. HTML, CSS e um pouco de JavaScript bastam e carregam num instante. Para um editor 3D como este laboratório, ajuda muito. Escolha pelo problema.

?? Um componente guarda `itens`, `total` e `media` no estado. Às vezes a média aparece errada. Por quê, e como corrigir?
== Alguém mudou `itens` e esqueceu de atualizar `media`. São três fontes para uma só verdade.
== Guarde só `itens` e calcule as outras na hora de desenhar. Se for pesado, use memorização.

? Na abordagem declarativa, para mudar a tela você
+ altera o estado, e a tela é recalculada
- modifica cada elemento à mão
- recarrega a página
- edita o CSS
= A tela é uma função do estado.
? Por que usar um id como key em uma lista?
+ Para identificar cada item mesmo quando a ordem muda
- Para que o navegador mostre os itens em ordem alfabética
- Para ordenar a lista
- Para cifrar o item
= Com a posição como chave, apagar um item embaralha os seguintes.
? O que não deve ser guardado no estado?
+ O que pode ser calculado a partir de outros dados
- O texto digitado
- O item que a pessoa selecionou na lista da tela
- A lista de itens
= Valores repetidos acabam discordando entre si.

# APIs e dados
> HTTP, Arquitetura, Sessão
A tela que você vê conversa com servidores por **APIs**: portas combinadas, por onde passam dados em JSON. Projetar uma boa API é escrever um contrato que outras pessoas conseguem usar sem telefonar para você.

## REST

Endereços são **coisas** (substantivos), e os métodos são as ações.

| Pedido | Faz | Responde |
|---|---|---|
| `GET /robos` | lista | 200 |
| `GET /robos/7` | um | 200 ou 404 |
| `POST /robos` | cria | 201 e o endereço do novo |
| `PATCH /robos/7` | altera parte | 200 |
| `DELETE /robos/7` | apaga | 204 |
| `GET /equipes/2/robos?ordem=peso&pagina=3` | filtra | 200 |

Ruim: `POST /apagarRobo?id=7`. O verbo já está no método.

```javascript rodar
const robos = new Map([[1, { id: 1, nome: "Trovão", peso: 2900 }]]);
let proximo = 2;
function api(metodo, rota, corpo) {
  const [, colecao, id] = rota.split("/");
  if (colecao !== "robos") return [404, { erro: "rota desconhecida" }];
  if (!id) {
    if (metodo === "GET") return [200, [...robos.values()]];
    if (metodo === "POST") {
      const falhas = [];
      if (!corpo?.nome) falhas.push({ campo: "nome", motivo: "obrigatório" });
      if (!(corpo?.peso > 0 && corpo.peso <= 3000)) falhas.push({ campo: "peso", motivo: "de 1 a 3000 g" });
      if (falhas.length) return [422, { erro: "dados inválidos", falhas }];
      const r = { id: proximo++, nome: corpo.nome, peso: corpo.peso };
      robos.set(r.id, r);
      return [201, r];
    }
    return [405, { erro: "método não permitido" }];
  }
  if (!robos.has(+id)) return [404, { erro: "robô não encontrado" }];
  if (metodo === "GET") return [200, robos.get(+id)];
  if (metodo === "DELETE") { robos.delete(+id); return [204, null]; }
  return [405, { erro: "método não permitido" }];
}
for (const p of [["GET", "/robos/1"], ["POST", "/robos", { peso: 9000 }], ["POST", "/robos", { nome: "Pivete", peso: 480 }],
                 ["DELETE", "/robos/1"], ["GET", "/robos/1"], ["PUT", "/robos"]])
  console.log(p[0], p[1], "->", JSON.stringify(api(...p)));
```

Note a resposta de erro: diz **qual campo** e **por quê**. Quem usa a API agradece.

## JSON

Texto, objetos, listas, números, verdadeiro ou falso e nulo. Não tem data (use `"2026-12-28T14:00:00Z"`), nem comentários, nem vírgula sobrando. Números muito grandes perdem precisão no JavaScript: mande identificadores enormes como texto.

## Sessão e identidade

```passos Do login ao pedido seguinte
POST /entrar -> 200 + Set-Cookie: sessao=k3f9...; HttpOnly; Secure; SameSite=Lax
> O servidor sorteia um código e guarda "k3f9 é a Ana".
---
GET /minhas-notas   Cookie: sessao=k3f9...
> O navegador manda sozinho, em todo pedido àquele site.
---
servidor: k3f9 -> Ana -> as notas da Ana
> A identidade vem da sessão. Nunca de um "?usuario=ana" no endereço.
---
POST /sair -> a sessão é apagada no servidor
> O cookie roubado ontem já não vale nada.
```

## CORS

Uma página de `a.com` não pode ler respostas de `b.com`, a menos que `b.com` **permita**, com um cabeçalho. É o **navegador** que protege o usuário. Não é uma trava do servidor: um programa fora do navegador ignora o CORS. O erro mais buscado da web se resolve **no servidor**, dizendo quem pode.

## Paginação, limites e versões

- Nunca devolva tudo. `?limite=20&depois=1043`.
- Responda 429 a quem exagera, com `Retry-After`.
- Mudou o formato? `/v2/`, ou só **acrescente** campos, nunca retire.
- Documente com **OpenAPI**: vira página, testes e código cliente.

## Outras formas

- **GraphQL:** o cliente pede exatamente os campos que quer. Bom para telas variadas; mais difícil de guardar em cache e de limitar.
- **WebSocket:** conversa contínua nos dois sentidos. Chat, jogos.
- **Eventos do servidor (SSE):** só do servidor para a página. Mais simples; ideal para notificações.
- **gRPC:** binário e rápido, entre servidores.

?? Uma API responde sempre 200, com `{"sucesso": false}` quando há erro. Que problemas isso causa?
== Ferramentas, caches e monitoramento leem o código: acham que deu tudo certo. Um cache pode até guardar o erro.
== Quem usa precisa abrir o corpo para saber. Use os códigos do HTTP; eles já existem para isso.

? Qual é a forma mais adequada, em REST, de apagar o robô 7?
+ DELETE /robos/7
- GET /apagarRobo?id=7
- POST /robos/7/apagar/agora
- DELETE /apagar?robo=7
= O endereço nomeia a coisa, e o método diz a ação. Um GET nunca deve apagar nada.
? O que é CORS?
+ Uma regra do navegador sobre ler respostas de outro site
- Uma forma de cifrar senhas antes de enviar ao servidor
- Um tipo de banco de dados
- Um firewall do servidor
= Só o servidor de destino pode liberar, com cabeçalhos. Programas fora do navegador não são afetados.
? Ao criar um recurso com sucesso, a API deve responder
+ 201
- 204
- 302
- 500
= 201 Created, de preferência com o recurso e seu endereço.

# Rápido, seguro e para todos
> Desempenho, Segurança, HTML
Uma página bonita que demora 8 segundos no celular da maioria não existe para a maioria. Desempenho, segurança e acessibilidade não são acabamento: são parte do "funciona".

## Medir o que a pessoa sente

O Google resume em três medidas, as **Core Web Vitals**:

| Medida | Pergunta | Bom |
|---|---|---|
| LCP | quando aparece o principal? | até 2,5 s |
| INP | quanto demora para reagir ao toque? | até 200 ms |
| CLS | as coisas pulam de lugar? | até 0,1 |

Abra o **Lighthouse** (F12) e rode numa janela anônima, no modo celular.

## Onde está o peso

```passos Emagrecer uma página de 4 MB
4,0 MB: foto de 3 MB, JavaScript 700 KB, fontes 200 KB, resto 100 KB
> Comece pelo maior. Quase sempre, é uma imagem.
---
foto em AVIF, 1200 px: 3 MB -> 120 KB
> O celular não precisa de 6000 pixels.
---
JavaScript dividido por página: 700 -> 180 KB
> Cada tela baixa só o seu.
---
fontes: só os pesos usados, com font-display: swap: 200 -> 40 KB
> O texto aparece logo, com a letra do sistema.
---
0,44 MB
> Nove vezes menos, sem tirar nada da tela.
```

E mais: `loading="lazy"` em imagens fora da tela (nunca na principal), compressão Brotli, cache longo para arquivos com nome versionado e `defer` ou `type="module"` nos scripts.

JavaScript custa duas vezes: baixar **e** executar. Num celular simples, 1 MB pode levar segundos só para ser interpretado.

```javascript rodar
const naTela = (alturaItem, alturaTela, rolagem, total, folga = 3) => {
  const de = Math.max(0, Math.floor(rolagem / alturaItem) - folga);
  const ate = Math.min(total, Math.ceil((rolagem + alturaTela) / alturaItem) + folga);
  return [de, ate];
};
const [de, ate] = naTela(40, 800, 120000, 10000);
console.log(`lista de 10000 itens: desenha só do ${de} ao ${ate} (${ate - de} elementos)`);
```

É a **virtualização**: 10 mil linhas na lista, 26 no DOM.

## Segurança: o mínimo

- HTTPS em tudo.
- Escapar o que se mostra. `textContent`, e não `innerHTML`.
- **CSP:** diz de onde scripts podem vir. Um script injetado nem roda.
- Cookies com `HttpOnly`, `Secure` e `SameSite`.
- `rel="noopener"` e cuidado com o que vem de terceiros: cada script externo tem poder total sobre a página.
- Nenhuma chave secreta no JavaScript. **Tudo** o que vai ao navegador é público.

```javascript rodar
const escapar = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const linkSeguro = (u) => (/^https?:\/\//i.test(u) ? u : "#");
console.log(escapar(`<img src=x onerror="alert(1)">`));
console.log(linkSeguro("https://obr.org.br"), linkSeguro("javascript:roubar()"));
```

Escapar o texto não basta num link: `javascript:` executa ao clicar. Confira o começo do endereço.

## Para todos

Cerca de uma em cada seis pessoas no mundo tem alguma deficiência. E todos nós, às vezes, estamos no sol, com uma mão ocupada ou sem os óculos.

1. Tudo funciona **só com o teclado**? Solte o mouse e tente.
2. O foco é visível?
3. O contraste do texto é de pelo menos 4,5 para 1?
4. A informação não depende **só** da cor?
5. As imagens têm `alt`, e os campos, `label`?
6. Com zoom de 200%, nada some?
7. Quem pede menos movimento (`prefers-reduced-motion`) é atendido?

Você verá mais em Interação Humano-Computador. No Brasil, a Lei Brasileira de Inclusão exige sites acessíveis.

## Funcionar sem rede

Um **service worker** fica entre a página e a internet e pode responder do cache. Com ele e um arquivo de manifesto, o site vira um aplicativo instalável (PWA). O laboratório usa um: depois da primeira visita, abre até sem conexão.

?? O Lighthouse deu 98 no seu computador, e os usuários reclamam que está lento. Como pode?
== O teste rodou numa máquina boa e numa rede rápida. O usuário está num celular de entrada, no 4G do ônibus.
== Meça com usuários **reais** (os dados de campo do PageSpeed Insights) e teste com o processador limitado a um sexto, nas ferramentas do navegador.

? O que normalmente mais pesa em uma página lenta?
+ Imagens grandes demais
- O HTML
- Os títulos
- As cores do CSS
= Reduzir o tamanho e usar formatos modernos costuma ser o maior ganho com o menor esforço.
? Uma chave secreta de API colocada no JavaScript da página
+ pode ser lida por qualquer visitante
- fica protegida pelo HTTPS
- só aparece para administradores
- é escondida pelo navegador
= Tudo o que chega ao navegador é público. Segredos ficam no servidor.
? O que mede o CLS?
+ O quanto os elementos pulam de lugar durante o carregamento
- O tempo que o servidor leva para enviar o primeiro byte
- O número de cliques
- A velocidade do servidor
= Reservar o espaço de imagens e anúncios evita o problema.

# Projeto: um placar de torneio
> Arquitetura, JavaScript, HTML, CSS
Hora de juntar tudo num projeto pequeno e completo: um placar de sumô, que funciona no celular, sem biblioteca nenhuma. Copie os arquivos para uma pasta e abra no navegador.

## O desenho antes do código

Quem usa? O mesário, com o celular na mão, em pé, no barulho, olhando para a arena e não para a tela. Consequências: botões **grandes**, poucas opções, impossível perder os dados se a página recarregar, e um **desfazer** bem visível.

## A lógica, separada

```javascript rodar
// placar.js: não sabe nada de tela
const novo = (azul, vermelho) => ({ azul, vermelho, historico: [] });
const pontos = (p, lado) => p.historico.filter((h) => h === lado).length;
const vencedor = (p, meta = 2) => ["azul", "vermelho"].find((l) => pontos(p, l) >= meta) ?? null;
const pontuar = (p, lado) => (vencedor(p) ? p : { ...p, historico: [...p.historico, lado] });
const desfazer = (p) => ({ ...p, historico: p.historico.slice(0, -1) });

let p = novo("Trovão", "Pivete");
const mostrar = (oque) => console.log(oque.padEnd(18), `${pontos(p, "azul")} x ${pontos(p, "vermelho")}`, vencedor(p) ? `venceu ${p[vencedor(p)]}` : "");
p = pontuar(p, "azul"); mostrar("ponto azul");
p = pontuar(p, "vermelho"); mostrar("ponto vermelho");
p = desfazer(p); mostrar("desfazer");
p = pontuar(p, "azul"); mostrar("ponto azul");
p = pontuar(p, "vermelho"); mostrar("depois do fim");
```

Guardamos a **história**, e não o placar. O placar se calcula, e o desfazer sai de graça. É a mesma ideia de contas bancárias e do Git.

## A página

```html
<main>
  <h1>Placar</h1>
  <section class="lados" aria-live="polite">
    <button class="lado azul" data-lado="azul"><span class="nome"></span><strong></strong></button>
    <button class="lado vermelho" data-lado="vermelho"><span class="nome"></span><strong></strong></button>
  </section>
  <p id="aviso" role="status"></p>
  <button id="desfazer">Desfazer</button>
</main>
```

`aria-live` e `role="status"` fazem o leitor de tela anunciar as mudanças.

```css
.lados { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.lado { min-height: 45dvh; font-size: clamp(1.5rem, 6vw, 3rem); border-radius: 1rem; color: #fff; }
.azul { background: #0b4ea2; }
.vermelho { background: #a81c1c; }
.lado strong { display: block; font-size: 3em; }
.lado:focus-visible { outline: 4px solid #ffbf00; outline-offset: 3px; }
```

O nome aparece em cada lado: ninguém depende só da cor. A altura de `45dvh` faz cada botão ocupar quase metade da tela, e dá para acertar sem olhar.

## Ligar as pontas

```javascript
import { novo, pontos, vencedor, pontuar, desfazer } from "./placar.js";

const CHAVE = "placar-v1";
let p = JSON.parse(localStorage.getItem(CHAVE)) ?? novo("Trovão", "Pivete");

function mudar(novoEstado) {
  p = novoEstado;
  localStorage.setItem(CHAVE, JSON.stringify(p));
  desenhar();
}
function desenhar() {
  for (const botao of document.querySelectorAll("[data-lado]")) {
    const lado = botao.dataset.lado;
    botao.querySelector(".nome").textContent = p[lado];
    botao.querySelector("strong").textContent = pontos(p, lado);
  }
  const v = vencedor(p);
  document.querySelector("#aviso").textContent = v ? `Venceu ${p[v]}!` : "";
}
document.querySelector(".lados").addEventListener("click", (e) => {
  const b = e.target.closest("[data-lado]");
  if (b) mudar(pontuar(p, b.dataset.lado));
});
document.querySelector("#desfazer").addEventListener("click", () => mudar(desfazer(p)));
desenhar();
```

```passos O ciclo que se repete em qualquer aplicação
clique em "azul"
> Um evento.
---
pontuar(p, "azul") -> novo estado
> Uma função pura, já testada.
---
localStorage guarda
> Recarregou sem querer? Nada se perde.
---
desenhar()
> A tela inteira, a partir do estado. Fim. Espera o próximo evento.
```

React, Vue e Svelte são versões poderosas desse mesmo ciclo.

## Publicar

Um projeto que só existe no seu computador ensina metade. Ao publicar, você descobre o caminho errado de uma imagem, a letra que ficou pequena no celular do amigo, o botão que ninguém entendeu. Suba a pasta para um repositório e ligue o **GitHub Pages** ou o **Cloudflare Pages**: de graça, com HTTPS, em dois minutos. Mande o endereço a alguém e observe-o usando, calado.

## Para ir além

1. Editar os nomes dos robôs (com `textContent`, para não abrir um XSS).
2. Histórico de lutas e ranking.
3. Mostrar num telão, em outra aba, com `BroadcastChannel`.
4. Testes da lógica com Vitest.
5. Funcionar sem internet, com um service worker.

?? Por que guardar a lista de pontos na ordem, em vez de só "azul: 2, vermelho: 1"?
== A lista permite desfazer, mostrar a história da luta e, no futuro, tirar estatísticas. O placar se calcula dela, mas não dá para fazer o caminho contrário.
== Guardar eventos em vez de totais é uma escolha comum em sistemas financeiros e jogos.

? Qual a vantagem de separar a lógica do placar da tela?
+ Dá para testá-la sozinha e reaproveitá-la em outra interface
- O arquivo fica maior
- O navegador exige
- A página fica menor e passa a funcionar sem JavaScript
= Funções puras são fáceis de testar, e a tela pode mudar sem mexer nelas.
? Para que serve o localStorage no projeto?
+ Manter o placar se a página for recarregada
- Enviar o placar ao servidor
- Guardar senhas com segurança
- Acelerar o CSS
= Ele guarda texto no próprio navegador. Não é lugar para dados secretos.
? Por que mostrar o nome do robô, e não só a cor do lado?
+ Porque algumas pessoas não distinguem bem as cores
- Porque o CSS não aceita duas cores
- Para ocupar espaço
- Porque o HTML obriga
= Informação importante nunca deve depender apenas da cor.
