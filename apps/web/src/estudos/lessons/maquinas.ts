import type { LessonBook } from './types.js';

export const MAQUINAS: LessonBook = {
  digitais: {
    market: 'Quem projeta placas, FPGA ou firmware lê tabela verdade todo dia. E ler um número em hexadecimal ajuda qualquer programador a depurar.',
    lessons: [
      ['Binário e hexadecimal', `
O computador guarda tudo em bits, 0 ou 1. Cada posição vale o dobro da anterior: 1, 2, 4, 8, 16. Assim, 1101 é 8 + 4 + 1 = 13.

O hexadecimal junta 4 bits em um símbolo de 0 a F. A cor #FF8000 são três bytes: vermelho 255, verde 128, azul 0.

\`\`\`python rodar
for n in [5, 13, 255]:
    print(n, bin(n), hex(n))

# negativo em 8 bits: inverte e soma 1
n = 70
print(bin((~n + 1) & 255))
\`\`\`

O complemento de dois é a forma comum de guardar negativos. Com 8 bits, vai de −128 a 127.
`],
      ['Portas lógicas', `
Uma porta lógica recebe bits e devolve um bit. Elas são feitas de transistores, e um processador tem bilhões deles.

@portas

Escolha "Meio somador". O OU exclusivo faz a soma, e o E faz o "vai 1". Ligando somadores em fila, dá para somar números de qualquer tamanho.

A porta NÃO E é universal: só com ela se constrói qualquer outra.
`],
      ['Circuitos com memória', `
Até aqui, a saída só dependia da entrada de agora. Quando a saída volta para a entrada, o circuito lembra. O flip-flop guarda 1 bit e só muda no pulso do relógio.

- Registrador: vários flip-flops lado a lado guardam um número.
- Contador: soma 1 a cada pulso.
- Máquina de estados: o próximo estado depende do atual e da entrada, como em um semáforo.

\`\`\`python rodar
# semaforo como maquina de estados
proximo = {"verde": "amarelo", "amarelo": "vermelho", "vermelho": "verde"}
estado = "verde"
for pulso in range(5):
    print(pulso, estado)
    estado = proximo[estado]
\`\`\`
`],
    ],
  },
  arquitetura: {
    market: 'Entender cache e memória explica por que dois códigos com a mesma lógica têm velocidades diferentes. É conhecimento valorizado em jogos, sistemas e dados.',
    lessons: [
      ['Como o processador executa', `
O processador repete três passos sem parar: buscar a instrução na memória, decodificar e executar. O programa e os dados moram na mesma memória: é o modelo de von Neumann.

@cpu

- Registradores: poucas gavetas dentro do processador, muito rápidas.
- ULA: faz as contas e comparações.
- Unidade de controle: decide quem trabalha em cada passo.
- Contador de programa: guarda o endereço da próxima instrução.
`],
      ['Memória e cache', `
Memória rápida é cara e pequena. Por isso há uma hierarquia: registradores, cache L1, L2 e L3, memória RAM e disco. Cada degrau é maior e mais lento.

O cache funciona porque programas repetem. Localidade temporal: o que foi usado volta a ser usado. Localidade espacial: o vizinho também será.

\`\`\`c rodar
#include <stdio.h>
int main() {
    int m[4][4];
    int soma = 0;
    for (int linha = 0; linha < 4; linha++)
        for (int col = 0; col < 4; col++) {
            m[linha][col] = linha * 4 + col;
            soma += m[linha][col];
        }
    printf("soma %d\\n", soma);
    return 0;
}
\`\`\`

Em C, uma matriz é guardada linha por linha. Percorrer por linha usa os vizinhos que o cache já trouxe. Percorrer por coluna pula na memória e, em matrizes grandes, fica bem mais lento.
`],
      ['Pipeline e vários núcleos', `
O pipeline funciona como uma linha de montagem: enquanto uma instrução é executada, a próxima já é decodificada e a seguinte é buscada. Cada uma demora o mesmo, mas saem mais por segundo.

Um if atrapalha, porque o processador não sabe qual caminho buscar. Ele tenta adivinhar, e quando erra joga o trabalho fora.

Vários núcleos ajudam só na parte que pode ser dividida. É a lei de Amdahl:

\`\`\`python rodar
paralelo = 0.90
for nucleos in [1, 2, 4, 8, 64, 1000]:
    ganho = 1 / ((1 - paralelo) + paralelo / nucleos)
    print("%d nucleos: %.1f vezes" % (nucleos, ganho))
\`\`\`

Com 10% que não se divide, nem mil núcleos passam de 10 vezes.
`],
    ],
  },
  so: {
    market: 'Servidores rodam Linux. Saber usar o terminal, ver processos e entender permissões é pedido em vaga de back-end, nuvem e suporte.',
    lessons: [
      ['Processos e escalonamento', `
Um processo é um programa em execução, com a própria memória. Uma thread é uma linha de execução dentro do processo, e as threads dividem a memória dele.

Há mais processos que núcleos, então o sistema operacional reveza: o escalonador decide quem roda.

@escalonador

O rodízio não tem a menor espera média, mas ninguém fica travado. Por isso o seu computador parece fazer tudo ao mesmo tempo.
`],
      ['Memória virtual', `
Cada processo acha que tem a memória toda para ele. O sistema divide a memória em páginas, em geral de 4 KB, e uma tabela diz onde cada uma está de verdade.

Se a página pedida não está na RAM, acontece uma falta de página: o sistema busca no disco e, sem espaço, tira outra. FIFO tira a mais antiga. LRU tira a usada há mais tempo.

\`\`\`python rodar
def faltas(pedidos, quadros):
    memoria = []
    total = 0
    for p in pedidos:
        if p in memoria:
            memoria.remove(p)
        else:
            total += 1
            if len(memoria) == quadros:
                memoria.pop(0)
        memoria.append(p)
    return total

pedidos = [1, 2, 3, 1, 4, 1, 2, 5, 1]
for q in [2, 3, 4]:
    print(q, "quadros:", faltas(pedidos, q), "faltas")
\`\`\`

Pouca RAM e muitas trocas deixam o computador lento: ele passa mais tempo trocando páginas que trabalhando.
`],
      ['Concorrência e impasse', `
Duas threads que somam 1 na mesma variável podem perder uma soma: as duas leem 5 e as duas gravam 6. Isso é uma condição de corrida. A solução é uma trava (mutex): só uma entra por vez na região crítica.

Travas demais causam impasse: A segura o garfo 1 e espera o 2, e B segura o 2 e espera o 1. Ninguém anda. Ele precisa de quatro condições juntas.

- Exclusão mútua: o recurso é de um por vez.
- Posse e espera: segura um e pede outro.
- Sem retirada: ninguém pode tomar à força.
- Espera circular: um círculo de esperas.

Quebre uma delas e o impasse some. O jeito mais simples é todos pegarem as travas na mesma ordem.
`],
    ],
  },
  embarcados: {
    market: 'Carros, geladeiras, máquinas agrícolas e drones têm programas dentro. Um projeto com Arduino ou ESP32 funcionando em vídeo vale muito no portfólio.',
    lessons: [
      ['Sensores e sinais', `
Um microcontrolador lê o mundo por sensores. O sinal digital tem dois estados, como um botão. O analógico varia, como a luz de uma sala, e passa por um conversor A/D que o transforma em número.

No Arduino Uno, 10 bits dão valores de 0 a 1023 para 0 a 5 V. Sensores têm ruído, e um filtro ajuda.

\`\`\`python rodar
leituras = [510, 515, 508, 900, 512, 509, 511]
janela = []
for x in leituras:
    janela = (janela + [x])[-3:]
    meio = sorted(janela)[len(janela) // 2]
    print("leu", x, "filtrado", meio)
\`\`\`

A mediana das três últimas leituras elimina o pico de 900. A média só o espalharia.
`],
      ['Motores e PWM', `
O pino do microcontrolador não tem força para um motor: a corrente vem de uma ponte H, que também inverte o sentido. A velocidade é controlada por PWM, ligando e desligando muito rápido. Ligado metade do tempo, o motor recebe metade da tensão média.

- Motor CC: gira livre, bom para rodas.
- Servo: vai até um ângulo e fica.
- Motor de passo: anda em passos contados, usado em impressora 3D.

O encoder conta pulsos da roda para saber quanto andou:

\`\`\`python rodar
pulsos = 540
pulsos_por_volta = 360
circunferencia = 17.6
print("%.1f cm" % (pulsos / pulsos_por_volta * circunferencia))
\`\`\`
`],
      ['Controle em malha fechada', `
Em malha aberta, o robô executa e torce para dar certo. Em malha fechada, ele mede o erro e corrige o tempo todo. O controle PID soma três partes.

- Proporcional: corrige conforme o erro de agora.
- Integral: corrige um erro pequeno que insiste.
- Derivativo: freia quando o erro muda rápido.

@pid

Comece com Kd em zero e suba o Kp até o robô balançar. Depois suba o Kd até ele ficar firme. É assim que as equipes ajustam o robô na pista. Para treinar com sensores e motores simulados, volte ao laboratório e abra a Arena 3D.
`],
    ],
  },
};
