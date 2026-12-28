mercado: Jogos, cinema, arquitetura, medicina, impressão 3D e simulação vivem de computação gráfica. Com Three.js, dá para mostrar o seu trabalho em um link, o melhor portfólio que existe.
referencias:
- Eduardo Azevedo e Aura Conci. **Computação gráfica: teoria e prática**. Livro brasileiro, em dois volumes, com processamento de imagens.
- Steve Marschner e Peter Shirley. **Fundamentals of Computer Graphics**. O mais adotado no mundo.
- [Learn OpenGL](https://learnopengl.com/). Tutorial gratuito e muito completo sobre o pipeline (em inglês).
- [Ray Tracing in One Weekend](https://raytracing.github.io/). Gratuito: um traçador de raios em um fim de semana.
- [Documentação do Three.js](https://threejs.org/docs/), a biblioteca 3D usada neste laboratório.

# Pixels e imagens
> Imagens, Cores
Aproxime bem os olhos da tela, ou pingue uma gota d'água nela. A imagem some, e aparecem pontinhos vermelhos, verdes e azuis. Toda a beleza dos jogos e filmes cabe nesta ideia: uma **tabela de números** bem preenchida.

## O pixel

Uma imagem **matricial** é uma grade. Cada célula, um **pixel**, guarda uma cor. Em geral são três números de 0 a 255 (vermelho, verde e azul), com 8 bits cada: 16,7 milhões de cores. Um quarto número, o **alfa**, diz o quanto é opaco.

$ tamanho = largura × altura × bytes por pixel

```python rodar
for nome, l, a in [("ícone", 64, 64), ("Full HD", 1920, 1080), ("4K", 3840, 2160), ("foto de 48 MP", 8000, 6000)]:
    mb = l * a * 3 / 1e6
    print("%-14s %9d pixels  %6.1f MB sem comprimir" % (nome, l * a, mb))
print("vídeo Full HD, 60 quadros: %.0f MB por segundo" % (1920 * 1080 * 3 * 60 / 1e6))
```

Na memória, a grade é uma fila só. O pixel (x, y) está em `y × largura + x`. No processamento, a origem costuma ficar no canto de **cima**, com y crescendo para baixo. Metade dos desenhos de iniciantes sai de cabeça para baixo por isso.

## Desenhar é preencher

```javascript rodar
const L = 44, A = 13, tela = new Uint8Array(L * A);
const ponto = (x, y, v) => { if (x >= 0 && y >= 0 && x < L && y < A) tela[y * L + x] = v; };
for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
  if ((x - 11) ** 2 / 4 + (y - 6) ** 2 < 30) ponto(x, y, 3);          // círculo (os caracteres são altos)
  if (x > 25 && x < 41 && y > 2 && y < 10) ponto(x, y, 1 + ((x >> 1) + y) % 2);   // xadrez
}
for (let y = 0; y < A; y++) console.log([...tela.slice(y * L, y * L + L)].map((v) => " ░▒█"[v]).join("").trimEnd());
```

É assim, com muito mais pontos, que qualquer figura chega à tela.

## Matricial ou vetorial

- **Matricial** (PNG, JPEG): guarda pontos. Ótima para fotos. Ampliou, borra.
- **Vetorial** (SVG, fontes): guarda a **receita**: "um círculo aqui, com este raio". Amplia sem perder. Ótima para logotipos.

## Comprimir

```passos Quatro maneiras de guardar a mesma linha
branco branco branco branco branco preto preto branco
> 8 pixels, 24 bytes.
---
repetição: 5×branco, 2×preto, 1×branco
> Ótimo para desenhos, inútil para fotos. Sem perda.
---
previsão: guarde só a DIFERENÇA para o vizinho: +0 +0 +0 +0 −255 +0 +255
> Muitos zeros, que se espremem bem. É o que o PNG faz. Sem perda.
---
frequências: separe variações suaves e bruscas, e arredonde as bruscas
> É o JPEG. O olho quase não nota, e o arquivo cai para um décimo. COM perda.
---
salvou o JPEG dez vezes seguidas?
> Cada vez perde de novo. Guarde o original!
```

| Formato | Perda | Transparência | Use para |
|---|---|---|---|
| JPEG | sim | não | fotos |
| PNG | não | sim | telas, ícones |
| WebP, AVIF | as duas | sim | web moderna |
| SVG | vetorial | sim | logotipos, diagramas |

## Resolução e tamanho

Uma foto de 3000 pixels impressa a 300 pontos por polegada fica com 25 cm. A 72, com mais de 1 metro, e borrada de perto. "Resolução" só faz sentido junto com o tamanho e a **distância** de quem olha.

?? O logotipo da equipe está em JPEG de 200 × 200. Vão imprimir uma faixa de 3 metros. O que acontece e o que fazer?
== Cada pixel vira um quadrado de 1,5 cm, com sujeirinhas em volta das letras.
== Redesenhe em vetor (SVG). Uma vez pronto, serve do adesivo ao outdoor.

? Uma imagem de 1000 × 1000 pixels com 3 bytes por pixel ocupa, sem compressão,
+ 3 milhões de bytes
- 1 milhão de bytes
- 3 mil bytes
- 24 milhões de bytes
= São 1.000.000 de pixels vezes 3.
? Para um logotipo que será ampliado, o melhor formato é
+ vetorial, como SVG
- JPEG de baixa qualidade
- um print da tela
- PNG de 32 × 32
= O vetor guarda a forma, e não os pontos.
? Salvar várias vezes o mesmo arquivo em JPEG
+ piora a imagem a cada vez
- melhora a imagem
- não muda nada
- transforma em vetor
= A compressão descarta detalhes a cada gravação.

# Cor
> Cores, Imagens
A cor não está nas coisas. Está no seu cérebro. A luz tem comprimentos de onda; três tipos de sensor no olho respondem a ela; o cérebro inventa o "vermelho". A tela aproveita esse truque: com **três** luzes, engana o olho e mostra milhões de cores.

## Somar luz, somar tinta

- **RGB**, a mistura de **luzes** (aditiva). Vermelho + verde = amarelo. Tudo junto = branco. É a tela.
- **CMYK**, a mistura de **tintas** (subtrativa). Cada tinta *retira* uma luz. Tudo junto = quase preto. É a impressora.

É por isso que o verde vibrante da tela sai apagado no papel: a impressora não alcança aquela cor.

## Cores para pessoas

Ninguém pensa "quero 87, 160, 211". Pensa "um azul, mais claro, menos vivo". Para isso há o **HSL**: matiz (0 a 360 graus), saturação e luminosidade.

```javascript rodar
function hslParaRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}
const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
for (const [nome, h, s, l] of [["azul", 210, 1, 0.5], ["mais claro", 210, 1, 0.75], ["menos vivo", 210, 0.3, 0.5], ["oposto", 30, 1, 0.5]])
  console.log(nome.padEnd(11), hex(hslParaRgb(h, s, l)));
console.log("paleta de 5:", Array.from({ length: 5 }, (_, i) => hex(hslParaRgb(i * 72, 0.6, 0.5))).join(" "));
```

O HSL tem um defeito: amarelo e azul com a "mesma" luminosidade parecem muito diferentes. Espaços como **OKLCH**, já aceitos no CSS, corrigem isso e respeitam o olho.

## Cinza não é a média

O olho é muito mais sensível ao verde e quase não vê o brilho do azul:

$ brilho = 0,2126 R + 0,7152 G + 0,0722 B

## Gama: a armadilha

```passos Qual é o cinza do meio?
preto = 0, branco = 255. Meio = 128?
> Parece óbvio.
---
a tela emite, com 128, só uns 22% da luz do branco
> Os números guardados NÃO são proporcionais à luz.
---
por quê? O olho distingue bem os escuros. Gastamos mais números ali
> É a curva gama (perto de 2,2), do padrão sRGB. Um uso esperto dos 8 bits.
---
então, para MISTURAR luzes: converta para linear, faça a conta, converta de volta
> Vale para borrar, reduzir e iluminar.
---
sem isso: vermelho + verde dá um marrom sujo no meio do degradê
> Com isso, um amarelo limpo. Metade dos programas ainda erra.
```

```python rodar
def linear(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
def guardar(l): return round(255 * (12.92 * l if l <= 0.0031308 else 1.055 * l ** (1 / 2.4) - 0.055))
print("luz emitida pelo cinza 128: %.0f%% do branco" % (100 * linear(128)))
a, b = (255, 0, 0), (0, 255, 0)
print("meio errado:", tuple((x + y) // 2 for x, y in zip(a, b)))
print("meio certo: ", tuple(guardar((linear(x) + linear(y)) / 2) for x, y in zip(a, b)))
```

## Transparência

Sobrepor com alfa: $resultado = frente × α + fundo × (1 − α)$. A **ordem** importa: vidro azul sobre vermelho não é igual a vermelho sobre azul. Em 3D, objetos transparentes precisam ser desenhados do mais longe para o mais perto.

## Paletas

- Poucas cores: uma de base, uma de destaque, tons de cinza.
- Para dados: em ordem, use claro → escuro de **uma** cor. O arco-íris inventa fronteiras que não existem.
- Cerca de 8% dos homens confundem vermelho e verde. Varie também o **brilho**.

?? Você desenhou um gráfico com vermelho e verde de mesmo brilho. Como testar e consertar em um minuto?
== Converta para tons de cinza. Se as duas ficarem iguais, há problema.
== Escureça uma, clareie a outra, e ponha o nome ao lado da linha.

? Na mistura de luzes, vermelho com verde resulta em
+ amarelo
- marrom escuro
- azul
- preto
= É a mistura aditiva, usada nas telas.
? Por que o brilho percebido não é a média simples de R, G e B?
+ O olho é mais sensível ao verde do que ao azul
- Porque o verde usa mais bits
- Porque a tela não emite azul
- Porque a média é difícil de calcular
= Os pesos refletem a sensibilidade da visão humana.
? Antes de misturar duas cores guardadas em sRGB, o correto é
+ converter para valores lineares
- arredondar para 0 ou 255
- trocar para CMYK
- inverter as cores
= Os números guardados seguem a curva gama e não são proporcionais à luz.

# Processamento de imagens
> Processamento de imagens, Imagens
Filtros de foto, exames médicos, leitor de QR Code, câmera do robô. Todos pegam uma imagem e produzem outra, ou uma informação. As operações se dividem conforme **quantos pixels** cada resultado consulta.

## Pixel a pixel

Cada saída depende só do pixel correspondente. Clarear: somar. Contraste: multiplicar em torno do meio. **Limiar**: acima de T vira branco, abaixo vira preto.

E onde pôr o limiar? O **histograma** conta quantos pixels há de cada tom. Numa folha escrita, aparecem dois morros, tinta e papel, e o vale entre eles é o corte. O **método de Otsu** acha o vale sozinho:

```python rodar
import random
random.seed(5)
foto = []
for i in range(12):
    linha = []
    for j in range(36):
        tinta = (j - 9) ** 2 / 4 + (i - 6) ** 2 < 14 or (22 < j < 32 and 3 < i < 9)
        linha.append(min(255, max(0, (70 if tinta else 175) + random.randint(-35, 35))))
    foto.append(linha)
hist = [0] * 256
for l in foto:
    for v in l: hist[v] += 1
def otsu(h):
    total, soma = sum(h), sum(i * c for i, c in enumerate(h))
    melhor, corte, n0, s0 = -1, 0, 0, 0
    for t in range(256):
        n0 += h[t]; s0 += t * h[t]
        if n0 == 0 or n0 == total: continue
        m0, m1 = s0 / n0, (soma - s0) / (total - n0)
        entre = n0 * (total - n0) * (m0 - m1) ** 2      # quanto os dois grupos se separam
        if entre > melhor: melhor, corte = entre, t
    return corte
t = otsu(hist)
print("limiar encontrado:", t)
for l in foto: print("".join("█" if v <= t else "." for v in l))
```

## Vizinhança: filtros

A **convolução**: cada saída é uma soma ponderada dos vizinhos, com uma janelinha de pesos.

- **Borrar:** média dos vizinhos. A versão gaussiana dá mais peso ao centro.
- **Achar bordas** (Sobel): a diferença entre um lado e o outro.
- **Dar nitidez:** some à imagem a diferença entre ela e a sua versão borrada.

```passos Tirar um pontinho de sujeira
10 10 10
10 99 10
10 10 10
> Um pixel estragado no meio de uma região lisa.
---
média: (8×10 + 99) / 9 ≈ 20
> A sujeira se espalhou. Os vizinhos também vão mudar.
---
mediana: ordene 10 10 10 10 [10] 10 10 10 99 -> 10
> Sumiu, sem deixar rastro.
---
e nas bordas? 10 10 90 -> média 37, mediana 10
> A mediana preserva a quina; a média a transforma em rampa.
```

A mediana **não** é uma convolução, pois ordenar não é somar com pesos.

## Forma: morfologia

Em imagens de preto e branco:

- **Erosão:** tira uma casca. Some com pontinhos.
- **Dilatação:** engrossa. Fecha buraquinhos.
- **Abertura** (erosão e depois dilatação): limpa a sujeira e devolve o tamanho.

## Contar objetos

```python rodar
quadro = ["..##......#....", ".####....###...", "..##......#....", "...........#...", ".....##........", ".....###...####", "......#....####"]
def objetos(q):
    visto, achados = set(), []
    for i, l in enumerate(q):
        for j, c in enumerate(l):
            if c == "#" and (i, j) not in visto:
                pilha, pontos = [(i, j)], []
                visto.add((i, j))
                while pilha:                                    # preenchimento: busca em grafo
                    a, b = pilha.pop(); pontos.append((a, b))
                    for x, y in [(a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)]:
                        if 0 <= x < len(q) and 0 <= y < len(l) and q[x][y] == "#" and (x, y) not in visto:
                            visto.add((x, y)); pilha.append((x, y))
                achados.append(pontos)
    return achados
for n, p in enumerate(objetos(quadro), 1):
    print("objeto %d: área %2d, centro (%.1f, %.1f)%s" % (n, len(p), sum(a for a, b in p) / len(p), sum(b for a, b in p) / len(p), "  <- sujeira?" if len(p) < 3 else ""))
```

É a base de contar peças, células e moedas. O balde de tinta do seu editor faz o mesmo.

## Mudar o tamanho

Aumentar exige inventar pixels: copiar o mais próximo (quadriculado) ou **interpolar** (suave). Reduzir exige **borrar antes**. Sem isso, listras finas viram desenhos que não existiam, o **moiré**. É o serrilhado (*aliasing*), que volta na próxima aula.

## Uma receita para o robô

Borrar um pouco → converter para HSV (o matiz muda pouco com a sombra) → limiar por cor → abertura → contar regiões → pegar a maior → calcular o centro. Sete passos clássicos, dezenas de vezes por segundo num computador simples. Nem tudo precisa de rede neural.

?? O seguidor de linha com câmera funciona de manhã e falha à tarde. O limiar é fixo em 128. O que houve?
== A luz mudou, e o vale do histograma se deslocou.
== Calcule o limiar a cada quadro (Otsu), ou por região da imagem, para aguentar sombras.

? Para remover pixels isolados sem borrar as bordas, o melhor é
+ o filtro da mediana
- o filtro da média simples
- aumentar o brilho
- inverter as cores
= Valores extremos não influenciam a mediana.
? O que mostra o histograma de uma imagem?
+ Quantos pixels existem de cada tom
- A data da foto
- A posição de cada objeto
- As bordas da imagem
= Ele ajuda a escolher limiares e a corrigir o contraste.
? A convolução calcula cada pixel de saída a partir de
+ uma soma ponderada dos pixels vizinhos
- um sorteio
- o pixel oposto da imagem
- o tamanho do arquivo
= Mudando os pesos, o mesmo mecanismo borra, realça ou acha bordas.

# Desenhar linhas e triângulos
> Pipeline, Imagens
Sua cena tem formas perfeitas. A tela tem quadradinhos. Decidir **quais pixels acender** chama-se **rasterização**, e a sua placa de vídeo faz isso bilhões de vezes por segundo.

## A reta de Bresenham

Em 1962, Jack Bresenham, na IBM, desenhou retas só com somas de inteiros, porque multiplicar era caro. A ideia: ande uma coluna por vez e acumule o **erro**. Quando passar de meio pixel, suba.

```passos De (0,0) a (6,2): subir 2 em 6
x=0 y=0   erro 0
> Ideal: subir 1/3 a cada coluna. Não existe um terço de pixel.
---
x=1 y=0   erro 1/3
> Menos de meio: fica na mesma linha.
---
x=2 y=1   erro 2/3 -> passou de meio: sobe. Erro 2/3 − 1 = −1/3
> O erro guarda a dívida.
---
x=3 y=1   erro 0      x=4 y=1  erro 1/3
> O ciclo recomeça.
---
x=5 y=2   x=6 y=2   chegou
> Multiplique tudo por 6 e só há inteiros. Nenhuma fração, nenhuma multiplicação no laço.
```

```python rodar
def reta(x0, y0, x1, y1):
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    erro, pontos = dx + dy, []
    while True:
        pontos.append((x0, y0))
        if (x0, y0) == (x1, y1): return pontos
        e2 = 2 * erro
        if e2 >= dy: erro += dy; x0 += sx
        if e2 <= dx: erro += dx; y0 += sy
print(reta(0, 0, 6, 2))
tela = [["."] * 30 for i in range(11)]
for a in [(0, 0, 29, 10), (0, 10, 29, 0), (15, 0, 15, 10), (0, 5, 29, 5)]:
    for x, y in reta(*a): tela[y][x] = "#"
print("\n".join("".join(l) for l in tela))
```

## O triângulo

Todo objeto 3D vira triângulos. Por quê? Três pontos são sempre **planos**, nunca se cruzam, e qualquer forma pode ser cortada neles.

Um ponto está dentro se fica do mesmo lado das três arestas. O lado sai do **produto vetorial**:

$ lado(A, B, P) = (Bx − Ax)(Py − Ay) − (By − Ay)(Px − Ax)

E há um bônus. Divididos pela área total, esses três números são as **coordenadas baricêntricas**: quanto P pertence a cada vértice. Com elas se **interpola** qualquer coisa: cor, luz, textura, profundidade.

```javascript rodar
const L = 56, A = 17, P = [[4, 15], [28, 0], [52, 13]], luz = [0, 1, 0.35];
const lado = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const area = lado(P[0], P[1], P[2]);
for (let y = 0; y < A; y++) {
  let s = "";
  for (let x = 0; x < L; x++) {
    const p = [x, y], w = [lado(P[1], P[2], p) / area, lado(P[2], P[0], p) / area, lado(P[0], P[1], p) / area];
    s += w.every((v) => v >= 0) ? ".:-=+*#%@"[Math.round((w[0] * luz[0] + w[1] * luz[1] + w[2] * luz[2]) * 8)] : " ";
  }
  console.log(s.trimEnd());
}
```

O vértice de cima é claro, o da esquerda, escuro, e o meio se mistura sozinho. É um triângulo de placa de vídeo, em texto.

## Serrilhado

A borda inclinada vira escadinha, porque perguntamos só no **centro** do pixel. As curas:

- **Superamostragem:** pergunte em 4 ou 16 pontos por pixel e tire a média. Bonito e caro.
- **MSAA:** várias amostras só nas bordas. Um bom acordo.
- **FXAA, TAA:** disfarçam depois, borrando as bordas ou aproveitando os quadros anteriores.

```python rodar
def cobertura(x, y, n):
    """fração do pixel (x, y) abaixo da reta y = 0.4 x + 1"""
    return sum(1 for i in range(n) for j in range(n) if y + (j + 0.5) / n < 0.4 * (x + (i + 0.5) / n) + 1) / n ** 2
for n, nome in [(1, "1 amostra"), (4, "16 amostras")]:
    print(nome)
    for y in range(6, -1, -1): print("  ", "".join(" ░▒▓█"[int(round(cobertura(x, y, n) * 4))] for x in range(18)))
```

## Preencher polígonos

Para formas com muitos lados: em cada linha da tela, ache onde ela cruza as bordas e pinte entre os pares. Ímpar, dentro; par, fora. É também como se sabe se um clique caiu dentro de uma peça.

?? Por que os jogos têm "milhões de triângulos", e não quadrados ou polígonos quaisquer?
== Quatro pontos podem não estar no mesmo plano, e aí não se sabe onde fica o meio. Três sempre estão.
== Com uma forma só, a placa pode ter milhares de unidades simples fazendo a mesma conta ao mesmo tempo.

? O que é rasterização?
+ Decidir quais pixels representam uma forma
- Comprimir uma imagem
- Girar um objeto
- Comprimir a imagem antes de mandá-la à tela
= Transforma geometria exata em uma grade de pontos.
? As coordenadas baricêntricas servem para
+ interpolar valores entre os vértices do triângulo
- medir a distância exata entre a câmera e o triângulo
- comprimir texturas
- escolher a cor de fundo
= Elas dizem o quanto o ponto está perto de cada vértice.
? O serrilhado nas bordas pode ser reduzido
+ tirando várias amostras por pixel
- usando menos cores
- diminuindo a resolução
- trocando triângulos por quadrados
= A média das amostras cria tons intermediários na borda.

# Curvas
> Curvas, Modelos 3D
A letra que você está lendo, a lataria de um carro, o movimento suave de um botão. Todos usam a mesma matemática, criada nos anos 1960 em fábricas francesas de automóveis: as curvas de **Bézier**.

## Misturar pontos

Entre dois pontos, um valor t de 0 a 1 anda de um ao outro. É a **interpolação linear** (*lerp*):

$ L(t) = (1 − t) A + t B

Uma curva de Bézier é só isto, repetido:

```passos O algoritmo de De Casteljau, com t = 0,5
pontos de controle: A (0,0)   B (0,8)   C (8,8)   D (8,0)
> A curva começa em A e termina em D. B e C a puxam, como ímãs, sem encostar.
---
meio de AB = (0,4)   meio de BC = (4,8)   meio de CD = (8,4)
> Quatro viram três.
---
meio dos dois primeiros = (2,6)   meio dos dois últimos = (6,6)
> Três viram dois.
---
meio deles = (4,6)
> Dois viram UM: este ponto está na curva.
---
repita para t = 0; 0,1; 0,2; ... 1
> E a curva aparece. Só com lerp.
```

```python rodar
def lerp(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def bezier(pontos, t):
    while len(pontos) > 1: pontos = [lerp(a, b, t) for a, b in zip(pontos, pontos[1:])]
    return pontos[0]
P = [(2, 0), (2, 15), (42, 15), (42, 0)]
tela = [["."] * 45 for i in range(13)]
for i in range(200):
    x, y = bezier(P, i / 199); tela[12 - int(round(y))][int(round(x))] = "#"
print("\n".join("".join(l) for l in tela))
print("no meio:", bezier([(0, 0), (0, 8), (8, 8), (8, 0)], 0.5))
```

Propriedades que tornam a vida fácil: a curva sai de A **na direção** de B; fica sempre dentro do contorno dos pontos; e, para girar a curva inteira, basta girar os quatro pontos.

## Emendar

Uma cúbica só não desenha um rosto. Emendam-se várias. Para não haver quina, os pontos de controle dos dois lados da emenda devem estar **alinhados**. É aquela alça dupla do Inkscape e do Illustrator.

| Continuidade | Significa |
|---|---|
| C0 | as pontas se tocam |
| C1 | mesma direção e velocidade: sem quina |
| C2 | mesma curvatura: o reflexo não quebra |

Carros exigem C2 ou mais: o olho nota a emenda no **reflexo** da lataria.

## B-splines e NURBS

Na Bézier, mexer num ponto altera a curva toda. Na **B-spline**, só um trecho. As **NURBS** acrescentam pesos e conseguem círculos exatos. São o padrão dos programas de engenharia (CAD).

A **Catmull-Rom** passa **por** todos os pontos. É perfeita para o caminho de uma câmera ou de um robô:

```javascript rodar
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
const marcos = [[0, 0], [10, 8], [22, 2], [34, 9], [46, 4]], tela = Array.from({ length: 12 }, () => Array(48).fill(" "));
for (let i = 0; i < marcos.length - 1; i++) {
  const p = (k) => marcos[Math.max(0, Math.min(marcos.length - 1, i + k))];
  for (let t = 0; t < 1; t += 0.02) {
    const [x, y] = [0, 1].map((e) => cr(p(-1)[e], p(0)[e], p(1)[e], p(2)[e], t));
    const l = 10 - Math.round(y); if (tela[l]) tela[l][Math.round(x)] = "·";
  }
}
for (const [x, y] of marcos) tela[10 - y][x] = "O";
console.log(tela.map((l) => l.join("").trimEnd()).filter(Boolean).join("\n"));
```

## Curvas no tempo

Em animação, a curva descreve a **velocidade**. `cubic-bezier(0.2, 0, 0, 1)` no CSS: arranca rápido e freia suave. Movimento linear parece de máquina ruim, porque nada no mundo começa e para de repente.

## Superfícies

Uma grade de 4 × 4 pontos de controle dá um **retalho** de Bézier: faça as curvas numa direção e depois na outra. O famoso bule de Utah, mascote da área desde 1975, foi feito com 32 deles. No cinema, prefere-se a **subdivisão**: uma malha grossa que o computador arredonda, repetindo uma regra simples.

?? Uma peça feita no laboratório para impressão 3D tem um cilindro que saiu com facetas. As curvas do CAD não eram perfeitas?
== No CAD, sim. O STL só guarda triângulos, e a exportação aproximou a curva com poucos.
== Aumente o número de lados. Quando a faceta for menor que o que o bico imprime, ninguém a nota.

? O algoritmo de De Casteljau constrói a curva
+ repetindo interpolações lineares entre os pontos
- sorteando pontos próximos
- resolvendo uma equação do quinto grau
- copiando pixels
= A cada rodada há um ponto a menos, até restar o da curva.
? Uma curva de Bézier cúbica sempre passa
+ pelo primeiro e pelo último ponto de controle
- pelos dois pontos de controle do meio
- pelos dois do meio
- por nenhum deles
= Os do meio só puxam a curva.
? Para o caminho de uma câmera que deve passar por todos os marcos, usa-se
+ Catmull-Rom
- uma Bézier única com muitos pontos
- uma reta
- o método de Otsu
= Ela interpola os pontos dados, com movimento suave.

# Mover, girar, aumentar
> Transformações, Modelos 3D
Você gira uma peça no laboratório. Ela tem 5.000 pontos. O computador multiplicou cada um pela **mesma** tabela de 16 números. Essa tabela, a matriz, é o coração do 3D.

@matriz

## As três básicas

Mover soma. Aumentar multiplica. Girar mistura as coordenadas:

$ x′ = x·cos θ − y·sen θ     y′ = x·sen θ + y·cos θ

## O truque da coordenada a mais

Girar e aumentar são multiplicações de matriz 3 × 3. Mover, não: é uma soma. Para tratar tudo igual, acrescenta-se uma coordenada que vale 1. São as **coordenadas homogêneas**: (x, y, z, **1**), com matrizes 4 × 4. A última coluna guarda o deslocamento.

A recompensa: qualquer **sequência** de transformações vira **uma só** matriz. Multiplique as dez uma vez e aplique o resultado aos 5.000 pontos.

## A ordem importa

```passos Girar e mover não é igual a mover e girar
um robô na origem, olhando para a direita (→)
> Duas ações: girar 90 graus e andar 3 para a direita.
---
primeiro gira: na origem, olhando para cima (↑)
> Girou em torno de si.
---
depois anda 3 para a direita: em (3, 0), olhando para cima
> Um resultado.
---
agora ao contrário. Primeiro anda: está em (3, 0), olhando →
> Tudo normal até aqui.
---
depois gira 90° EM TORNO DA ORIGEM: em (0, 3), olhando para cima
> Foi parar em outro lugar! A rotação é sempre em torno da origem.
```

```python rodar
import math
def vezes(A, B): return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
def aplica(M, p):
    v = [p[0], p[1], 1]
    return tuple(round(sum(M[i][k] * v[k] for k in range(3)), 2) for i in range(2))
def mover(x, y): return [[1, 0, x], [0, 1, y], [0, 0, 1]]
def girar(g):
    c, s = math.cos(math.radians(g)), math.sin(math.radians(g))
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]]
origem = (0, 0)
print("gira, depois move:", aplica(vezes(mover(3, 0), girar(90)), origem))
print("move, depois gira:", aplica(vezes(girar(90), mover(3, 0)), origem))
def girar_em(cx, cy, g): return vezes(mover(cx, cy), vezes(girar(g), mover(-cx, -cy)))
print("girar (4,2) em torno de (3,2):", aplica(girar_em(3, 2, 90), (4, 2)))
```

Lê-se da direita para a esquerda: a que está **mais perto do ponto** age primeiro. E girar em torno de um ponto qualquer é levar até a origem, girar e trazer de volta.

## Hierarquia

O braço está preso ao ombro; a mão, ao braço. Cada peça guarda sua matriz **em relação à mãe**:

$ mundo da mão = ombro × braço × mão

Gire o ombro e tudo acompanha. É o **grafo de cena**, e é como seus robôs montados andam inteiros.

```python rodar
import math
def braco(angulos, comprimentos):
    x = y = soma = 0; pontos = [(0, 0)]
    for a, c in zip(angulos, comprimentos):
        soma += a                                       # herda o giro de todos os anteriores
        x += c * math.cos(math.radians(soma)); y += c * math.sin(math.radians(soma))
        pontos.append((round(x, 1), round(y, 1)))
    return pontos
print("parado:         ", braco([0, 0, 0], [10, 8, 4]))
print("gira o ombro 90:", braco([90, 0, 0], [10, 8, 4]))
print("dobra o cotovelo:", braco([90, -90, 0], [10, 8, 4]))
```

## Rotações em 3D

- **Ângulos de Euler:** giro, inclinação e rolagem. Intuitivos, com um defeito: em certas posições, dois eixos se alinham e perde-se um movimento. É a **trava de cardã** (*gimbal lock*), que preocupou até a missão Apollo 11.
- **Quatérnios:** quatro números, sem trava, e ótimos para girar suavemente entre duas posições. São o que Three.js, Unity e drones usam por dentro.

Você não precisa enxergar a quarta dimensão: basta saber usá-los.

## Normais, a pegadinha

Se você achata uma esfera, a direção "para fora" da superfície **não** se transforma como os pontos. Usa-se a transposta da inversa da matriz. Se a iluminação ficou estranha depois de esticar um objeto, é isto.

?? Você quer que a roda gire em torno do próprio eixo e também acompanhe o carro. Em que ordem ficam as matrizes?
== `carro × posição da roda no carro × giro da roda`. O giro age primeiro, com a roda ainda na origem.
== Trocar as duas últimas faria a roda orbitar em volta do carro, como uma lua.

? Para que servem as coordenadas homogêneas?
+ Representar também a translação como multiplicação de matriz
- Deixar as cores iguais
- Reduzir pela metade o número de pontos guardados em cada modelo
- Evitar o uso de ângulos
= Assim qualquer sequência de transformações vira uma matriz só.
? Em M = T × R aplicada a um ponto, acontece primeiro
+ a rotação R
- a translação T
- as duas ao mesmo tempo
- nenhuma
= A matriz mais próxima do ponto é aplicada antes.
? Os quatérnios são usados para rotações porque
+ evitam a trava de cardã e interpolam suavemente
- são mais fáceis de imaginar
- ocupam nove números
- só funcionam em 2D
= Por isso aparecem em motores de jogos e no controle de drones.

# Modelos 3D
> Modelos 3D, Curvas
Como guardar um robô inteiro em um arquivo? Não dá para guardar "todos os pontos". Guarda-se a **casca**, feita de triângulos, ou a **receita** de como construir a peça. Cada escolha tem um preço.

## Malhas

Uma **malha** tem uma lista de vértices e uma lista de faces, que apontam para eles.

```passos Um cubo em números
vértices: 8 pontos, de 0 (0,0,0) a 7 (1,1,1)
> Cada um guardado UMA vez.
---
cada face quadrada = 2 triângulos: 6 × 2 = 12 triângulos
> Tudo vira triângulo.
---
faces: (0,1,2) (0,2,3) ...  só os números dos vértices
> 12 × 3 = 36 índices, em vez de 36 pontos completos.
---
a ordem dos vértices diz qual lado é o de FORA
> Anti-horário visto de fora. Invertida, a face some ou fica preta.
---
conferência de Euler: V − A + F = 8 − 18 + 12 = 2
> Vale para toda casca fechada sem furos. Deu outro número? Há buraco ou alça.
```

```python rodar
V = [(x, y, z) for x in (0, 2) for y in (0, 2) for z in (0, 2)]
Q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
F = [t for a, b, c, d in Q for t in ((a, b, c), (a, c, d))]
def examinar(nome, F):
    arestas, volume = {}, 0
    for f in F:
        a, b, c = [V[i] for i in f]
        volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6
        for i in range(3):
            e = tuple(sorted((f[i], f[(i + 1) % 3]))); arestas[e] = arestas.get(e, 0) + 1
    furos = sum(1 for n in arestas.values() if n != 2)
    print("%-10s V-A+F = %d | arestas soltas: %d | volume %.1f" % (nome, len(V) - len(arestas) + len(F), furos, abs(volume)))
examinar("fechado", F)
examinar("sem 1 face", F[1:])
```

O volume saiu de somar pirâmides com ponta na origem: as partes de fora se cancelam. É assim que o laboratório calcula o **peso** da sua peça.

## Pronta para imprimir

Uma malha boa para impressão 3D é **fechada**: cada aresta pertence a exatamente duas faces. O fatiador precisa saber o que é dentro. Outros problemas: faces invertidas, partes que se atravessam, paredes finas demais.

## Formatos

| Formato | Guarda |
|---|---|
| STL | só triângulos, sem cor nem unidade |
| OBJ | malha, com materiais à parte |
| 3MF | malha, cores e unidades: o sucessor do STL |
| glTF | malhas, texturas e animação: o "JPEG do 3D" na web |
| STEP | superfícies exatas de engenharia |

"A peça saiu 25 vezes menor!" Alguém exportou em polegadas e abriu em milímetros. O STL não avisa.

## Outras formas de representar

- **CSG** (sólidos construtivos): some, subtraia e intersecte formas simples. Um dado = cubo ∩ esfera − bolinhas. É a ideia do Tinkercad e do nosso editor.
- **Superfícies exatas** (B-rep, NURBS): engenharia, com medidas perfeitas.
- **Voxels:** cubinhos, como no Minecraft e em tomografias.
- **Campos de distância:** uma função que diz a que distância está a superfície. União é um simples `min`!

```javascript rodar
const esfera = (r) => (x, y, z) => Math.hypot(x, y, z) - r;
const caixa = (a) => (x, y, z) => Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) - a;
const cilindro = (r) => (x, y) => Math.hypot(x, y) - r;
const uniao = (f, g) => (...p) => Math.min(f(...p), g(...p)), corta = (f, g) => (...p) => Math.max(f(...p), -g(...p));
const intersecao = (f, g) => (...p) => Math.max(f(...p), g(...p));
const peca = corta(intersecao(caixa(1), esfera(1.3)), cilindro(0.45));
for (let y = 1.2; y >= -1.2; y -= 0.2) {
  let l = ""; for (let x = -1.5; x <= 1.5; x += 0.1) l += peca(x, y, 0) < 0 ? "#" : "."; console.log(l);
}
let dentro = 0; const n = 40, passo = 3 / n;
for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++)
  if (peca(-1.5 + (i + 0.5) * passo, -1.5 + (j + 0.5) * passo, -1.5 + (k + 0.5) * passo) < 0) dentro++;
console.log("volume aproximado:", (dentro * passo ** 3).toFixed(2));
```

Três linhas descrevem um cubo arredondado com um furo. O corte acima é a vista de frente.

## Modelagem paramétrica

Em vez de desenhar uma engrenagem, **programe-a**: dentes, módulo, espessura. Precisa de outra com 24 dentes? Mude um número. É o que fazem o OpenSCAD e os geradores de peças do laboratório.

## Textura

Pintar cada tijolo com triângulos seria insano. Cola-se uma **imagem** na malha. Cada vértice ganha uma posição (u, v) na imagem, e as baricêntricas interpolam o resto. Planificar um personagem é como descascar uma laranja: sempre há costuras.

?? Uma peça aparece perfeita na tela, e o fatiador diz "malha aberta". Como pode?
== A tela só pinta triângulos; não se importa com um furo de um triângulo minúsculo. O fatiador precisa de dentro e fora.
== Procure arestas que pertencem a uma só face. Muitos programas fecham esses furos sozinhos.

? Uma malha guarda vértices e faces separados para
+ não repetir os pontos usados por várias faces
- esconder a forma do objeto
- permitir apenas cubos
- aumentar o tamanho do arquivo
= Cada face guarda só os números dos vértices.
? Uma malha é adequada à impressão 3D quando
+ é fechada, com cada aresta em exatamente duas faces
- tem muitas cores
- tem todas as faces pintadas com a mesmíssima textura
- está aberta por baixo
= Só assim se sabe o que é dentro e o que é fora.
? A técnica CSG consiste em
+ combinar sólidos simples com união, subtração e interseção
- esculpir uma malha à mão livre, puxando os vértices um a um
- fotografar o objeto
- comprimir texturas
= É a forma de modelar de editores como o Tinkercad.

# Do 3D para a tela
> Pipeline, Transformações, Renderização
Um mundo com três dimensões precisa caber num retângulo. A cada quadro, sessenta vezes por segundo, os pontos percorrem uma linha de montagem: o **pipeline** gráfico.

## A linha de montagem

```passos A viagem de um vértice
modelo: (1, 0, 0)    em relação ao centro da peça
> Como ela foi desenhada.
---
× matriz do mundo -> (6, 0, −10)
> Agora, posicionada na cena.
---
× matriz da câmera -> (1, −2, −10)
> Vista por quem olha. A câmera fica na origem. Mover a câmera é mover o MUNDO ao contrário.
---
× matriz de projeção, ÷ profundidade -> (0,1 ; −0,2)
> Dez vezes mais longe, dez vezes menor. É ESTA divisão que cria a perspectiva.
---
tela -> pixel (1056, 648)
> Daqui em diante, triângulos 2D: rasterizar, testar profundidade, colorir.
```

## Perspectiva

$ x na tela = x ÷ z     y na tela = y ÷ z

Os pintores do Renascimento descobriram isso com barbantes. A **ortográfica** não divide: paralelas continuam paralelas, e as medidas são reais. Desenho técnico usa a segunda, e jogos, a primeira.

```python rodar
import math
def cubo(): return [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
def girar(p, a, b):
    x, y, z = p
    x, z = x * math.cos(a) + z * math.sin(a), -x * math.sin(a) + z * math.cos(a)
    y, z = y * math.cos(b) - z * math.sin(b), y * math.sin(b) + z * math.cos(b)
    return x, y, z
def desenhar(perspectiva, L=46, A=17):
    tela, pts = [[" "] * L for i in range(A)], []
    for p in cubo():
        x, y, z = girar(p, 0.6, 0.45)
        d = z + 3.6 if perspectiva else 3.6                     # distância até a câmera
        pts.append((L / 2 + x / d * 34, A / 2 - y / d * 15))
    for i in range(8):
        for j in range(i):
            if bin(i ^ j).count("1") == 1:                      # vértices vizinhos
                for t in range(60):
                    x = pts[i][0] + (pts[j][0] - pts[i][0]) * t / 59; y = pts[i][1] + (pts[j][1] - pts[i][1]) * t / 59
                    if 0 <= int(y) < A and 0 <= int(x) < L: tela[int(y)][int(x)] = "*"
    return "\n".join("".join(l) for l in tela)
print("perspectiva"); print(desenhar(True))
print("ortográfica"); print(desenhar(False))
```

## Quem está na frente?

A solução ingênua: desenhar do fundo para a frente, como um pintor. Falha quando os objetos se cruzam. A usada por todas as placas: o **z-buffer**. Cada pixel guarda a **profundidade** do que já foi pintado. O novo está mais perto? Pinta e atualiza. Senão, descarta.

```passos O z-buffer em um pixel
cor: fundo   z: infinito
> No começo do quadro, tudo vazio.
---
chega o triângulo VERDE, z = 8:  8 < ∞  -> cor verde, z = 8
> Mais perto. Pinta.
---
chega o VERMELHO, z = 5:  5 < 8  -> cor vermelha, z = 5
> Na frente do verde.
---
chega o AZUL, z = 6:  6 < 5? não -> descartado
> Está atrás. Nem se calcula a cor.
---
a ordem de chegada não importou
> Simples, e feito em paralelo para milhões de pixels.
```

Quando duas faces ficam no **mesmo** lugar, a precisão não basta para decidir, e a imagem pisca. É o *z-fighting*. Afaste uma delas um pouquinho, ou aproxime os planos de corte da câmera.

## Shaders

Duas etapas são programáveis, em linguagens próprias (GLSL, WGSL):

- **De vértice:** onde fica este ponto? Roda uma vez por vértice.
- **De fragmento:** de que cor é este pixel? Roda **milhões** de vezes por quadro.

```glsl
// de fragmento: um brilho que depende do ângulo
varying vec3 normal;
uniform vec3 luz;
void main() {
  float claro = max(dot(normalize(normal), normalize(luz)), 0.0);
  gl_FragColor = vec4(vec3(0.1, 0.5, 0.9) * (0.2 + 0.8 * claro), 1.0);
}
```

Cada pixel é calculado sem saber dos outros. É isso que permite milhares de núcleos trabalhando juntos.

## Manter 60 quadros

São 16,6 milésimos de segundo para tudo.

- **Descartar cedo:** o que está fora da câmera, as costas dos objetos, o que está escondido.
- **Juntar pedidos:** cada chamada de desenho custa. Mil parafusos iguais? **Instâncias**: um pedido, mil posições.
- **Nível de detalhe:** longe, uma versão mais simples.
- **Desenhar só quando muda.** O editor deste laboratório para de desenhar se nada se mexe, e a bateria agradece.

?? A cena está lenta. Você diminui a janela pela metade, e ela fica rápida. O que isso indica?
== O gargalo está nos **pixels** (shader de fragmento, sombras, transparências), e não nos triângulos.
== Se a janela menor não ajudasse, a suspeita seria outra: muitos vértices, ou muitas chamadas de desenho feitas pelo processador.

? O que produz o efeito de perspectiva?
+ A divisão das coordenadas pela profundidade
- A soma de uma cor de fundo
- O uso de triângulos menores
- A troca do eixo x pelo y
= O que está mais longe é dividido por um número maior e aparece menor.
? O z-buffer guarda, para cada pixel,
+ a profundidade do objeto mais próximo já desenhado
- a cor anterior
- a cor média de todos os objetos já desenhados
- a hora do quadro
= Um novo fragmento só é pintado se estiver mais perto.
? O shader de fragmento calcula
+ a cor de cada pixel coberto
- a posição da câmera
- o tamanho do arquivo
- a ordem dos objetos
= Ele roda muitas vezes por quadro, em paralelo.

# Luz e materiais
> Iluminação, Renderização, Cores
Um círculo e uma esfera têm o mesmo contorno. O que faz você ver a bola é o **sombreado**. A luz conta ao cérebro a forma, o material e até a hora do dia.

@luz

## A direção da superfície

A **normal** é um vetor que aponta para fora da superfície. Quase toda a iluminação depende do ângulo entre ela e a luz, dado pelo **produto escalar**.

## O modelo de Phong

De 1975, simples e ainda útil. Soma três partes:

```passos Uma bola de plástico, camada por camada
ambiente: um tom fixo
> A luz que rebate por todo lado. Só isso, e parece um disco.
---
+ difusa: max(0, normal · luz)
> De frente para a luz, claro; de lado, escuro. Lei de Lambert. Agora é uma BOLA.
---
+ especular: (reflexo · olhar) elevado ao brilho
> A manchinha branca. Ela se move quando VOCÊ se move.
---
brilho 5: mancha larga, parece borracha.    brilho 200: ponto forte, parece vidro
> O tamanho da mancha diz ao cérebro qual é o material.
```

```javascript rodar
const L = 60, A = 27, R = 12.5, n3 = (v) => { const t = Math.hypot(...v); return v.map((x) => x / t); };
const pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], luz = n3([-0.6, 0.7, 0.8]);
for (let j = 0; j < A; j++) {
  let s = "";
  for (let i = 0; i < L; i++) {
    const x = (i - L / 2) / 2.1 / R, y = (A / 2 - j) / R, r2 = x * x + y * y;
    if (r2 > 1) { s += " "; continue; }
    const n = [x, y, Math.sqrt(1 - r2)], d = Math.max(0, pt(n, luz));
    const reflexo = n.map((v, k) => 2 * pt(n, luz) * v - luz[k]);
    const claro = 0.08 + 0.68 * d + 0.5 * Math.max(0, reflexo[2]) ** 24;
    s += " .:-=+*#%@"[Math.min(9, 1 + Math.floor(claro * 8.5))];
  }
  console.log(s.trimEnd());
}
```

Quatro multiplicações e uma potência, por pixel, e o texto virou volume.

## Faces planas ou lisas

Com uma normal por **triângulo**, veem-se as facetas. Interpolando as normais dos vértices, a superfície parece lisa, com os mesmos triângulos. O contorno entrega o truque: continua cheio de quinas.

Os **mapas de normais** vão além: uma imagem guarda pequenos desvios da normal, e uma parede lisa ganha rejunte e arranhões, sem um triângulo a mais.

## Materiais físicos

O padrão atual é o **PBR** (renderização baseada em física). Em vez de números mágicos, propriedades do mundo:

- **Cor base.**
- **Rugosidade:** 0 é espelho, 1 é giz.
- **Metalicidade:** metais refletem a **própria** cor; plásticos refletem branco.

E uma regra: nunca devolver mais luz do que chegou. O efeito **Fresnel** faz tudo refletir mais visto de raspão, como o lago ao pôr do sol. Um material assim fica bom em qualquer iluminação.

## Sombras

Pergunta: a luz **vê** este ponto? O **mapa de sombras** desenha a cena do ponto de vista da luz, guardando só as profundidades. Depois, cada pixel confere: há algo mais perto da luz do que eu? Então estou na sombra.

A sombra ancora os objetos no chão. Sem ela, tudo flutua.

```python rodar
altura = [0, 0, 0, 3, 3, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0]
def sombras(inclinacao):
    """a luz vem da esquerda, descendo 'inclinacao' a cada casa"""
    raio, r = 0, []
    for h in altura:
        raio = max(0, raio - inclinacao)
        r.append("." if h >= raio else "▒"); raio = max(raio, h)
    return "".join(r)
print("prédios:   ", "".join(str(h) if h else "_" for h in altura))
for nome, i in [("meio-dia", 5), ("tarde", 1), ("pôr do sol", 0.5)]: print("%-11s %s" % (nome, sombras(i)))
```

## Iluminar bem

A receita de estúdio, com três luzes: **principal** (forte, de lado), **preenchimento** (fraca, do outro) e **contorno** (por trás, separa do fundo). Uma só luz junto da câmera achata tudo. É a foto com flash.

E o **mapa de ambiente**: uma foto em 360 graus ilumina a cena. É o que mais melhora um metal, porque metal é feito de reflexos.

?? No seu projeto em Three.js, tudo aparece preto. Que três coisas você conferiria?
== Há luz na cena? `MeshStandardMaterial` sem luz fica preto.
== As normais existem e apontam para fora? A câmera não está dentro do objeto? Teste com `MeshNormalMaterial`, que não depende de luz.

? A iluminação difusa depende
+ do ângulo entre a normal e a direção da luz
- da posição de quem olha
- do tamanho do arquivo
- do número de quadros por segundo
= Quanto mais de frente a luz bate, mais clara fica a superfície.
? A mancha de brilho especular
+ muda de lugar conforme o observador se move
- é igual vista de qualquer posição
- só existe em objetos quadrados
- depende apenas da cor base
= Ela é um reflexo, e reflexos dependem do olhar.
? Em materiais PBR, a rugosidade controla
+ o quanto os reflexos ficam espalhados
- o peso do objeto
- o número de triângulos
- a transparência
= Baixa, parece espelho; alta, parece giz.

# Seguir os raios de luz
> Renderização, Iluminação
O pipeline pergunta: "este triângulo cobre quais pixels?". O **traçado de raios** inverte: "este pixel enxerga o quê?". Solte um raio do olho, através de cada pixel, e veja onde bate. Reflexos, sombras e vidros surgem quase sozinhos.

## A conta

Um raio: $P(t) = O + t·D$. Uma esfera: $|P − C|² = r²$. Substitua, e aparece uma equação do **segundo grau** em t. Sim, Bhaskara!

- Δ < 0: não acertou.
- Δ > 0: entrou e saiu. Vale o menor t positivo.

```passos A vida de um raio
sai do olho, passa pelo pixel, bate na esfera em t = 4,2
> O ponto visível deste pixel.
---
do ponto, um raio até a LUZ: bateu em algo antes?
> Se bateu, sombra. Sem mapa, sem truque.
---
espelho? um raio REFLETIDO: d − 2(d·n)n, e recomeça
> A cor que ele trouxer entra na conta. É recursão.
---
vidro? mais um, desviado pela refração (lei de Snell)
> Por isso o canudo parece quebrado no copo.
---
pare depois de alguns saltos
> Cada um traz menos luz. Dois espelhos frente a frente não teriam fim.
```

```javascript rodar
const soma = (a, b, k = 1) => a.map((v, i) => v + k * b[i]), pt = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const uni = (a) => a.map((v) => v / Math.sqrt(pt(a, a)));
const esferas = [{ c: [-1.5, 0, 6], r: 1.4, cor: 0.55, esp: 0.15 }, { c: [1.7, 0.1, 5.2], r: 1.3, cor: 0.35, esp: 0.65 }, { c: [0.1, -0.85, 3.9], r: 0.5, cor: 0.95, esp: 0 }];
const luz = uni([-0.6, 0.9, -0.7]);
function bate(o, d) {
  let perto = null;
  for (const e of esferas) {
    const oc = soma(o, e.c, -1), b = pt(oc, d), delta = b * b - pt(oc, oc) + e.r * e.r;
    if (delta < 0) continue;
    const t = -b - Math.sqrt(delta);
    if (t > 1e-3 && (!perto || t < perto.t)) perto = { t, e };
  }
  const chao = (-1.4 - o[1]) / d[1];
  if (chao > 1e-3 && (!perto || chao < perto.t)) perto = { t: chao, e: null };
  return perto;
}
function cor(o, d, saltos) {
  const h = bate(o, d);
  if (!h) return 0.12 + 0.25 * Math.max(0, d[1]);
  const p = soma(o, d, h.t), n = h.e ? uni(soma(p, h.e.c, -1)) : [0, 1, 0];
  const base = h.e ? h.e.cor : (Math.floor(p[0]) + Math.floor(p[2])) & 1 ? 0.75 : 0.3;
  const sombra = bate(soma(p, n, 0.01), luz);
  let c = base * (0.15 + (sombra ? 0 : 0.85 * Math.max(0, pt(n, luz))));
  if (h.e?.esp && saltos) c = c * (1 - h.e.esp) + h.e.esp * cor(soma(p, n, 0.01), soma(d, n, -2 * pt(d, n)), saltos - 1);
  return c;
}
const L = 76, A = 30;
for (let j = 0; j < A; j++) {
  let s = "";
  for (let i = 0; i < L; i++) s += " .:-=+*#%@"[Math.min(9, Math.floor(cor([0, 0.4, 0], uni([(i - L / 2) / 40, (A / 2 - j) / 20 - 0.08, 1]), 3) * 12))];
  console.log(s);
}
```

Três esferas, chão xadrez, sombra e reflexos. Olhe a esfera da direita: ela é um espelho e mostra o xadrez.

## O preço

Cada raio testa todos os objetos? Com um milhão de triângulos, impossível. Uma árvore de caixas, a **BVH**, resolve: não bateu na caixa grande, ignore tudo o que há dentro. De n testes para uns log n. Estruturas de Dados, de novo.

## A luz completa

No mundo, a luz rebate por toda parte: a parede vermelha tinge a cadeira branca. A **equação de renderização** (Kajiya, 1986) descreve isso, e ninguém a resolve exatamente. Usa-se o acaso: o **traçado de caminhos** solta centenas de raios por pixel, em direções sorteadas, e tira a média. É o método de Monte Carlo. Poucos raios, imagem granulada; e para cortar o ruído à **metade** são precisos **quatro** vezes mais.

Um quadro de filme pode levar horas. São 24 por segundo de filme, em milhares de máquinas.

## Em tempo real

Desde 2018, placas de vídeo têm circuitos para isso (RTX e similares). Os jogos misturam: rasterização para o grosso, raios para reflexos e sombras, com poucos raios por pixel, e uma rede neural limpa o ruído.

| | Rasterização | Traçado de raios |
|---|---|---|
| Pergunta | este triângulo cobre que pixels? | este pixel vê o quê? |
| Velocidade | altíssima | depende do número de raios |
| Reflexos e sombras | truques | naturais |
| Uso | jogos, editores | cinema, e parte dos jogos |

?? Uma imagem com 100 raios por pixel ficou granulada. Quantos raios para reduzir o grão à metade? E a um décimo?
== O ruído cai com a raiz do número: 400 raios para a metade, 10.000 para um décimo.
== Por isso, limpar o ruído com um bom filtro costuma compensar mais do que esperar.

? No traçado de raios, para saber se um ponto está na sombra,
+ lança-se um raio dele até a luz
- consulta-se uma tabela de cores
- mede-se o tamanho do pixel
- usa-se o z-buffer
= Se algo bloqueia o raio, a luz não chega ali.
? A estrutura BVH serve para
+ evitar testar o raio contra todos os objetos
- guardar as cores da cena
- aumentar o número de reflexos
- comprimir o vídeo
= Se o raio não toca a caixa, tudo o que está dentro é descartado.
? Para reduzir à metade o ruído do traçado de caminhos, é preciso
+ quatro vezes mais raios
- o dobro de raios
- metade dos raios
- usar dez vezes mais raios
= O erro diminui com a raiz quadrada do número de amostras.

# Sombras, texturas e materiais @12
Tire a sombra de um personagem e ele parece flutuar. Tire a textura da parede e ela vira plástico. Nenhum dos dois muda a **forma**. São truques baratos que enganam o olho, e o olho agradece.

## Textura: um papel de presente

Cada vértice ganha uma coordenada (u, v), de 0 a 1, que diz de onde da imagem vem a cor. Para os pontos do meio do triângulo, a GPU **interpola**.

Como a imagem raramente cai certinho nos pixels, é preciso **filtrar**:

- **vizinho mais próximo:** pega o pixel mais perto. Fica quadriculado; ótimo para jogos em estilo pixel.
- **bilinear:** mistura os quatro vizinhos. Fica suave.

De longe, vários pixels da textura cabem em um da tela, e o piso xadrez cintila. A solução é o **mipmap**: guardar a imagem pronta em metade, um quarto, um oitavo do tamanho... Ocupa só **um terço** a mais.

```python rodar
tex = [[0, 9], [9, 0]]
def bilinear(u, v):
    x, y = min(max(u * 2 - 0.5, 0), 1), min(max(v * 2 - 0.5, 0), 1)
    cima = tex[0][0] * (1 - x) + tex[0][1] * x
    baixo = tex[1][0] * (1 - x) + tex[1][1] * x
    return cima * (1 - y) + baixo * y
tons = " .:-=+*#%@"
print("vizinho mais próximo        bilinear")
for l in range(8):
    v = (l + 0.5) / 8
    a = "".join(tons[tex[int(v * 2)][int((c + 0.5) / 20 * 2)]] for c in range(20))
    b = "".join(tons[int(bilinear((c + 0.5) / 20, v))] for c in range(20))
    print(a + "        " + b)
```

## Mapa de normais

Um muro de tijolos com relevo teria milhões de triângulos. Em vez disso, uma textura guarda **para onde cada ponto aponta**. A luz reage como se houvesse relevo, e o muro continua com dois triângulos. Olhando de lado, na borda, o truque aparece.

## Sombra: a visão da lâmpada

O **mapa de sombras** desenha a cena duas vezes. Primeiro, do ponto de vista da **luz**, guardando só a distância do que ela vê. Depois, da câmera: para cada ponto, compare a sua distância até a luz com a guardada. É maior? Algo está na frente: sombra.

```python rodar
altura = [0, 0, 0, 4, 4, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0]       # luz vindo da esquerda, descendo 1 a cada 2 colunas
topo, linha = -9, ""
for x, h in enumerate(altura):
    topo -= 0.5
    linha += "S" if h < topo else "."
    topo = max(topo, h)
print("altura:", "".join(str(h) for h in altura))
print("sombra:", linha)
```

Dois defeitos conhecidos: sombra serrilhada, quando o mapa é pequeno, e listras na superfície iluminada, porque ela faz sombra em si mesma por arredondamento. Um pequeno deslocamento resolve o segundo.

## Materiais de verdade

Hoje se usa o **PBR** (*physically based rendering*). Em vez de inventar brilhos, descreve-se o material:

```ligar O parâmetro e o que ele controla
cor base = a cor sem luz nem sombra
rugosidade = se o reflexo é espelho ou borrão
metalicidade = se o reflexo tem a cor do material
oclusão = o escurinho dos cantos
```

Uma regra física orienta tudo: a superfície não pode devolver **mais luz** do que recebeu.

```classificar Resolve com geometria ou com textura?
Geometria: a silhueta de uma engrenagem; o furo por onde passa um eixo; a mão que segura um objeto
Textura: os veios da madeira; os arranhões do metal; a costura da camiseta
```

?? O jogo ficou lindo e caiu para 15 quadros por segundo. Há 40 luzes, cada uma com sombra. O que você propõe?
== Cada luz com sombra redesenha a cena inteira. Deixe sombra só nas duas ou três mais importantes.
== Para o que não se mexe, calcule antes e guarde em uma textura (*lightmap*). É de graça na hora do jogo.

? As coordenadas (u, v) de um vértice indicam
+ o ponto da textura que corresponde a ele
- a sua posição na tela
- a direção da luz
- a velocidade
= Os pontos do meio são interpolados.
? O mapa de normais cria a impressão de relevo ao
+ mudar a direção usada no cálculo da luz
- acrescentar triângulos
- aumentar a textura
- mover a câmera
= A geometria continua a mesma.
? No mapa de sombras, um ponto está na sombra quando
+ há algo mais perto da luz naquela direção
- está longe da câmera
- a sua cor é escura
- não tem textura
= Compara-se a distância com a que a luz registrou.

# Animação: dar vida ao movimento @13
Uma bola que vai de A até B em velocidade constante parece um objeto empurrado por um robô. A mesma bola que acelera, amassa no chão e desacelera parece **viva**. A matemática da diferença cabe em uma linha.

## Quadros-chave

O animador marca as posições importantes, e o computador preenche o meio. A **interpolação linear**:

$ p = a + (b − a) × t, com t de 0 a 1

Para dar vida, não mexa em p: mexa em **t**, com uma função de suavização:

```python rodar
import math
funcoes = [("linear", lambda t: t),
           ("começa devagar", lambda t: t * t),
           ("suave nas pontas", lambda t: t * t * (3 - 2 * t)),
           ("passa e volta", lambda t: 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2)]
for nome, f in funcoes:
    linha = [" "] * 48
    for q in range(11): linha[int(f(q / 10) * 40)] = "o"
    print(nome + " " * (18 - len(nome)) + "|" + "".join(linha))
```

Cada "o" é um quadro. Onde estão juntos, o movimento é lento; onde estão longe, rápido. É assim que os animadores planejam no papel desde os anos 1930.

## Os princípios

Os desenhistas da Disney listaram doze princípios. Alguns que valem até para um botão:

```ligar O princípio e um exemplo
antecipação = agachar antes de pular
amassar e esticar = a bola achata ao bater
continuação = o cabelo para depois do corpo
aceleração e freio = nada começa em velocidade máxima
arco = a mão descreve uma curva, e não uma reta
```

## Girar sem travar

Interpolar três ângulos (guinada, arfagem, rolagem) dá caminhos estranhos, e em certas posições dois eixos coincidem e se perde um movimento: o **travamento do cardan**. Os programas usam **quatérnios**, quatro números que representam uma rotação, com a interpolação esférica (*slerp*), que gira pelo caminho mais curto, em velocidade constante.

## Esqueleto

Um personagem é uma malha presa a **ossos**. Cada vértice segue um ou mais, com pesos: no cotovelo, metade do braço, metade do antebraço.

- **Cinemática direta:** dou os ângulos, obtenho a mão.
- **Cinemática inversa:** digo onde a mão deve estar, e o programa acha os ângulos. É o que faz o pé encostar na escada, e é **igual** ao braço de um robô:

```python rodar
import math
def braco(x, y, a=3, b=2):
    d2 = x * x + y * y
    c = (d2 - a * a - b * b) / (2 * a * b)
    if abs(c) > 1: return None
    cotovelo = math.acos(c)
    ombro = math.atan2(y, x) - math.atan2(b * math.sin(cotovelo), a + b * math.cos(cotovelo))
    return ombro, cotovelo
for alvo in [(4, 1), (0, 3), (6, 0)]:
    r = braco(*alvo)
    if not r: print(alvo, "fora do alcance"); continue
    o, c = r
    mao = (3 * math.cos(o) + 2 * math.cos(o + c), 3 * math.sin(o) + 2 * math.sin(o + c))
    print(alvo, "ombro %.0f°, cotovelo %.0f° -> mão em (%.2f, %.2f)" % (math.degrees(o), math.degrees(c), mao[0], mao[1]))
```

## Física e partículas

Fumaça, faísca e chuva não se animam uma a uma. Cada partícula nasce com posição, velocidade e prazo de vida, e a cada quadro soma-se a gravidade. Mil regras simples viram fogo.

```classificar Que técnica combina?
Quadros-chave: o aceno do personagem; o menu que desliza
Simulação: a pilha de caixas que cai; a bandeira ao vento
Captura de movimento: um lutador com gestos de atleta; as expressões de uma atriz
```

## Independente da máquina

Multiplique sempre pelo tempo do quadro: `x += velocidade * dt`. Sem o `dt`, o personagem corre o dobro em um monitor de 120 Hz. Já aconteceu em jogos famosos.

?? Uma janela leva 1,2 segundo para abrir, com uma animação caprichada. Na demonstração, foi elogiada; um mês depois, os usuários reclamam. Por quê?
== Ela é vista cinquenta vezes por dia: um minuto olhando a mesma coisa.
== Em interfaces, fique entre 0,15 e 0,3 segundo, e respeite quem pediu ao sistema **menos movimento**.

? Para que um movimento comece e termine devagar, altera-se
+ o parâmetro de tempo, com uma função de suavização
- a cor do objeto
- o número de vértices
- a resolução da tela
= A interpolação continua a mesma, com outro t.
? A cinemática inversa calcula
+ os ângulos das juntas a partir da posição desejada da ponta
- a posição da ponta a partir dos ângulos
- a cor da pele
- o peso do personagem
= É usada em personagens e em braços de robô.
? Multiplicar a velocidade pelo tempo do quadro garante
+ o mesmo movimento em máquinas rápidas e lentas
- mais quadros por segundo
- sombras melhores
- texturas nítidas
= Sem isso, a velocidade depende do monitor.

# Programar a placa de vídeo: shaders @14
Uma tela 4K tem 8 milhões de pixels, 60 vezes por segundo. São 500 milhões de contas por segundo, e em cada uma, dezenas de operações. O processador comum não dá conta. A placa de vídeo faz isso **sem suar**, desde que você pense do jeito dela.

## Milhares de operários

A CPU tem poucos núcleos muito espertos. A GPU tem **milhares** de unidades simples, todas fazendo a **mesma** conta em dados diferentes. Você escreve um programinha, o **shader**, e ele roda uma vez para cada vértice ou cada pixel, tudo ao mesmo tempo.

A consequência muda a cabeça: um pixel **não pode** perguntar a cor do vizinho que está sendo calculado agora. Ele sabe apenas onde está.

```ordenar texto O caminho de um triângulo na GPU
Vértices saem da memória
Shader de vértice: põe cada um no lugar da tela
Montagem: três vértices viram um triângulo
Rasterização: descobrir que pixels ele cobre
Shader de fragmento: a cor de cada pixel
Teste de profundidade: ficou atrás de algo? Descarta
```

## Pensar em função

Um shader de fragmento é uma função de (x, y) para uma cor. Em GLSL, a linguagem do WebGL:

```glsl
precision mediump float;
uniform vec2 tela;
uniform float tempo;
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - tela) / tela.y;
  float d = length(p) - 0.5 - 0.1 * sin(tempo);
  gl_FragColor = vec4(vec3(smoothstep(0.02, 0.0, d)), 1.0);
}
```

Um círculo que respira. Não há "desenhar círculo": cada pixel pergunta a **distância** até a borda e escolhe a cor. Dá para experimentar a ideia em Python:

```python rodar
import math
def circulo(x, y, cx, cy, r): return math.hypot(x - cx, y - cy) - r if hasattr(math, "hypot") else math.sqrt((x - cx) ** 2 + (y - cy) ** 2) - r
def caixa(x, y, cx, cy, l, a): return max(abs(x - cx) - l, abs(y - cy) - a)
def cena(x, y):
    corpo = caixa(x, y, 0, 0, 0.75, 0.45)
    olhos = min(circulo(x, y, -0.32, 0.12, 0.13), circulo(x, y, 0.32, 0.12, 0.13))
    boca = caixa(x, y, 0, -0.22, 0.3, 0.05)
    return max(corpo, -olhos, -boca)                  # tirar uma forma da outra
for l in range(14):
    y = 0.75 - l * 1.5 / 13
    print("".join("#" if cena(-1.2 + c * 2.4 / 59, y) < 0 else "." for c in range(60)))
```

União é `min`, interseção é `max`, e recortar é `max(a, -b)`. Com **funções de distância** se fazem cenas inteiras, sem um triângulo.

## Dados que chegam

```ligar O tipo de variável e quem a preenche
attribute = muda a cada vértice: posição, cor
uniform = igual para todos no quadro: tempo, câmera
varying = sai do vértice e chega interpolado ao pixel
textura = uma imagem que o shader pode consultar
```

## O que a deixa lenta

Conversar com a CPU é caro: cada troca de material é um **pedido de desenho**. Mil objetos iguais? Mande uma vez, com **instâncias**. Um `if` em que vizinhos seguem caminhos diferentes também custa: muitas vezes, a GPU executa os **dois** lados.

```classificar Bom para a GPU?
Sim: a mesma conta em milhões de pixels; multiplicar matrizes enormes; desfocar uma imagem
Não: percorrer uma lista encadeada; esperar o usuário digitar; um cálculo em que cada passo depende do anterior
```

A segunda coisa da primeira linha explica o presente: treinar redes neurais é multiplicar matrizes. As placas feitas para jogos viraram o motor da inteligência artificial.

?? Um efeito de desfoque lê 81 vizinhos (9 × 9) por pixel e está lento. Como fazer com 18?
== Desfoque primeiro só na horizontal (9 leituras) e depois só na vertical (9). O resultado é igual.
== Funciona porque a gaussiana é **separável**. É uma das otimizações mais usadas em gráficos.

? Um shader de fragmento é executado
+ uma vez para cada pixel coberto
- uma vez por programa
- só no começo do jogo
- uma vez por textura
= Muitas execuções acontecem ao mesmo tempo.
? A GPU é rápida em tarefas que
+ repetem a mesma conta em muitos dados independentes
- têm muitos passos dependentes
- esperam por um disco
- usam só texto
= É o paralelismo de dados.
? Para recortar a forma B de dentro da forma A com funções de distância, usa-se
+ max(a, −b)
- min(a, b)
- a + b
- a × b
= O ponto precisa estar dentro de A e fora de B.

# Projeto: um visualizador 3D
> Modelos 3D, Pipeline, Renderização, Iluminação
Para fechar, um renderizador **completo**: malha, transformação, projeção, rasterização, z-buffer e luz. Em texto, para que você veja cada peça. Depois, a versão para a web, com Three.js, pronta para o seu portfólio.

## O renderizador

```javascript rodar
const L = 78, A = 34;
function rosca(R = 1.15, r = 0.5, n = 40, m = 20) {                       // a malha, gerada por fórmula
  const v = [], f = [], T = Math.PI * 2;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = (i / n) * T, b = (j / m) * T;
    v.push([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]);
    const p = i * m + j, q = i * m + ((j + 1) % m), s = ((i + 1) % n) * m + j, u = ((i + 1) % n) * m + ((j + 1) % m);
    f.push([p, q, u], [p, u, s]);
  }
  return { v, f };
}
const gira = ([x, y, z], a, b) => {
  [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  return [x * Math.cos(b) - y * Math.sin(b), x * Math.sin(b) + y * Math.cos(b), z];
};
const uni = (v) => { const t = Math.hypot(...v) || 1; return v.map((x) => x / t); };
function renderizar({ v, f }, a, b) {
  const cor = Array(L * A).fill(" "), zb = Array(L * A).fill(Infinity), luz = uni([-0.5, 0.8, -0.9]);
  const mundo = v.map((p) => gira(p, a, b));                              // transformação
  const tela = mundo.map(([x, y, z]) => [L / 2 + (x / (z + 4.2)) * 88, A / 2 - (y / (z + 4.2)) * 42, z]);   // projeção
  let desenhados = 0;
  for (const [i, j, k] of f) {
    const [p, q, r] = [tela[i], tela[j], tela[k]];
    const area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (area <= 0) continue;                                              // de costas: descarta
    desenhados++;
    const [P, Q, S] = [mundo[i], mundo[j], mundo[k]], u = Q.map((x, e) => x - P[e]), w = S.map((x, e) => x - P[e]);
    let n = uni([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]);
    if (n[2] > 0) n = n.map((x) => -x);
    const claro = 0.12 + 0.88 * Math.max(0, n[0] * luz[0] + n[1] * luz[1] + n[2] * luz[2]);   // luz difusa
    const lim = (e, max) => [Math.max(0, Math.floor(Math.min(p[e], q[e], r[e]))), Math.min(max - 1, Math.ceil(Math.max(p[e], q[e], r[e])))];
    const [x0, x1] = lim(0, L), [y0, y1] = lim(1, A);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {       // rasterização
      const w0 = ((q[0] - x) * (r[1] - y) - (q[1] - y) * (r[0] - x)) / area, w1 = ((r[0] - x) * (p[1] - y) - (r[1] - y) * (p[0] - x)) / area, w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const z = w0 * p[2] + w1 * q[2] + w2 * r[2], pos = y * L + x;
      if (z < zb[pos]) { zb[pos] = z; cor[pos] = ".,-~:;=!*#$@"[Math.min(11, Math.floor(claro * 12))]; }     // z-buffer
    }
  }
  for (let y = 0; y < A; y++) console.log(cor.slice(y * L, y * L + L).join("").trimEnd());
  console.log(`${v.length} vértices, ${f.length} triângulos, ${desenhados} de frente`);
}
renderizar(rosca(), 0.95, 0.35);
```

São umas cinquenta linhas, sem biblioteca nenhuma. Uma placa de vídeo faz exatamente isto, com duas diferenças: milhões de triângulos em vez de 1.600, e milhares de pixels calculados ao mesmo tempo, em vez de um por um. As ideias são as mesmas, e você já conhece todas pelo nome.

Mude os dois ângulos na última linha e rode de novo. Se criar um laço com eles, terá a famosa rosca giratória em texto.

```passos Reconheça as etapas
rosca(): um anel de anéis
> Modelo 3D, paramétrico.
---
mundo e tela
> Transformação e projeção, com a divisão pela profundidade.
---
area <= 0: continue
> Descarte de faces de costas. Metade do trabalho some.
---
w0, w1, w2
> Coordenadas baricêntricas: dentro ou fora, e a profundidade interpolada.
---
z < zb[pos]
> O z-buffer. Sem ele, a parte de trás da rosca apareceria por cima.
```

## Na web, com Three.js

A biblioteca cuida de tudo isso na placa de vídeo. Você pensa na **cena**:

```javascript
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3, 2, 4);

const desenho = new THREE.WebGLRenderer({ antialias: true });
desenho.setPixelRatio(Math.min(devicePixelRatio, 2));
desenho.setSize(innerWidth, innerHeight);
document.body.append(desenho.domElement);

const rosca = new THREE.Mesh(
  new THREE.TorusGeometry(1, 0.4, 32, 96),
  new THREE.MeshStandardMaterial({ color: "#0b63ce", roughness: 0.35, metalness: 0.1 }),
);
cena.add(rosca, new THREE.HemisphereLight("#ffffff", "#445566", 1.2));
const sol = new THREE.DirectionalLight("#ffffff", 2.5);
sol.position.set(3, 5, 2);
cena.add(sol);

const controles = new OrbitControls(camera, desenho.domElement);
desenho.setAnimationLoop((ms) => {
  rosca.rotation.x = ms / 2000;
  controles.update();
  desenho.render(cena, camera);
});
```

Leia de novo sabendo o que há por baixo. `PerspectiveCamera` monta a matriz de projeção. `MeshStandardMaterial` escolhe um shader com materiais físicos. `antialias` pede várias amostras por pixel. `render` percorre o pipeline inteiro. Nenhuma linha é mistério.

## Transforme em portfólio

1. Carregue um modelo **seu**, em STL ou glTF, feito aqui no laboratório.
2. Botões para trocar cor e material, com nome e alvo grande.
3. Funcione no toque, e pare de desenhar quando nada mudar.
4. Meça: quantos quadros por segundo num celular simples?
5. Publique e mande o link.

## Ideias para continuar

- Um mapa de normais feito por você.
- Um seguidor de caminho com Catmull-Rom.
- Exportar a cena como imagem.
- Um traçador de raios num shader.

?? No renderizador em texto, o que acontece se você apagar o teste `z < zb[pos]` e pintar sempre?
== Vence quem for desenhado por **último**, e pedaços de trás da rosca aparecem na frente.
== Faça a experiência: apague a condição e compare. Ver o defeito é a melhor forma de entender para que serve a peça.

? Descartar as faces de costas para a câmera
+ poupa trabalho, pois em objetos fechados elas não aparecem
- estraga a iluminação
- estraga a iluminação, pois elas também refletem a luz
- só funciona em 2D
= Em um sólido fechado, elas estão sempre escondidas pelas da frente.
? No Three.js, uma malha (Mesh) é formada por
+ geometria e material
- câmera e luz
- som e imagem
- dois shaders iguais e uma luz
= A geometria dá a forma, e o material diz como ela reage à luz.
? Para poupar bateria em um visualizador 3D, é bom
+ desenhar um novo quadro só quando algo mudar
- desenhar o dobro de quadros
- aumentar a resolução
- usar mais luzes
= Se nada se mexe, o quadro anterior continua valendo.
