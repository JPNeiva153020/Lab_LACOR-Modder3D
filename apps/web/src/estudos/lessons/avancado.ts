import type { LessonBook } from './types.js';

export const AVANCADO: LessonBook = {
  automatos: {
    market: 'Expressões regulares são autômatos no dia a dia: validar CEP, achar erro em registros, trocar texto em mil arquivos. Meia hora de estudo rende por anos.',
    lessons: [
      ['Autômatos finitos', `
Um autômato lê uma palavra símbolo por símbolo e muda de estado. Se termina em um estado final, a palavra é aceita. Ele não tem memória além do estado atual.

@automato

- Determinístico: para cada símbolo, um caminho só.
- Não determinístico: pode ter vários caminhos ao mesmo tempo.

Os dois reconhecem as mesmas linguagens, chamadas regulares. São as mesmas que uma expressão regular descreve.

\`\`\`javascript rodar
const cep = /^\\d{5}-?\\d{3}$/;
for (const t of ["49000-000", "49000000", "4900-000"])
  console.log(t, cep.test(t));
\`\`\`
`],
      ['Gramáticas e pilha', `
Um autômato finito não consegue conferir parênteses aninhados, porque não sabe contar sem limite. Com uma pilha, consegue: esse é o autômato de pilha, que reconhece as linguagens livres de contexto.

Uma gramática descreve essas linguagens com regras. Por exemplo, S vira ( S ) S, ou vira nada. A sintaxe das linguagens de programação é escrita assim.

\`\`\`python rodar
def equilibrado(texto):
    pilha = []
    for c in texto:
        if c == "(":
            pilha.append(c)
        elif c == ")":
            if not pilha:
                return False
            pilha.pop()
    return not pilha

for t in ["(())", "(()", ")("]:
    print(t, equilibrado(t))
\`\`\`
`],
      ['O que não dá para calcular', `
A máquina de Turing é um modelo simples: uma fita sem fim, uma cabeça que lê e escreve e uma tabela de regras. Tudo que um computador atual calcula, ela também calcula.

Mas há problemas sem solução. O problema da parada pergunta se um programa qualquer vai terminar. Turing provou que nenhum programa responde certo para todos os casos.

## P e NP

- P: dá para resolver em tempo polinomial, como ordenar.
- NP: dá para conferir uma resposta em tempo polinomial, como um Sudoku pronto.
- NP-completo: os mais difíceis de NP. Resolver um deles rápido resolveria todos.

Ninguém sabe se P é igual a NP. Há um prêmio de 1 milhão de dólares para quem provar.
`],
    ],
  },
  compiladores: {
    market: 'Pouca gente faz compiladores, mas muita gente faz ferramentas parecidas: leitores de arquivo, validadores, linguagens de configuração. A técnica é a mesma.',
    lessons: [
      ['As fases da tradução', `
Um compilador traduz o programa inteiro antes de rodar, como em C. Um interpretador executa conforme lê. Java e Python ficam no meio: geram um código intermediário para uma máquina virtual.

- Análise léxica: separa o texto em palavras, os tokens.
- Análise sintática: monta a árvore conforme a gramática.
- Análise semântica: confere tipos e nomes.
- Otimização: melhora sem mudar o resultado.
- Geração de código: escreve para a máquina.

@tokens

Os programas em C e Java que você roda aqui passam pelas três primeiras fases dentro do seu navegador.
`],
      ['Tokens e árvore', `
O analisador léxico usa autômatos: um dígito começa um número, uma letra começa um nome. Ele joga fora espaços e comentários.

\`\`\`python rodar
def tokens(texto):
    saida = []
    i = 0
    while i < len(texto):
        c = texto[i]
        if c.isdigit():
            j = i
            while j < len(texto) and texto[j].isdigit():
                j += 1
            saida.append(("numero", texto[i:j]))
            i = j
        elif c == " ":
            i += 1
        else:
            saida.append(("simbolo", c))
            i += 1
    return saida

for t in tokens("12 + 3*(40-5)"):
    print(t)
\`\`\`

O analisador sintático descendente tem uma função para cada regra da gramática. Multiplicação fica em uma regra mais funda que a soma, e assim é feita antes.
`],
      ['Significado e otimização', `
O código "idade = 'dez' * 2.5" está bem escrito, mas não faz sentido: a análise semântica acusa. Ela usa uma tabela de símbolos, que guarda o tipo e o escopo de cada nome.

Depois vem a otimização. Exemplos:

- Dobra de constantes: 60 * 60 vira 3600 já na compilação.
- Código morto: o que vem depois do return é removido.
- Expressão repetida: calcula uma vez e reaproveita.

\`\`\`c rodar
#include <stdio.h>
int main() {
    int total = 0;
    int limite = 60 * 60;   // o compilador ja grava 3600
    for (int i = 0; i < 5; i++) total += limite;
    printf("%d\\n", total);
    return 0;
}
\`\`\`
`],
    ],
  },
  ia: {
    market: 'O mercado procura quem usa IA com critério: sabe medir se o modelo acerta, cuida dos dados e reconhece quando uma regra simples basta.',
    lessons: [
      ['Busca e heurística', `
A IA clássica resolve problemas procurando em um espaço de possibilidades. A busca A* soma o custo já gasto com uma estimativa do que falta, a heurística, e explora primeiro o que parece melhor.

Se a heurística nunca exagera, o A* acha o melhor caminho. Em um mapa quadriculado, a distância em linhas e colunas funciona bem.

\`\`\`python rodar
def estimativa(a, fim):
    return abs(a[0] - fim[0]) + abs(a[1] - fim[1])

fim = (4, 4)
abertos = {(1, 3): 5, (2, 2): 4, (3, 1): 6}
for casa, gasto in sorted(abertos.items()):
    print(casa, "gasto", gasto, "falta", estimativa(casa, fim), "soma", gasto + estimativa(casa, fim))
melhor = min(abertos, key=lambda c: abertos[c] + estimativa(c, fim))
print("explora", melhor)
\`\`\`

Em jogos de dois lados, o minimax supõe que o adversário joga sempre bem.
`],
      ['Aprendizado de máquina', `
Em vez de escrever as regras, você mostra exemplos, e o programa ajusta os números internos.

- Supervisionado: exemplos com resposta, como fotos rotuladas.
- Não supervisionado: só os dados, para achar grupos.
- Por reforço: tentativa, erro e recompensa.

Aprender é diminuir o erro. O gradiente descendente anda contra a inclinação da superfície do erro, um passo por vez.

@gradiente

Nunca avalie com os dados do treino. Se o modelo decorou os exemplos, acerta tudo ali e erra no mundo real: é o sobreajuste. Separe uma parte dos dados só para testar.
`],
      ['Redes neurais e medidas', `
Um neurônio artificial multiplica as entradas por pesos, soma um viés e passa o resultado por uma função de ativação. Camadas de neurônios aprendem formas cada vez mais complexas.

\`\`\`python rodar
def neuronio(entradas, pesos, vies):
    soma = vies
    for x, p in zip(entradas, pesos):
        soma += x * p
    return max(0, soma)

print("%.1f" % neuronio([1, 0.5], [2, -1], 0.3))
print("%.1f" % neuronio([0, 1], [2, -1], 0.3))
\`\`\`

## Acertar 99% pode ser ruim

Se só 1% das compras é fraude, um modelo que nunca acusa acerta 99% e não serve para nada. Veja também a precisão (dos que acusou, quantos eram) e a revocação (dos que eram, quantos achou).
`],
    ],
  },
  grafica: {
    market: 'Jogos, arquitetura, medicina e filtros de celular usam gráfica. Three.js, Blender e Unity têm versão grátis e rendem ótimo portfólio.',
    lessons: [
      ['Pixels e cores', `
Uma imagem é uma grade de pixels. Cada um guarda a quantidade de vermelho, verde e azul, de 0 a 255. Com um byte por cor, são 16,7 milhões de combinações.

Imagem de pixels perde qualidade ao crescer. A vetorial, como o SVG, guarda as formas e cresce sem perder.

\`\`\`python rodar
def cinza(r, g, b):
    return round(0.299 * r + 0.587 * g + 0.114 * b)

for nome, cor in [("vermelho", (255, 0, 0)), ("verde", (0, 255, 0)), ("azul", (0, 0, 255))]:
    print(nome, cinza(*cor))

largura, altura, bytes_por_pixel = 1920, 1080, 3
print(largura * altura * bytes_por_pixel / 1000000, "MB sem compressao")
\`\`\`

O verde pesa mais na conta porque o olho humano é mais sensível a ele.
`],
      ['Transformações 3D', `
Um modelo 3D é uma lista de vértices ligados em triângulos. Para pôr na cena, cada vértice passa por matrizes: mover, girar e escalar, depois a posição da câmera, depois a perspectiva, que encolhe o que está longe.

@matriz

Usa-se uma matriz 4 × 4 para caber também o movimento, que não é uma transformação linear. O quarto número do ponto, em geral 1, faz a conta funcionar.

A ordem conta: girar e depois mover põe o objeto em um lugar. Mover e depois girar faz o objeto dar a volta na origem.
`],
      ['Luz e materiais', `
O que faz uma esfera parecer esfera é a luz. O brilho de cada ponto depende do ângulo entre a superfície e a direção da luz. Esse ângulo sai do produto escalar com a normal, um vetor perpendicular à superfície.

@luz

- Difusa: espalha para todos os lados, como giz.
- Especular: o ponto de brilho, como metal polido.
- Ambiente: a luz de fundo, para a sombra não ficar preta.

A rasterização desenha triângulo por triângulo e é rápida, boa para jogos. O traçado de raios segue o caminho da luz: mais bonito e mais pesado.
`],
    ],
  },
};
