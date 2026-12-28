mercado: Há mais microcontroladores do que pessoas no mundo: em carros, máquinas agrícolas, equipamentos médicos e brinquedos. Quem une código, eletrônica e controle tem espaço na indústria e nas competições.
referencias:
- Peter Marwedel. **Embedded System Design**. Livro de acesso aberto pela Springer, em inglês.
- Katsuhiko Ogata. **Engenharia de controle moderno**. A referência em controle, para depois do básico.
- Michael McRoberts. **Arduino básico**. Projetos passo a passo, em português.
- [Documentação do Arduino](https://docs.arduino.cc/) e [regras da OBR](https://www.obr.org.br/), para levar ao robô de verdade.

# O computador escondido
> Conceitos
O micro-ondas, o freio do carro, o marca-passo, o brinquedo que fala. Todos têm um computador dentro, dedicado a uma única tarefa. É um **sistema embarcado**: você não o vê como computador, e é esse o sinal de que ele foi bem feito.

## O que muda

| | Computador | Embarcado típico |
|---|---|---|
| Processador | GHz, vários núcleos | 16 a 240 MHz |
| Memória | 16 GB | 2 KB a 512 KB |
| Tarefa | qualquer uma | uma, para sempre |
| Se travar | reinicie | pode machucar alguém |
| Energia | tomada | pilha, por anos |
| Preço do chip | centenas de reais | alguns reais |

## Microcontrolador

É um computador inteiro num chip: processador, memória, relógio e pinos para o mundo. Um **microprocessador** é só o cérebro, e precisa das outras peças em volta.

| Placa | Chip | Para quê |
|---|---|---|
| Arduino Uno | ATmega328P, 16 MHz, 2 KB | aprender, projetos simples |
| ESP32 | 240 MHz, 520 KB, Wi-Fi e Bluetooth | internet das coisas |
| Raspberry Pi Pico | RP2040, 133 MHz, 264 KB | MicroPython, robótica |
| Raspberry Pi 5 | computador com Linux | câmera, visão computacional |
| EV3, SPIKE | blocos prontos, com sensores | competições e escolas |

## A estrutura de todo programa

```passos Do ligar ao desligar
liga a energia
> O chip começa num endereço fixo. Não há sistema operacional.
---
setup(): configura pinos, sensores, comunicação
> Roda uma vez.
---
loop(): lê sensores
> Percepção.
---
loop(): lê sensores -> decide
> O cérebro.
---
loop(): lê sensores -> decide -> aciona motores -> repete
> Ação. E volta, centenas de vezes por segundo, até acabar a bateria.
```

Perceber, decidir, agir. Um termostato e um carro autônomo seguem o mesmo ciclo.

```cpp
const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
```

É o "olá, mundo" do hardware: piscar um LED. Se ele pisca, metade do caminho está feita: placa, cabo, compilador e gravação funcionam.

## Simular antes de montar

Você pode testar a lógica sem placa nenhuma. Aqui, uma estufa que liga o ventilador:

```python rodar
def ambiente(temp, ventilador):
    return temp + (0.8 if not ventilador else -1.1)

temp, vent = 26.0, False
linha = ""
for minuto in range(30):
    if temp > 30: vent = True
    elif temp < 27: vent = False
    temp = ambiente(temp, vent)
    linha += "V" if vent else "."
print(linha)
print("terminou em %.1f °C" % temp)
```

Por que dois limites, 30 e 27? Com um só, em 30, o ventilador ligaria e desligaria sem parar. Essa folga se chama **histerese**, e sua geladeira a usa.

## Restrições mudam o código

- **Memória:** 2 KB são 2.048 letras. Um texto de log descuidado acaba com ela.
- **Sem malloc à vontade:** depois de semanas, a fragmentação trava o aparelho. Reserve tudo no início.
- **Números com vírgula** são lentos em chips sem unidade própria. Trabalhe em inteiros: 2.537 centésimos em vez de 25,37.
- **Atualizar é difícil.** Um defeito em 100 mil aparelhos vendidos custa caro.

?? Por que o controle de um elevador não usa um computador comum com Windows, que é muito mais potente?
== Potência não falta; faltam **garantias**. Um sistema comum pode parar para atualizar ou atrasar uma resposta.
== Um microcontrolador simples, com um único programa, faz pouco, sempre igual, por vinte anos, e por uma fração do preço.

? O que diferencia um microcontrolador de um microprocessador?
+ O microcontrolador já traz memória e pinos no mesmo chip
- O microcontrolador é sempre mais rápido
- O microprocessador não executa programas
- O microcontrolador só funciona com pilha
= É um pequeno computador completo num componente só.
? Para que serve a histerese num termostato?
+ Evitar que ele ligue e desligue sem parar perto do limite
- Medir a temperatura com mais precisão
- Aquecer mais rápido
- Economizar memória
= Usam-se dois limites: um para ligar, outro para desligar.
? Em um programa Arduino, a função loop
+ repete sem parar enquanto houver energia
- roda uma única vez
- só roda quando um botão é apertado
- encerra o programa
= Quem roda uma vez é o setup.

# Eletricidade para quem programa
> Entradas e saídas, Conceitos
Você não precisa ser engenheiro eletricista, mas precisa saber três ideias para não queimar componentes. Tensão, corrente e resistência, nessa ordem.

## A analogia da água

- **Tensão (V, volts):** a pressão da água. Empurra.
- **Corrente (I, ampères):** quanta água passa.
- **Resistência (R, ohms):** o estreitamento do cano.

$ V = R × I

```passos Um LED e seu resistor
5 V ----[ LED ]---- GND
> Ligado direto, o LED quase não limita a corrente e queima.
---
o LED fica com 2 V; sobram 3 V
> Um LED vermelho trabalha com cerca de 2 V.
---
queremos 15 mA = 0,015 A
> Corrente segura para um LED comum.
---
R = 3 ÷ 0,015 = 200 ohms -> use 220
> Escolhe-se o valor comercial logo acima.
```

```python rodar
def resistor(fonte, led, ma):
    r = (fonte - led) / (ma / 1000)
    comerciais = [100, 150, 220, 330, 470, 680, 1000]
    return r, [c for c in comerciais if c >= r][0]

for nome, fonte, v in [("vermelho em 5 V", 5, 2.0), ("azul em 5 V", 5, 3.0), ("vermelho em 3,3 V", 3.3, 2.0)]:
    r, c = resistor(fonte, v, 15)
    print("%-18s %.0f ohms -> use %d" % (nome, r, c))
```

## Potência

$ P = V × I

Um pino de Arduino fornece cerca de 20 mA. Um motor pequeno pede 500 mA, ou 2 A quando trava. Ligar o motor direto no pino **queima a placa**. Entre os dois vai um **driver** (ponte H): o pino manda, a bateria fornece.

## Regras que salvam placas

1. O **terra (GND)** de tudo precisa estar ligado junto. É a causa número um de "não funciona".
2. Confira se o sensor é de 3,3 V ou 5 V. Um ESP32 não tolera 5 V nos pinos.
3. Nunca ligue o positivo direto ao terra: é um **curto-circuito**.
4. Motores jogam ruído na alimentação. Separe-a, se puder, e use capacitores.
5. Monte com a energia **desligada**.

## Botão e a entrada solta

Um pino ligado a nada lê valores ao acaso. Um resistor o prende a um valor conhecido:

```texto
 3,3 V                 Com o botão solto: o resistor puxa para 1.
   |                   Com o botão apertado: vai direto ao GND, lê 0.
  [R] 10k
   |
   +------ pino
   |
  [botão]
   |
  GND
```

É o **pull-up**. A maioria dos chips tem um interno: `pinMode(2, INPUT_PULLUP)`. Repare na inversão: apertado é **0**.

## O botão que quica

Ao fechar, o contato metálico salta por alguns milissegundos. O programa vê vários apertos.

```python rodar
# leituras a cada 1 ms: 1 = solto, 0 = apertado
sinal = [1] * 5 + [0, 1, 0, 0, 1, 0] + [0] * 30 + [1, 0, 1] + [1] * 30

def contar(sinal, espera):
    estavel, candidato, desde, apertos = 1, 1, 0, 0
    for t, s in enumerate(sinal):
        if s != candidato:
            candidato, desde = s, t
        if candidato != estavel and t - desde >= espera:
            estavel = candidato
            if estavel == 0:
                apertos += 1
    return apertos

print("sem filtro:", contar(sinal, 0), "apertos")
print("com 20 ms de filtro:", contar(sinal, 20), "aperto")
```

Só aceite a mudança depois que o sinal ficar parado por uns 20 ms.

## Bateria

Capacidade em mAh: 2.000 mAh fornecem 2.000 mA por uma hora, ou 200 mA por dez. Um robô que gasta 800 mA com uma dessas anda 2,5 horas, na teoria. Baterias de lítio pedem respeito: não perfure, não descarregue demais, use o carregador certo.

?? Um robô reinicia sozinho sempre que os motores arrancam. Qual é a causa provável?
== Na partida, o motor puxa muita corrente, a tensão da bateria cai por um instante, e o chip desliga.
== Remédios: alimentar a placa separadamente, com o GND em comum, pôr um capacitor grande e acelerar aos poucos.

? Um resistor de 100 ohms está sob 5 V. Qual é a corrente?
+ 50 mA
- 500 mA
- 20 mA
- 5 mA
= I = 5 ÷ 100 = 0,05 A.
? Por que não ligar um motor direto no pino do microcontrolador?
+ O pino não fornece a corrente necessária e pode queimar
- O motor giraria rápido demais
- O motor só funciona com corrente alternada
- O pino é apenas de entrada
= Usa-se um driver: o pino só dá a ordem.
? Com um resistor de pull-up, o que o pino lê com o botão solto?
+ 1
- 0
- Um valor aleatório
- Metade da tensão
= O resistor o mantém ligado ao positivo. Apertar leva ao GND, e a leitura vai a 0.

# Sensores: os sentidos do robô
> Conversor A/D, Entradas e saídas
Um sensor transforma algo do mundo (luz, distância, giro) em eletricidade, e o chip transforma eletricidade em número. Entre o mundo e o número há **erros**, e lidar com eles é metade do trabalho.

## Tipos de sinal

- **Digital:** sim ou não. Botão, fim de curso.
- **Analógico:** uma tensão que varia. Luz, temperatura. Passa pelo conversor A/D.
- **Por tempo:** a informação é uma duração. Ultrassom.
- **Por comunicação:** o sensor manda números prontos, por I²C ou SPI. Giroscópio, sensor de cor.

## Os mais usados em robótica

| Sensor | Mede | Cuidado |
|---|---|---|
| Refletância | claro ou escuro no chão | muda com a luz do ambiente |
| Cor | vermelho, verde e azul | calibre no local |
| Ultrassom | distância por eco | paredes inclinadas e espuma enganam |
| Infravermelho a laser | distância por luz | superfícies pretas ou de vidro |
| Encoder | giro da roda | não vê se a roda patinou |
| Giroscópio | velocidade de rotação | acumula erro com o tempo |

## Ultrassom: a conta do eco

O som viaja a cerca de 343 m/s, ou 0,0343 cm por microssegundo. Ele vai **e volta**:

$ distância = tempo × 0,0343 ÷ 2

```python rodar
def distancia(us): return us * 0.0343 / 2
for us in [583, 1166, 5831]:
    print(us, "µs ->", round(distancia(us), 1), "cm")
```

## Calibrar

O mesmo sensor lê "branco = 720" no treino e "branco = 540" na arena, com outra luz. Nunca escreva o limite fixo no código. Meça o branco e o preto no local e normalize:

$ valor = (leitura − preto) ÷ (branco − preto) × 100

```passos Calibração em três passos
preto = 120     branco = 720
> Passe o robô sobre a linha e o branco. Guarde o menor e o maior.
---
leitura 420 -> (420 - 120) ÷ 600 = 50%
> Agora toda leitura vira uma porcentagem.
---
na arena: preto = 90, branco = 540
leitura 315 -> (315 - 90) ÷ 450 = 50%
> Outra luz, outros números, o mesmo 50%. O resto do programa nem percebe.
```

Dez segundos de calibração antes de cada rodada ganham mais competições do que qualquer algoritmo sofisticado.

## Filtrar o ruído

Leituras tremem. Três filtros simples:

- **Média móvel:** a média das últimas n. Suaviza, mas atrasa.
- **Mediana:** elimina picos absurdos.
- **Exponencial:** `f = a × novo + (1 - a) × f`. Uma variável só.

```python rodar
leituras = [30, 31, 29, 30, 250, 31, 30, 29, 20, 19, 21, 20]

def media_movel(v, n):
    return [round(sum(v[max(0, i - n + 1):i + 1]) / len(v[max(0, i - n + 1):i + 1])) for i in range(len(v))]
def mediana(v, n):
    r = []
    for i in range(len(v)):
        j = sorted(v[max(0, i - n + 1):i + 1])
        r.append(j[len(j) // 2])
    return r

print("cru:     ", leituras)
print("média 3: ", media_movel(leituras, 3))
print("mediana 3:", mediana(leituras, 3))
```

O 250 foi um eco perdido. A média espalhou o estrago por três leituras; a mediana o ignorou. Já na mudança verdadeira, de 30 para 20, todo filtro atrasa um pouco. É a troca eterna: **suave ou rápido**.

## Juntar sensores

O giroscópio é ótimo por alguns segundos e depois deriva. O acelerômetro treme muito, mas na média não se perde. Junte os dois: confie no primeiro no curto prazo e no segundo no longo. É a **fusão de sensores**; a versão simples é o filtro complementar, e a famosa é o filtro de Kalman.

$ ângulo = 0,98 × (ângulo + giro × dt) + 0,02 × ângulo do acelerômetro

É assim que um drone fica de pé.

?? O sensor de ultrassom devolve às vezes 0 e às vezes 400 cm, com a parede a 30. O que fazer no código?
== 0 e o máximo significam "não ouvi eco", e não uma distância. Descarte leituras impossíveis e use a mediana das últimas cinco.
== Se várias seguidas forem inválidas, trate como falha do sensor e pare o robô com segurança.

? O eco de um ultrassom demorou 2.000 µs. A que distância está o obstáculo?
+ Cerca de 34 cm
- Cerca de 69 cm
- Cerca de 200 cm
- Cerca de 17 cm
= 2000 × 0,0343 ÷ 2 = 34,3. Divide-se por 2 porque o som vai e volta.
? Qual filtro elimina melhor um pico isolado e absurdo?
+ Mediana
- Média móvel
- Filtro exponencial
- Nenhum filtro consegue
= O pico vai para uma das pontas da lista ordenada e nunca é escolhido.
? Por que calibrar o sensor de linha no local da prova?
+ A luz do ambiente muda as leituras de branco e preto
- As regras exigem
- O sensor se gasta em cada uso
- Para aumentar a velocidade do robô
= Normalizando com o mínimo e o máximo medidos ali, o resto do código não muda.

# Atuadores: motores e PWM
> PWM, Entradas e saídas
Sensores informam; **atuadores** agem. Motores, luzes, válvulas, alto-falantes. O mais importante para um robô é o motor, e o segredo é controlá-lo com um pino que só sabe dizer "ligado" ou "desligado".

## PWM

Ligue e desligue muito rápido, e a potência média fica proporcional ao tempo ligado. Esse tempo é o **ciclo de trabalho**. No Arduino, `analogWrite(pino, 127)` dá cerca de 50%, porque a escala vai de 0 a 255.

```passos A mesma tensão, potências diferentes
100% |‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
> Sempre ligado: força total.
---
 50% |‾‾‾‾‾|_____|‾‾‾‾‾|____
> Metade do tempo: o motor sente a média.
---
 10% |‾|_________|‾|________
> Abaixo de certo valor, o atrito vence e a roda nem gira. É a zona morta.
```

A frequência importa: baixa demais, o motor treme e zumbe; acima de uns 20 kHz, o ouvido não percebe.

## Tipos de motor

| Motor | Você controla | Bom para |
|---|---|---|
| Corrente contínua (DC) | velocidade | rodas |
| DC com encoder | velocidade medida e posição | rodas precisas, EV3 |
| Servo | ângulo, de 0 a 180° | garra, direção |
| Passo | cada passinho | impressora 3D |
| Sem escovas (BLDC) | velocidade alta, com circuito próprio | drones |

O **servo** recebe um pulso a cada 20 ms. A largura diz o ângulo: 1 ms é 0°, 1,5 ms é 90°, 2 ms é 180°.

## Ponte H

Quatro chaves em volta do motor. Fechando um par, ele gira para um lado; o outro par, para o outro.

```texto
      +V                    +V
   S1 /  \ S3            Fechando S1 e S4: gira para a frente
      +--M--+            Fechando S3 e S2: gira para trás
   S2 /  \ S4            Fechando S1 e S2: CURTO! O driver impede.
      GND                   GND
```

## Força ou velocidade: engrenagens

Uma engrenagem de 12 dentes girando uma de 36: a saída gira 3 vezes mais **devagar** e com 3 vezes mais **torque**. Potência não se cria, troca-se.

$ torque = força × distância ao eixo

```python rodar
import math
def robo(rpm_motor, torque_ncm, dentes_motor, dentes_roda, roda_cm):
    r = dentes_roda / dentes_motor
    rpm = rpm_motor / r
    v = math.pi * roda_cm / 100 * rpm / 60
    forca = torque_ncm * r / (roda_cm / 2)
    return v, forca

for nome, a, b in [("direto", 1, 1), ("redução 3:1", 12, 36), ("multiplicação 1:3", 36, 12)]:
    v, f = robo(160, 20, a, b, 5.6)
    print("%-18s %.2f m/s, empurra com %.1f N por roda" % (nome, v, f))
```

Robô de sumô quer força; robô de corrida, velocidade. E a força só serve se a roda não patinar: o limite é o **peso × atrito**.

## Andar reto

Dois motores iguais nunca são iguais. Com 60% nos dois, o robô faz uma curva. A solução é medir com os encoders e corrigir o tempo todo.

```python rodar
def corrida(corrige):
    esq = dir = 0.0
    for t in range(200):
        ajuste = 0.5 * (esq - dir) if corrige else 0
        esq += 0.60 * (60 - ajuste) / 60
        dir += 0.57 * (60 + ajuste) / 60
    return esq - dir

print("sem correção, uma roda andou %.1f cm a mais" % corrida(False))
print("com correção: %.1f cm" % corrida(True))
```

A correção ainda deixou um errinho. A próxima aula explica por quê e como eliminá-lo.

## Odometria

Com os encoders e a geometria, o robô estima onde está. Se as rodas andaram `e` e `d`, e a distância entre elas é `L`:

$ avanço = (e + d) ÷ 2        giro = (d − e) ÷ L

Funciona bem por alguns metros. Cada escorregão vira erro permanente, e por isso robôs se reorientam por marcas, paredes ou câmeras.

?? Um robô de sumô patina ao empurrar, mesmo com motores fortes. Trocar por motores mais fortes ajuda?
== Não. O gargalo é a **aderência**: ele já tem mais força do que o chão aguenta.
== O que ajuda: pneus mais grudentos, mais peso (até o limite da regra), peso sobre as rodas de tração e uma rampa que levante o adversário, transferindo peso para você.

? Um PWM de 30% numa fonte de 10 V equivale, para o motor, a uma tensão média de
+ 3 V
- 7 V
- 30 V
- 10 V
= A média é 30% de 10 V.
? Uma engrenagem de 10 dentes move uma de 40. O eixo de saída
+ gira 4 vezes mais devagar, com 4 vezes mais torque
- gira 4 vezes mais rápido, com mais torque
- gira na mesma velocidade
- gira 4 vezes mais devagar, com menos torque
= O que se perde em velocidade se ganha em força, descontado o atrito.
? Qual motor é o mais indicado para posicionar uma garra em 45°?
+ Servo
- DC comum
- Sem escovas, sem sensor
- Qualquer motor com redução
= Ele recebe o ângulo desejado e o mantém sozinho.

# Tempo e interrupções
> Interrupções, Tempo
`delay(1000)` parece inofensivo. Durante esse segundo, o robô está cego, surdo e paralisado. Programar embarcados é aprender a esperar **sem parar**.

## Nunca durma

Pense em alguém na cozinha: ninguém fica parado olhando a água ferver. Põe a panela no fogo, corta a cebola e, de vez em quando, olha se já ferveu. O programa deve fazer igual: troque "espere 500 ms" por "já se passaram 500 ms?".

```cpp
unsigned long ultimo = 0;
bool aceso = false;

void loop() {
  if (millis() - ultimo >= 500) {
    ultimo = millis();
    aceso = !aceso;
    digitalWrite(13, aceso);
  }
  lerSensores();    // nunca deixa de rodar
  andar();
}
```

Por que `millis() - ultimo` e não `millis() >= ultimo + 500`? Porque o contador de 32 bits **estoura** após 49,7 dias e volta a zero. A subtração sem sinal continua certa na virada; a outra forma trava. Aparelhos já falharam exatamente no 50º dia.

```python rodar
M = 1 << 32
ultimo = M - 200          # pouco antes de estourar
agora = 350               # já deu a volta
print("passaram", (agora - ultimo) % M, "ms de verdade")
print("forma certa:  ", (agora - ultimo) % M >= 500)
print("forma errada: ", agora >= ultimo + 500)
```

## Várias tarefas num laço só

Dê a cada tarefa o seu ritmo:

```python rodar
class Tarefa:
    def __init__(self, nome, periodo):
        self.nome, self.periodo, self.ultimo, self.vezes = nome, periodo, 0, 0
    def tentar(self, agora):
        if agora - self.ultimo >= self.periodo:
            self.ultimo = agora
            self.vezes += 1

tarefas = [Tarefa("controle do motor", 10), Tarefa("ler ultrassom", 60), Tarefa("piscar LED", 500)]
for ms in range(1, 2001):
    for t in tarefas:
        t.tentar(ms)
for t in tarefas:
    print("%-18s %d vezes em 2 s" % (t.nome, t.vezes))
```

## Interrupções

Para o que não pode esperar, o hardware interrompe o programa e chama uma função sua, a **ISR**.

```passos Um pulso do encoder
loop(): calculando a rota...
> O programa está ocupado.
---
loop(): calculando a rota...      pino 2: borda de subida!
> A roda girou um dente.
---
ISR: pulsos++
> Em poucos microssegundos, a função roda e termina.
---
loop(): ...continua de onde parou
> O programa principal nem percebeu.
```

```cpp
volatile long pulsos = 0;

void contar() { pulsos++; }

void setup() {
  attachInterrupt(digitalPinToInterrupt(2), contar, RISING);
}
```

As regras de ouro da ISR:

1. **Curta.** Marque um aviso, conte, saia. Nada de `delay` nem de imprimir.
2. `volatile` nas variáveis divididas com o programa principal: diz ao compilador que o valor pode mudar por fora.
3. **Leitura protegida.** Num chip de 8 bits, ler um `long` leva 4 passos. Se a interrupção cair no meio, você lê metade velha, metade nova. Desligue as interrupções por um instante: `noInterrupts(); long p = pulsos; interrupts();`

## Perguntar ou ser avisado?

- **Pergunte** quando a leitura é regular e lenta: temperatura, posição da linha.
- **Interrompa** quando o evento é raro ou muito rápido: encoder, botão de emergência.

## Dormir de verdade

Um sensor a pilha passa 99,9% do tempo dormindo. O ESP32 acordado, com Wi-Fi, gasta uns 100 mA; em sono profundo, 0,01 mA.

```python rodar
def dias(mah, ma_ativo, ma_dormindo, s_ativo, s_ciclo):
    media = (ma_ativo * s_ativo + ma_dormindo * (s_ciclo - s_ativo)) / s_ciclo
    return mah / media / 24
print("sempre ligado:              %.1f dias" % dias(2000, 100, 100, 600, 600))
print("acorda 3 s a cada 10 min:   %.0f dias" % dias(2000, 100, 0.01, 3, 600))
```

Menos de um dia contra cinco meses, com a mesma pilha.

?? O robô segue a linha bem, mas ao mostrar mensagens na tela ele sai da pista. Por quê?
== Atualizar uma tela pode levar dezenas de milissegundos. Nesse tempo, o controle não roda, e o robô segue às cegas.
== Atualize a tela poucas vezes por segundo, em pedaços, ou deixe o controle numa interrupção de relógio.

? Por que evitar delay em um robô?
+ O programa não lê sensores nem reage enquanto espera
- A placa gasta mais memória a cada segundo de espera parada
- Ele estraga o motor
- Ele só funciona uma vez
= Compare o tempo decorrido com millis e deixe o laço livre.
? O que deve fazer uma rotina de interrupção?
+ O mínimo possível, e terminar rápido
- Todo o processamento do sensor
- Mostrar mensagens na tela
- Esperar o próximo evento
= Enquanto ela roda, o programa principal e outras interrupções ficam parados.
? Para que serve volatile em uma variável alterada por uma interrupção?
+ Obrigar o compilador a ler sempre o valor atual da memória
- Guardar a variável na memória que não se apaga sem energia
- Impedir que ela mude
- Guardar o valor ao desligar
= Sem isso, ele poderia manter uma cópia antiga num registrador.

# Controle: do liga-desliga ao PID
> Controle
Dirigir é olhar o erro (estou saindo da faixa) e corrigir. **Controle** é fazer uma máquina se corrigir sozinha. Nenhum tópico melhora tanto um robô de competição quanto este.

## Malha aberta e fechada

- **Aberta:** "ligue 2 segundos". Não confere o resultado. Torradeira.
- **Fechada:** mede, compara com o desejado e corrige. Ar-condicionado, piloto automático.

$ erro = desejado − medido

## Liga-desliga

"Se vejo branco, viro à direita; se vejo preto, à esquerda." Funciona, em zigue-zague. A correção é sempre máxima, para um erro pequeno ou grande.

## P: proporcional

Corrija na medida do erro.

$ correção = Kp × erro

Erro pequeno, toque leve; erro grande, puxada forte. Com Kp baixo, ele demora a reagir. Com Kp alto, passa do ponto e **oscila**.

## D: derivativo

O D olha a **velocidade** com que o erro muda. Se já está diminuindo depressa, alivie antes de chegar. É um amortecedor.

## I: integral

Só com o P, pode sobrar um erro teimoso: um robô subindo uma rampa precisa de força extra, e o P só dá força se houver erro. O I vai **acumulando** o erro até ele sumir.

$ correção = Kp × erro + Ki × soma dos erros + Kd × variação do erro

@pid

```python rodar
def simular(kp, ki, kd, passos=200):
    pos, vel, soma, antes = 0.0, 0.0, 0.0, 100.0
    alvo, dt, traco = 100.0, 0.05, []
    for i in range(passos):
        erro = alvo - pos
        soma += erro * dt
        forca = kp * erro + ki * soma + kd * (erro - antes) / dt
        antes = erro
        vel += (forca - 60 - 1.0 * vel) * dt     # -60: rampa empurrando para trás
        pos += vel * dt
        traco.append(pos)
    return traco

for nome, k in [("P", (4, 0, 0)), ("PD", (12, 0, 5)), ("PID", (12, 9, 5))]:
    t = simular(*k)
    print("%-4s máximo %5.1f   final %5.1f (alvo 100)" % (nome, max(t), t[-1]))
    print("    ", "".join(" .:-=+*#%@"[max(0, min(9, int(p / 15)))] for p in t[::4]))
```

O P sozinho para antes do alvo, por causa da rampa. O PD chega sem balançar, mas ainda falta um pouco. O PID acerta. Mude os ganhos e rode de novo. É a melhor forma de entender.

```passos Ajustar na pista
Ki = 0, Kd = 0, suba Kp devagar
> Até o robô seguir a linha oscilando um pouco.
---
suba Kd
> Até a oscilação sumir. Se ele tremer, passou do ponto: o D amplifica ruído.
---
suba Ki bem pouco, só se restar um desvio fixo
> A maioria dos seguidores de linha fica ótima só com PD.
---
aumente a velocidade e repita
> Ganhos bons a 30% não são bons a 80%. Mude um de cada vez e anote.
```

## Código para o robô

```cpp
float erro = 50 - lerLinha();              // 50% = borda da linha
float d = erro - erroAnterior;
erroAnterior = erro;
float c = KP * erro + KD * d;
motores(BASE + c, BASE - c);
```

Rode-o em **intervalos fixos**. Se o laço às vezes leva 5 ms e às vezes 50, a derivada fica sem sentido.

## Armadilhas

- **Saturação:** o motor só vai a 100%. Enquanto ele está no limite, o I continua somando, e depois o robô passa muito do ponto. Limite a soma: é o *anti-windup*.
- **Ruído no D:** filtre a leitura antes.
- **Sinal trocado:** se ele foge da linha, inverta o sinal da correção.
- **Bateria:** cheia e fraca pedem ganhos diferentes. Meça a tensão e compense.

?? O seguidor de linha vai bem nas retas e sai nas curvas fechadas. Que mudanças você tentaria, em ordem?
== Reduzir a velocidade quando o erro for grande: `BASE - k × |erro|`. É o ajuste mais eficaz.
== Depois, subir Kp e Kd, e afastar o sensor do eixo das rodas, para ver a curva antes. Por fim, mais sensores, para medir erros maiores.

? O que faz a parte proporcional de um controlador?
+ Corrige na medida do erro atual
- Soma os erros passados
- Prevê a tendência do erro
- Desliga o motor ao chegar
= Erro grande, correção grande; erro pequeno, correção pequena.
? O robô oscila de um lado para o outro da linha. O que tentar primeiro?
+ Diminuir Kp ou aumentar Kd
- Aumentar Ki
- Aumentar Kp
- Aumentar a velocidade
= Kp alto provoca a oscilação, e o D a amortece.
? Para que serve a parte integral?
+ Eliminar um erro pequeno que insiste em permanecer
- Reduzir o ruído do sensor
- Fazer o robô andar mais rápido
- Evitar curvas
= Ela acumula o erro ao longo do tempo até a força ser suficiente.

# Comunicação entre peças
> Comunicação
Um robô moderno tem um chip que fala com sensores, com outro chip, com o computador e com a internet. Cada conversa tem um idioma. Escolher o errado custa pinos, velocidade ou noites de sono.

## Com fio, na mesma placa

**UART** (serial): dois fios cruzados, TX de um no RX do outro. Sem relógio: os dois lados combinam a velocidade antes (9600, 115200). Se discordarem, chega lixo.

**I²C:** dois fios, SDA e SCL, para até uma centena de peças. Cada uma tem um **endereço**. Uma peça comanda e chama as outras pelo número.

**SPI:** rápido, com fios separados para ida e volta, e um fio de seleção por peça.

**CAN:** dois fios torcidos, resistente a ruído. É a rede dos carros. Cada mensagem tem prioridade.

| | Fios | Velocidade | Quantos |
|---|---|---|---|
| UART | 2 | até uns 1 Mb/s | 2 |
| I²C | 2 | 100 a 400 kb/s | dezenas |
| SPI | 3 + 1 por peça | dezenas de Mb/s | poucos |
| CAN | 2 | 1 Mb/s | dezenas |

```passos Lendo um sensor I2C no endereço 0x68
mestre: INÍCIO, 0x68, "vou escrever"
> Todos ouvem. Só o de endereço 0x68 responde.
---
sensor: ACK
> "Estou aqui."
---
mestre: quero o registrador 0x3B
> Diz qual dado interessa.
---
mestre: INÍCIO, 0x68, "vou ler"
sensor: 0x1A  0x2F
> Dois bytes, que juntos formam um número de 16 bits.
---
mestre: NACK, FIM
> Encerra, e o barramento fica livre.
```

## Montar o número

Os bytes chegam separados. Juntá-los errado é um defeito clássico.

```python rodar
def juntar(alto, baixo):
    n = alto << 8 | baixo
    return n - 65536 if n >= 32768 else n

print("0x1A 0x2F ->", juntar(0x1A, 0x2F))
print("0xFF 0x38 ->", juntar(0xFF, 0x38), "(negativo: complemento de dois)")
print("acelerômetro ±2g: %.2f g" % (juntar(0x40, 0x00) / 16384))
```

## Mensagens que se protegem

Num cabo ao lado de um motor, bits se perdem. Um bom pacote tem começo reconhecível, tamanho e verificação.

```python rodar
def crc8(dados):
    c = 0
    for b in dados:
        c ^= b
        for i in range(8):
            c = ((c << 1) ^ 0x07) & 255 if c & 128 else (c << 1) & 255
    return c

def empacotar(dados):
    corpo = [len(dados)] + dados
    return [0xAA] + corpo + [crc8(corpo)]

def abrir(p):
    if p[0] != 0xAA or crc8(p[1:-1]) != p[-1]:
        return "descartado"
    return p[2:-1]

p = empacotar([50, 200, 7])
print([hex(x) for x in p], "->", abrir(p))
p[3] ^= 4
print("com um bit trocado ->", abrir(p))
```

Descartar um pacote ruim é melhor do que obedecer a "ande a 200%".

## Sem fio

| | Alcance | Consumo | Uso |
|---|---|---|---|
| Bluetooth LE | 10 a 50 m | baixo | controle, relógio |
| Wi-Fi | 50 m | alto | dados, internet |
| LoRa | quilômetros | baixo | agricultura, poucos bytes |
| ESP-NOW | 100 m ou mais | médio | placa a placa |

Em competições, há dezenas de redes no ar. **Assuma que a conexão vai cair.** Se passar meio segundo sem mensagem, pare os motores.

## Internet das coisas e MQTT

Um sensor **publica** em `estufa/1/temperatura`. Quem se interessa **assina** `estufa/+/temperatura`. No meio, um servidor (*broker*) distribui. O sensor não sabe quem ouve. É leve, tolera conexões ruins e virou padrão.

Cuidado com a **segurança**: em 2016, o vírus Mirai tomou centenas de milhares de câmeras que ainda usavam a senha de fábrica, e com elas derrubou parte da internet. Senha única por aparelho, conexão cifrada e atualizações não são luxo.

?? Dois sensores iguais têm o mesmo endereço I²C fixo. Como usar os dois?
== Muitos têm um pino que muda o último bit do endereço. Olhe a folha de dados.
== Se não tiver: use um segundo barramento, ou um multiplexador I²C, que liga um sensor de cada vez.

? Quantos fios de dados o I²C usa para vários dispositivos?
+ 2
- 4
- Um por dispositivo
- 8
= SDA (dados) e SCL (relógio). Cada peça é chamada pelo endereço.
? O terminal serial mostra símbolos sem sentido. A causa mais provável é
+ velocidades diferentes nos dois lados
- falta de memória
- endereço errado
- cabo longo demais
= Sem relógio em comum, os dois precisam combinar a mesma taxa.
? No MQTT, como um sensor envia dados a vários interessados?
+ Publica em um tópico, e o broker distribui
- Abre uma conexão com cada um
- Manda uma mensagem por vez para cada endereço
- Grava em um arquivo compartilhado
= Quem publica não precisa conhecer quem assina.

# Tempo real e segurança
> Tempo real, Watchdog
Um airbag que abre certinho, mas meio segundo atrasado, falhou. Em **tempo real**, a resposta certa na hora errada é uma resposta errada.

## Rígido e flexível

- **Rígido** (*hard*): perder o prazo é inaceitável. Freios, marca-passo, avião.
- **Flexível** (*soft*): perder degrada. Vídeo, jogo.

Tempo real não quer dizer **rápido**: quer dizer **previsível**. Uma média de 1 ms com picos de 200 é pior que 5 ms sempre.

## RTOS

Um sistema operacional de tempo real, como o FreeRTOS, dá a cada tarefa uma prioridade. A pronta de maior prioridade **sempre** roda, tirando as outras do caminho.

```cpp
void tarefaControle(void*) {
  TickType_t proximo = xTaskGetTickCount();
  for (;;) {
    controlarMotores();
    vTaskDelayUntil(&proximo, pdMS_TO_TICKS(5));   // exatamente a cada 5 ms
  }
}
```

`vTaskDelayUntil` conta a partir do **horário previsto**, e não do fim do trabalho. Assim o ritmo não escorrega.

## Vai dar tempo?

Some a fração do processador que cada tarefa usa: duração ÷ período.

$ U = C₁/T₁ + C₂/T₂ + …

- **EDF** (prazo mais próximo primeiro): cumpre tudo se U ≤ 1.
- **Rate monotonic** (a mais frequente tem prioridade): garantido se U ≤ n(2^(1/n) - 1), cerca de 69% com muitas tarefas.

```python rodar
def analisar(tarefas):
    u = sum(c / t for _, c, t in tarefas)
    n = len(tarefas)
    limite = n * (2 ** (1 / n) - 1)
    return u, limite

def simular(tarefas, fim):
    falta, linha = {n: 0 for n, _, _ in tarefas}, ""
    for ms in range(fim):
        for n, c, t in tarefas:
            if ms % t == 0:
                if falta[n]: return linha + " <- " + n + " perdeu o prazo"
                falta[n] = c
        prontas = [x for x in tarefas if falta[x[0]]]
        if prontas:
            n = min(prontas, key=lambda x: x[2])[0]
            falta[n] -= 1
            linha += n
        else:
            linha += "."
    return linha

for ts in ([("C", 1, 4), ("S", 2, 6), ("T", 1, 12)], [("C", 2, 4), ("S", 3, 6), ("T", 1, 12)]):
    u, lim = analisar(ts)
    print("uso %.0f%% (garantido até %.0f%%): %s" % (100 * u, 100 * lim, simular(ts, 24)))
```

O pior caso é o que conta. Meça a duração **máxima** das tarefas, com tudo acontecendo junto.

## Watchdog: o cão de guarda

Um contador de hardware que reinicia o chip se ninguém o "alimentar" a tempo.

```passos O cão em ação
contador: 1000... 900... 800...
> Ele desce sozinho.
---
programa: "estou vivo!"  ->  contador: 1000
> A cada volta do laço, o programa o recarrega.
---
programa travado...  contador: 300... 100... 0
> Um raio cósmico, um defeito, um sensor que não responde: o laço parou.
---
REINICIA
> O chip começa de novo. Um robô em Marte não tem ninguém para apertar o botão.
```

Não alimente o cão numa interrupção: ela continua viva mesmo com o programa principal travado. Alimente só depois de conferir que **todas** as tarefas deram sinal.

## Falhar com segurança

Pergunte sempre: **se isto quebrar, o que acontece?**

- Trens param quando falta energia, porque o freio é solto **pela** energia.
- O estado seguro de um robô é motores desligados.
- Aviões têm três computadores e votam.
- Limites físicos: uma chave de emergência que corta a força sem passar pelo programa.

Entre 1985 e 1987, a máquina de radioterapia Therac-25 matou pacientes por causa de uma condição de corrida no software. Modelos anteriores tinham travas mecânicas, retiradas porque "o programa já cuida disso". Virou o exemplo mais estudado do que não fazer.

## Boas práticas

- Verifique se cada leitura é **possível**, e se é recente.
- Desconfie de tudo o que vem de fora.
- Registre o motivo do último reinício.
- Regras de estilo como a MISRA C proíbem construções perigosas.
- Teste desligando fios de propósito.

?? Num robô com RTOS, a tarefa de registro em cartão SD tem prioridade maior que a de controle dos motores. O que pode acontecer?
== Uma gravação no cartão pode demorar 100 ms ou mais. Nesse tempo, o controle fica parado, e o robô sai da pista.
== Prioridade não é importância para as pessoas: é **urgência**. O controle, com prazo curto, fica acima; o registro usa o tempo que sobra.

? O que define um sistema de tempo real?
+ Cumprir prazos de forma previsível
- Ser o mais rápido possível
- Mostrar as horas
- Estar ligado à internet
= A correção depende do resultado e do momento em que ele sai.
? Para que serve o watchdog?
+ Reiniciar o sistema quando o programa trava
- Vigiar a rede contra invasores
- Medir a temperatura do chip
- Aumentar a prioridade das tarefas
= Se não for recarregado a tempo, ele provoca o reinício.
? Uma tarefa de 2 ms roda a cada 10 ms, e outra de 3 ms a cada 15 ms. Qual é o uso do processador?
+ 40%
- 20%
- 50%
- 33%
= 2/10 + 3/15 = 0,2 + 0,2.

# Robótica: saber onde está e para onde ir
> Robótica, Controle
Um robô que segue uma linha reage. Um que cruza uma sala e desvia de cadeiras precisa responder a três perguntas: **onde estou, para onde vou, como chego lá?**

## Onde estou: posição

A posição no plano tem três números: x, y e o ângulo θ, a direção em que ele olha. Com os encoders, atualiza-se a cada instante:

```python rodar
import math
def odometria(passos, L=12.0):
    x = y = t = 0.0
    for e, d in passos:
        avanco, giro = (e + d) / 2, (d - e) / L
        x += avanco * math.cos(t + giro / 2)
        y += avanco * math.sin(t + giro / 2)
        t += giro
    return x, y, math.degrees(t)

lado = [(1, 1)] * 50
curva = [(-math.pi * 12 / 4 / 20, math.pi * 12 / 4 / 20)] * 20
print("quadrado perfeito:  (%.1f, %.1f) %.0f°" % odometria((lado + curva) * 4))
torto = [(1.02 * e, d) for e, d in (lado + curva) * 4]
print("roda 2%% maior:      (%.1f, %.1f) %.0f°" % odometria(torto))
```

Uma roda 2% maior, e o robô termina a uns 10 cm de onde pensa que está, depois de apenas 2 metros. O erro da odometria **só cresce**. É preciso olhar para o mundo.

## Localizar com incerteza

O **filtro de partículas** espalha centenas de palpites pelo mapa. Cada um se move como o robô e é avaliado: "se eu estivesse aqui, o sensor leria isto?". Os bons se multiplicam, os ruins somem.

```passos Um corredor com três portas
P....P..........P....     o robô não sabe onde está
> Palpites espalhados por todo o corredor.
---
sensor: "vejo uma porta"
*....*..........*....
> Sobram os palpites perto das três portas.
---
anda 5 casas, sensor: "outra porta"
.....*...............
> Só um lugar combina com porta, cinco passos e porta. Achou-se.
```

```python rodar
import random
random.seed(2)
mapa = "P....P..........P...."
n = len(mapa)
part = [random.randint(0, n - 1) for i in range(600)]
real = 0
for passo in range(3):
    ve = mapa[real]
    pesos = [0.9 if mapa[p] == ve else 0.1 for p in part]
    total, novas = sum(pesos), []
    for i in range(600):
        r = random.random() * total
        for p, w in zip(part, pesos):
            r -= w
            if r <= 0: break
        novas.append(p)
    part = novas
    melhor = max(range(n), key=part.count)
    print("vê", ve, "| melhor palpite: casa", melhor, "com %d%%" % (100 * part.count(melhor) // 600), "| real:", real)
    anda = 5 if passo == 0 else 0
    real += anda
    part = [min(n - 1, p + anda) for p in part]
```

É Bayes em movimento. Quando o mapa também é desconhecido, faz-se tudo junto: **SLAM**. É o que o robô aspirador executa na primeira volta pela casa.

## Como chego lá: planejar

Divida o mapa em quadrados e use A*, da matéria de Grafos. Engorde os obstáculos com o raio do robô, para tratá-lo como um ponto. Depois, um controlador segue o caminho: mire num ponto um pouco à frente (*pure pursuit*).

E, por cima do plano, uma camada **reativa**: se surgir algo a 10 cm, pare, qualquer que seja o plano.

## Braços: cinemática

- **Direta:** dados os ângulos, onde está a ponta? Fácil.
- **Inversa:** quero a ponta aqui; que ângulos? Pode ter duas soluções (cotovelo para cima ou para baixo) ou nenhuma.

```python rodar
import math
def direta(a, b, L1=10, L2=8):
    return L1 * math.cos(a) + L2 * math.cos(a + b), L1 * math.sin(a) + L2 * math.sin(a + b)

def inversa(x, y, L1=10, L2=8):
    c = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2)
    if abs(c) > 1: return None
    b = math.acos(c)
    a = math.atan2(y, x) - math.atan2(L2 * math.sin(b), L1 + L2 * math.cos(b))
    return a, b

r = inversa(12, 6)
print("ângulos: %.0f° e %.0f°" % (math.degrees(r[0]), math.degrees(r[1])))
print("conferindo: (%.1f, %.1f)" % direta(*r))
print("alvo longe demais:", inversa(30, 0))
```

## Organizar o cérebro

Uma **máquina de estados** resolve a maioria das provas: SEGUIR LINHA, DESVIAR, BUSCAR VÍTIMA, RESGATAR. Robôs de pesquisa usam o **ROS**: cada função é um programa que publica e assina mensagens, como no MQTT.

?? Em uma pista da OBR, o robô desvia do obstáculo por tempo ("vire 1 s, ande 2 s"). Funciona no treino e falha na prova. Por quê?
== Bateria mais cheia ou mais fraca e piso diferente mudam a distância percorrida no mesmo tempo.
== Use giroscópio para o ângulo e encoders para a distância. Medir vence cronometrar.

? Por que a odometria sozinha não basta por longas distâncias?
+ Os pequenos erros se acumulam sem correção
- Os encoders só funcionam parados
- Ela não mede ângulos
- Ela exige internet
= É preciso conferir com o mundo: marcas, paredes, câmera.
? O que calcula a cinemática inversa de um braço?
+ Os ângulos que levam a ponta à posição desejada
- A posição da ponta, dados os ângulos
- A velocidade máxima do motor
- O peso que o braço aguenta
= Pode ter mais de uma resposta, ou nenhuma se o alvo está fora do alcance.
? O que é SLAM?
+ Construir o mapa e se localizar nele ao mesmo tempo
- Um tipo de motor
- Um protocolo de comunicação
- Seguir uma linha em alta velocidade
= Simultaneous Localization and Mapping.

# Internet das coisas: MQTT @11
Cem sensores espalhados por uma fazenda, com pilha e sinal fraco. Se cada um abrir uma página web para contar a temperatura, a pilha dura uma semana. Existe uma língua feita para gente pequena: o **MQTT**.

## Publicar e assinar

Ninguém fala direto com ninguém. Há um **corretor** (*broker*) no meio. Quem mede **publica** em um tópico. Quem se interessa **assina** o tópico.

O sensor não sabe quem está ouvindo, e o painel não sabe quantos sensores existem. Trocar um não mexe no outro.

Tópicos são caminhos: `fazenda/estufa2/temperatura`. Dois curingas ajudam: `+` vale por **um** nível, e `#`, por **todos** os que vêm depois.

```python rodar
def combina(filtro, topico):
    f, t = filtro.split("/"), topico.split("/")
    for i, parte in enumerate(f):
        if parte == "#": return True
        if i >= len(t) or parte not in ("+", t[i]): return False
    return len(f) == len(t)
topicos = ["fazenda/estufa1/temperatura", "fazenda/estufa2/temperatura", "fazenda/estufa2/umidade", "casa/sala/temperatura"]
for filtro in ["fazenda/+/temperatura", "fazenda/estufa2/#", "+/+/temperatura", "#"]:
    print("%s ouve %s" % (filtro + " " * (24 - len(filtro)), [t for t in topicos if combina(filtro, t)]))
```

## Detalhes que fazem diferença

```ligar O recurso e para que serve
QoS 0 = manda e esquece
QoS 1 = chega ao menos uma vez, talvez em dobro
QoS 2 = chega uma vez, com mais mensagens de controle
mensagem retida = quem assina agora recebe logo o último valor
testamento (last will) = o corretor avisa se o aparelho sumir
```

O **testamento** é uma ideia linda. Ao conectar, o aparelho deixa uma mensagem com o corretor: "se eu desaparecer, publique `estufa2/estado: caiu`". Um sensor mudo fica diferente de um sensor sem novidade.

## Mandar menos

A pilha se gasta no **rádio**. Só mande quando mudar o bastante, e um sinal de vida de vez em quando:

```python rodar
import math
leituras = [22 + 3 * math.sin(t / 90) + 0.1 * math.sin(t * 7) for t in range(720)]      # uma por minuto, meio dia
def enviar(minimo, silencio):
    ultimo, quando, n = None, 0, 0
    for t, v in enumerate(leituras):
        if ultimo is None or abs(v - ultimo) >= minimo or t - quando >= silencio:
            ultimo, quando, n = v, t, n + 1
    return n
print("mandar sempre:                      ", enviar(0, 1))
print("se mudar 0,5 grau, ou a cada 1 hora:", enviar(0.5, 60))
```

Perde-se quase nada de informação, e a pilha dura muitas vezes mais.

## Qual rádio?

```classificar Que rádio combina?
Wi-Fi: câmera ligada na tomada; tela de senha do laboratório
Bluetooth de baixa energia: pulseira que fala com o celular; etiqueta para achar chaves
LoRa: sensor de umidade a 5 km da sede; rastreador de gado com pilha para anos
```

O LoRa manda poucos bytes, bem longe, gastando pouquíssimo. Não serve para foto.

## Segurança não é opcional

Aparelhos baratos com a senha de fábrica já formaram exércitos de máquinas invadidas. Em 2016, a rede Mirai usou câmeras e roteadores para derrubar grandes sites. O mínimo: senha única por aparelho, conexão cifrada (TLS), cada um só publica no **seu** tópico, e uma forma de **atualizar** o programa a distância, com assinatura.

?? A bomba de irrigação liga quando recebe `ligar` pelo MQTT e desliga com `desligar`. A rede cai logo depois do primeiro. O que pode acontecer?
== A bomba fica ligada até alagar tudo.
== O aparelho precisa de uma regra **local**: sem ordem nova em 10 minutos, desliga. Segurança não pode depender da rede.

? No MQTT, quem distribui as mensagens é
+ o corretor
- cada sensor
- o painel
- o roteador de Wi-Fi
= Os aparelhos só conhecem o corretor e os tópicos.
? O filtro casa/+/luz corresponde a
+ casa/sala/luz
- casa/sala/teto/luz
- casa/luz
- rua/sala/luz
= O + substitui exatamente um nível.
? O "testamento" de um aparelho serve para
+ avisar os outros quando ele desconecta sem se despedir
- guardar a senha
- apagar os dados antigos
- aumentar o alcance do rádio
= O corretor publica a mensagem combinada em caso de queda.

# Dormir para durar: energia @12
O controle remoto da TV usa as mesmas pilhas há três anos. O seu protótipo gastou uma bateria em um dia. Os dois têm um microcontrolador. A diferença é que um deles passa a vida **dormindo**.

## A conta

$ duração (horas) = capacidade (mAh) ÷ corrente média (mA)

O que manda é a corrente **média**. Acordado, um módulo com Wi-Fi puxa perto de 100 mA. Em sono profundo, uns 0,01 mA: **dez mil vezes** menos.

```python rodar
def dura(nome, acordado_s, ciclo_s, ativo=100, sono=0.01, bateria=2000):
    media = (acordado_s * ativo + (ciclo_s - acordado_s) * sono) / ciclo_s
    h = bateria / media
    print("%s média %7.3f mA -> %s" % (nome + " " * (34 - len(nome)), media, "%.0f horas" % h if h < 72 else "%.0f dias" % (h / 24)))
dura("sempre ligado", 60, 60)
dura("4 s a cada minuto", 4, 60)
dura("4 s a cada 15 minutos", 4, 900)
dura("1 s a cada 15 minutos", 1, 900)
dura("idem, com um LED de 2 mA aceso", 1, 900, sono=2.01)
```

A última linha é a lição mais dolorida: um LEDzinho de "ligado" jogou fora quase tudo que se ganhou. Em aparelho que dorme, o que gasta é o que **esqueceram** aceso: LED, regulador de tensão, sensor alimentado à toa.

## Os modos de sono

```ligar O modo e o que continua funcionando
ativo = tudo
sono leve = memória mantida, acorda em instantes
sono profundo = só um relógio e poucos bytes de memória
desligado = nada; volta como se fosse a primeira vez
```

Do sono profundo, o programa **recomeça** do início. As variáveis somem, salvo as guardadas em uma memória especial. Seu código deve começar perguntando: "acabei de ser ligado ou acordei?".

## Quem acorda

- o **relógio** interno, depois de um tempo;
- um **pino**, quando alguém aperta um botão ou a porta abre;
- outro chip, menor, que vigia por ele.

Acordar por **evento** é melhor que perguntar a toda hora. A porta abre três vezes por dia; não há por que conferir mil.

```ordenar texto A vida de um sensor econômico
Acordar pelo relógio
Ligar a alimentação do sensor
Esperar estabilizar e medir
Desligar o sensor
Se mudou o bastante, ligar o rádio e enviar
Desligar o rádio e anotar o último valor
Voltar ao sono profundo
```

## A bateria de verdade

A capacidade escrita na etiqueta vale em boas condições. No frio, cai. No fim da carga, a tensão baixa, e o rádio, que pede um **pico** de corrente, derruba o circuito: ele reinicia no meio do envio, tenta de novo, e mata a pilha. Um capacitor perto do rádio segura o pico. E há a **autodescarga**: parada, uma bateria também se esvazia.

Projete com folga de uns 30%.

```classificar Economiza bateria?
Ajuda muito: juntar dez medidas e mandar de uma vez; desligar o sensor entre leituras; tirar o LED de ligado
Quase não ajuda: trocar um if por outro mais rápido; escolher uma cor de fio; medir com mais casas decimais
```

?? O sensor dura 200 dias na conta e durou 20 no campo. Por onde investigar?
== Meça a corrente **dormindo**, com um amperímetro que leia microampères. Quase sempre algo não dorme.
== Depois, o rádio: com sinal fraco, ele tenta várias vezes e fica muito mais tempo ligado que no laboratório.

? Uma bateria de 1000 mAh alimenta um circuito de média 2 mA por cerca de
+ 500 horas
- 2000 horas
- 50 horas
- 1000 horas
= 1000 ÷ 2.
? Ao acordar do sono profundo, o programa
+ recomeça do início, sem as variáveis comuns
- continua na linha em que parou
- perde a gravação
- fica mais rápido
= Só o que foi guardado na memória especial sobrevive.
? Em um aparelho que dorme 99,9% do tempo, a duração é muito afetada
+ pelo consumo durante o sono
- pela velocidade do processador
- pelo tamanho do código
- pela cor da caixa
= Um pequeno consumo constante domina a média.

# Limpar o sinal: filtros @13
O sensor de distância diz 30, 31, 30, **212**, 29, 31. Tem uma parede aparecendo e sumindo? Não. Tem ruído. Antes de decidir, é preciso limpar. E todo filtro cobra um preço: **atraso**.

## Três filtros que resolvem quase tudo

- **Média móvel:** a média das últimas n leituras. Suaviza o tremor.
- **Mediana:** o valor do meio das últimas n. Mata o valor absurdo **sem deixar rastro**.
- **Exponencial:** `y += a × (novo − y)`. Usa uma variável só.

```python rodar
import random
random.seed(5)
real = [30.0] * 20 + [80.0] * 20
lido = [r + random.uniform(-2, 2) for r in real]
lido[8] = 212; lido[14] = 0; lido[31] = 212
def media(v, n): return [sum(v[max(0, i - n + 1):i + 1]) / len(v[max(0, i - n + 1):i + 1]) for i in range(len(v))]
def mediana(v, n): return [sorted(v[max(0, i - n + 1):i + 1])[len(v[max(0, i - n + 1):i + 1]) // 2] for i in range(len(v))]
def exponencial(v, a):
    y, s = v[0], []
    for x in v:
        y += a * (x - y)
        s.append(y)
    return s
def julgar(nome, v):
    pior = max(abs(a - b) for i, (a, b) in enumerate(zip(v, real)) if 5 <= i < 20 or i >= 28)
    atraso = next(i for i in range(20, 40) if v[i] > 70) - 20
    print("%s pior erro parado %6.1f   atraso na mudança %d leituras" % (nome + " " * (20 - len(nome)), pior, atraso))
julgar("sem filtro", lido)
julgar("média de 5", media(lido, 5))
julgar("mediana de 5", mediana(lido, 5))
julgar("exponencial 0,3", exponencial(lido, 0.3))
```

Contra o pico isolado, a **mediana** é imbatível: a média espalha o erro por cinco leituras, e a mediana o ignora. Todas atrasam na mudança de verdade. Um robô que filtra demais bate na parede com um gráfico lindo.

## Escolher

```classificar Que filtro usar?
Mediana: ultrassom que às vezes devolve um valor maluco; contato com mau encaixe
Média ou exponencial: temperatura com tremor pequeno; peso oscilando na balança
Nenhum, corrija a causa: fio solto; leitura que piora quando o motor liga; sensor alimentado com tensão errada
```

A terceira linha é a mais importante. Filtro no programa não substitui um capacitor no motor nem um fio bem soldado.

Uma combinação comum: mediana de 3 primeiro, exponencial depois.

## Juntar sensores

O **giroscópio** é preciso no instante e **escorrega** com o tempo. O **acelerômetro** treme muito e não escorrega. O **filtro complementar** pega o melhor de cada um:

$ ângulo = 0,98 × (ângulo + giro × dt) + 0,02 × ângulo do acelerômetro

```python rodar
import random
random.seed(1)
dt, so_giro, junto = 0.01, 0.0, 0.0
for passo in range(3000):                    # 30 segundos parado em 10 graus
    giro = 0.5 + random.uniform(-1, 1)       # devia ser zero: tem desvio de 0,5 grau por segundo
    acel = 10 + random.uniform(-6, 6)
    so_giro += giro * dt
    junto = 0.98 * (junto + giro * dt) + 0.02 * acel
print("o robô está em 10 graus")
print("só o giroscópio diz   %.1f (e piora a cada segundo)" % (10 + so_giro))
print("só o acelerômetro diz %.1f agora (treme 6 para cada lado)" % acel)
print("os dois juntos dizem  %.1f" % junto)
```

O **filtro de Kalman** é a versão completa dessa ideia: ajusta sozinho o peso de cada sensor pela confiança em cada um. Levou a Apollo à Lua e está em todo celular.

```ligar O sintoma e a causa provável
um valor absurdo de vez em quando = eco perdido ou interferência
ruído só com os motores ligados = alimentação compartilhada
valor que sobe devagar o dia todo = aquecimento do sensor
tudo deslocado sempre a mesma quantia = falta de calibração
```

?? O seguidor de linha ficou estável com média de 20 leituras a cada 10 ms, mas passou a sair nas curvas fechadas. Por quê?
== A média atrasa cerca de metade da janela: 100 ms. A 50 cm/s, o robô reage 5 cm depois.
== Diminua a janela, leia mais rápido, ou ande mais devagar. Não há filtro sem atraso.

? Para eliminar um valor absurdo isolado, o filtro mais indicado é
+ a mediana
- a média
- a soma
- nenhum serve
= A média é puxada pelo valor, e a mediana o ignora.
? Aumentar a janela de uma média móvel
+ suaviza mais e atrasa mais a resposta
- acelera a resposta
- elimina o atraso
- não muda nada
= É o preço de todo filtro.
? O filtro complementar combina giroscópio e acelerômetro porque
+ um é bom no curto prazo, e o outro, no longo
- os dois têm o mesmo defeito
- um deles é opcional
- os dois medem temperatura
= O defeito de um é corrigido pelo outro.

# Projeto: do pedido ao robô na pista
> Robótica, Controle, Conceitos
Hora de montar um seguidor de linha completo, com as decisões que uma equipe toma, e o que quase todo mundo erra na primeira competição.

## Passo 1: ler o regulamento

Antes de qualquer peça. Tamanho máximo, tempo, o que pontua, o que desclassifica. Escreva numa folha: "o que vale mais pontos por esforço?". Um robô simples que completa 80% **sempre** ganha de um genial que funciona às vezes.

## Passo 2: escolhas de projeto

| Decisão | Opção A | Opção B |
|---|---|---|
| Sensor de linha | 1 ou 2 de cor, simples | barra com 5 a 8, vê a curva antes |
| Tração | 2 rodas e apoio, ágil | 4 rodas, melhor em rampa |
| Centro de massa | baixo | alto tomba na rampa |
| Sensor longe do eixo | antecipa a curva | mais sensível a balanço |

## Passo 3: ler a posição com vários sensores

A **média ponderada** dá um número contínuo, melhor que "esquerda, centro, direita".

$ posição = soma(peso × leitura) ÷ soma(leituras)

```python rodar
pesos = [-20, -10, 0, 10, 20]
def posicao(l):
    s = sum(l)
    return None if s < 50 else sum(p * x for p, x in zip(pesos, l)) / s

for nome, l in [("centro", [0, 5, 95, 5, 0]), ("um pouco à direita", [0, 0, 60, 70, 0]),
                ("bem à direita", [0, 0, 0, 30, 90]), ("perdeu a linha", [2, 3, 1, 4, 2]),
                ("cruzamento", [95, 97, 96, 98, 95])]:
    p = posicao(l)
    print("%-19s" % nome, "sem linha" if p is None else "%.1f" % p, "| soma", sum(l))
```

A **soma** ajuda a reconhecer situações: quase zero é lacuna; muito alta é cruzamento.

## Passo 4: simular o conjunto

Uma pista, um robô com PD, e a pergunta: até que velocidade ele aguenta?

```python rodar
import math
def linha_x(y): return 12 * math.sin(y / 14)

def volta(vel, kp, kd):
    x, y, ang, antes, dt = 0.0, 0.0, 0.7, 0.0, 0.02
    pior = 0
    for i in range(4000):
        sx, sy = x + 6 * math.sin(ang), y + 6 * math.cos(ang)
        erro = linha_x(sy) - sx
        if abs(erro) > 8: return "saiu da pista em y = %.0f" % y
        giro = kp * erro + kd * (erro - antes) / dt
        antes = erro
        ang += max(-6, min(6, giro)) * dt
        x += vel * math.sin(ang) * dt
        y += vel * math.cos(ang) * dt
        if i > 50: pior = max(pior, abs(erro))
        if y > 180: return "completou em %.1f s, pior desvio %.1f cm" % (i * dt, pior)
    return "não terminou"

for v in [20, 70, 150]:
    print("%d cm/s  só P: %s" % (v, volta(v, 0.8, 0)))
    print("         PD:   %s" % volta(v, 2.5, 0.08))
```

A 150 cm/s, nem o PD segura: ou se melhoram os ganhos, ou se reduz a velocidade nas curvas. Teste seus próprios ganhos. Cinquenta tentativas aqui custam dois minutos; na pista, uma tarde.

## Passo 5: a máquina de estados

```passos Tratando o inesperado
SEGUIR
> O estado normal, com PD.
---
SEGUIR --sem linha--> LACUNA: siga reto até 20 cm
> Pode ser uma falha proposital na pista. Não entre em pânico.
---
LACUNA --não achou--> PROCURAR: volte ao último lado em que viu a linha
> Guardar o sinal do último erro vale ouro.
---
SEGUIR --verde--> VIRAR
SEGUIR --obstáculo--> CONTORNAR
> Cada situação da prova vira um estado, com entrada, saída e tempo máximo.
```

O **tempo máximo** em cada estado evita que ele gire para sempre.

## Passo 6: testar como um profissional

- Mude **uma coisa por vez** e anote num caderno.
- Rode dez vezes. Se falha duas, a taxa é 80%, não "funciona".
- Teste com bateria cheia e fraca, luz acesa e apagada.
- Grave em vídeo, em câmera lenta.
- Guarde cada versão boa no Git, com data. Na véspera, congele: nada de ideias novas.

## Passo 7: no dia

Leve cópias de peças, cabos, baterias carregadas e o programa em dois lugares. Calibre no local. Tenha uma lista de conferência: rodas firmes, cabos presos, programa certo, bateria. Pilotos com vinte anos de voo usam uma.

## Leve ao laboratório

No Lab LACOR você pode montar e programar um robô, testar em pistas com ladrilhos da OBR e colocá-lo no sumô, com blocos ou Python. Pegue o PD desta aula e veja o que muda quando há peso, atrito e bateria.

?? Faltam dois dias para a prova. O robô faz 70% da pista com regularidade. Um colega propõe refazer o código com visão computacional para chegar a 100%. O que você decide?
== Não agora. Dois dias não bastam para algo novo ficar confiável, e o risco é chegar com 0%.
== Use o tempo para descobrir **por que** falha nos 30%: talvez uma única curva. Guarde a visão para depois da prova, num ramo separado do Git.

? A soma das leituras de uma barra de sensores de linha está quase em zero. O que isso indica?
+ O robô não está vendo a linha
- O robô está parado em um cruzamento
- A linha está no centro
- A bateria acabou
= Nenhum sensor detecta preto. Pode ser uma lacuna ou a perda da pista.
? Ao ajustar um robô, qual é a melhor prática?
+ Mudar um parâmetro por vez e anotar o resultado
- Mudar tudo de uma vez para ganhar tempo
- Testar uma única vez cada versão
- Ajustar só no dia da prova
= Mudando vários juntos, você não sabe qual fez diferença.
? Por que dar um tempo máximo a cada estado do robô?
+ Para ele não ficar preso se a condição esperada nunca ocorrer
- Para economizar memória
- Porque o regulamento obriga
- Para que os motores tenham tempo de esfriar entre os movimentos
= Um sensor que falha não pode paralisar o robô pelo resto da prova.
