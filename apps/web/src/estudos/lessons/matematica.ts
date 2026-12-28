import type { LessonBook } from './types.js';

export const MATEMATICA: LessonBook = {
  discreta: {
    market: 'Regra de negócio é lógica: "se for menor e não tiver autorização, bloqueia". Quem sabe negar e simplificar condições escreve menos if e erra menos.',
    lessons: [
      ['Proposições e conectivos', `
Uma proposição é uma frase que é verdadeira ou falsa. Os conectivos juntam proposições: e, ou, não, se então.

@verdade

O "se P, então Q" confunde muita gente. Ele só é falso quando P é verdadeiro e Q é falso. Se a promessa é "se chover, levo guarda-chuva" e não choveu, ninguém quebrou a promessa.

As leis de De Morgan ajudam a negar: a negação de "P e Q" é "não P ou não Q". Confira na tabela.
`],
      ['Conjuntos e contagem', `
Um conjunto é uma coleção sem repetição e sem ordem. União junta, interseção pega o comum, diferença tira.

\`\`\`python rodar
robotica = {"Ana", "Beto", "Caio"}
xadrez = {"Caio", "Duda"}
print(sorted(robotica | xadrez))
print(robotica & xadrez)
print(sorted(robotica - xadrez))
\`\`\`

## Contar sem listar

- Escolhas independentes multiplicam: 3 camisas e 2 calças dão 6 combinações.
- Se a ordem importa, é arranjo: o pódio de 8 equipes com 2 lugares tem 8 × 7 = 56 resultados.
- Se a ordem não importa, divida pelas repetições: duplas entre 8 pessoas são 56 ÷ 2 = 28.
`],
      ['Provas e indução', `
Um exemplo não prova uma regra geral, mas um contraexemplo derruba. Para provar que vale para todos os números naturais, usa-se a indução, como uma fila de dominós.

- Base: mostre que vale para o primeiro.
- Passo: mostre que, se vale para k, vale para k + 1.

Exemplo: 1 + 2 + … + n = n(n + 1) ÷ 2. Para n = 1, dá 1. Se vale para k, somar k + 1 dá k(k + 1) ÷ 2 + (k + 1) = (k + 1)(k + 2) ÷ 2, que é a fórmula para k + 1.

\`\`\`python rodar
for n in [1, 5, 100]:
    print(n, sum(range(1, n + 1)), n * (n + 1) // 2)
\`\`\`

O programa testa três casos. A indução garante todos.
`],
    ],
  },
  calculo: {
    market: 'Você raramente vai derivar à mão no trabalho. Mas treinar uma rede neural, filtrar um sensor ou animar um jogo usa derivada e integral por baixo.',
    lessons: [
      ['Limite e derivada', `
O limite diz para onde uma função caminha quando x chega perto de um valor, mesmo que nunca chegue nele. A derivada usa essa ideia: é a inclinação da curva em um ponto, ou a velocidade da mudança.

@tangente

Regras que resolvem quase tudo:

- A derivada de xⁿ é n · xⁿ⁻¹. Assim, x² vira 2x.
- A derivada de uma constante é 0.
- A derivada da soma é a soma das derivadas.

\`\`\`python rodar
def f(x):
    return x * x

for h in [1, 0.1, 0.001]:
    print(h, (f(3 + h) - f(3)) / h)
\`\`\`

Quanto menor o passo h, mais perto de 6, que é 2 · 3.
`],
      ['Máximos e mínimos', `
No topo ou no fundo de uma curva, a inclinação é zero. Para achar o menor custo ou a maior área, derive, iguale a zero e confira se é topo ou fundo.

Exemplo: com 40 m de cerca, qual retângulo tem a maior área? Se um lado é x, o outro é 20 − x, e a área é 20x − x². A derivada 20 − 2x é zero em x = 10: o quadrado ganha.

\`\`\`python rodar
melhor = max(range(21), key=lambda x: x * (20 - x))
print("lado", melhor, "area", melhor * (20 - melhor))
\`\`\`

Se a segunda derivada é positiva, o ponto é de mínimo. Se é negativa, de máximo.
`],
      ['Integral', `
A integral soma pedaços muito finos. Serve para achar área, distância a partir da velocidade ou energia a partir da potência.

@area

O teorema fundamental do cálculo liga as duas ideias: integrar desfaz a derivada. Para a área entre a e b, ache a função F cuja derivada é f e calcule F(b) − F(a).

\`\`\`python rodar
# velocidade de um robo, lida 5 vezes por segundo
v = [0, 4, 9, 12, 12, 10, 5, 0]
dt = 0.2
print("andou", sum(v) * dt, "cm")
\`\`\`

Esse código é a odometria: o robô integra a velocidade para saber quanto andou.
`],
    ],
  },
  algebra: {
    market: 'Jogos, robótica, visão computacional e IA falam em vetores e matrizes. Entender o que uma matriz faz com um vetor abre a porta das quatro áreas.',
    lessons: [
      ['Vetores', `
Um vetor é uma lista de números que indica direção e tamanho. Somar vetores é andar um e depois o outro. O tamanho sai do teorema de Pitágoras.

O produto escalar multiplica posição por posição e soma. Ele mede o quanto dois vetores apontam para o mesmo lado: positivo, lado parecido; zero, perpendiculares; negativo, lados opostos.

\`\`\`python rodar
def escalar(a, b):
    return sum(x * y for x, y in zip(a, b))

frente = [1, 0]
print(escalar(frente, [3, 1]))
print(escalar(frente, [0, 5]))
print(escalar(frente, [-2, 1]))
\`\`\`

É assim que um jogo sabe se o inimigo está na sua frente ou nas suas costas.
`],
      ['Matrizes transformam o espaço', `
Multiplicar uma matriz por um vetor leva o vetor para outro lugar. Uma única matriz pode girar, esticar, inclinar ou espelhar um objeto inteiro.

@matriz

As colunas da matriz mostram para onde vão os eixos. O determinante diz quanto a área ou o volume muda. Se é zero, o espaço foi achatado, e não dá para desfazer: a matriz não tem inversa.

A ordem importa. Girar e depois andar é diferente de andar e depois girar, porque A · B quase nunca é igual a B · A.
`],
      ['Sistemas lineares', `
Um sistema linear junta várias equações com as mesmas incógnitas. A eliminação de Gauss soma múltiplos de uma linha à outra até sobrar uma incógnita por linha.

- Uma solução: as retas se cruzam em um ponto.
- Nenhuma: as retas são paralelas.
- Infinitas: é a mesma reta.

\`\`\`python rodar
# 2x + y = 11
#  x - y = 1
a, b, e = 2, 1, 11
c, d, f = 1, -1, 1
det = a * d - b * c
print("x =", (e * d - b * f) / det)
print("y =", (a * f - e * c) / det)
\`\`\`

O programa usa a regra de Cramer, que só vale quando o determinante é diferente de zero.
`],
    ],
  },
  estatistica: {
    market: 'Produto digital decide por dados: qual botão vende mais, se a queda foi acaso. Saber dizer "a amostra é pequena" evita decisões caras.',
    lessons: [
      ['Resumir dados', `
- Média: a soma dividida pela quantidade. Um valor muito alto puxa a média.
- Mediana: o valor do meio, com os dados em ordem. Resiste a exageros.
- Moda: o que mais aparece.
- Desvio padrão: o quanto os dados se afastam da média.

\`\`\`python rodar
salarios = [2, 2, 3, 3, 4, 40]
media = sum(salarios) / len(salarios)
s = sorted(salarios)
mediana = (s[2] + s[3]) / 2
desvio = (sum((x - media) ** 2 for x in s) / len(s)) ** 0.5
print("media", media)
print("mediana", mediana)
print("desvio %.1f" % desvio)
\`\`\`

A média diz 9 mil, mas cinco das seis pessoas ganham até 4 mil. Nesse caso, a mediana conta melhor a história.
`],
      ['Probabilidade', `
Probabilidade é quantos casos favoráveis há entre todos os possíveis, quando todos têm a mesma chance. Vai de 0 a 1.

- E, com eventos independentes: multiplique. Duas caras seguidas: 1/2 × 1/2 = 1/4.
- OU, quando não podem acontecer juntos: some.
- Pelo menos um: calcule 1 menos a chance de nenhum.

@dados

Jogar um dado dá um gráfico quase plano. Somar vários dados dá um sino. É o teorema central do limite, e por isso a curva normal aparece em tanta coisa.
`],
      ['Bayes e testes', `
A probabilidade condicional muda a conta quando se sabe algo a mais. O teorema de Bayes atualiza uma chance com uma evidência nova.

Uma doença atinge 1 em cada 100 pessoas. O teste acerta 90% dos doentes e dá alarme falso em 9% dos sadios. Deu positivo: qual é a chance de estar doente?

\`\`\`python rodar
pessoas = 10000
doentes = pessoas * 0.01
certos = doentes * 0.90
falsos = (pessoas - doentes) * 0.09
print("positivos:", certos + falsos)
print("doentes entre eles: %.1f por cento" % (100 * certos / (certos + falsos)))
\`\`\`

Menos de 10%. A doença é rara, e os alarmes falsos são muitos.

Correlação também engana: sorvete e afogamento sobem juntos porque os dois dependem do calor.
`],
    ],
  },
};
