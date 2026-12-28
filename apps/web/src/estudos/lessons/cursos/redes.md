mercado: Todo sistema hoje é distribuído pela rede. Saber ler um traçado, entender DNS, portas e TLS resolve boa parte dos problemas de infraestrutura e abre portas para nuvem e segurança.
referencias:
- James Kurose e Keith Ross. **Redes de computadores e a internet**. Começa pelos aplicativos e desce as camadas.
- Andrew Tanenbaum, Nick Feamster e David Wetherall. **Redes de computadores**. O outro grande clássico.
- Larry Peterson e Bruce Davie. [Computer Networks: A Systems Approach](https://book.systemsapproach.org/). Livro livre, em inglês.
- [NIC.br](https://nic.br/), com cursos e materiais em português sobre a internet no Brasil.

# Como a internet funciona
> Conceitos
Você toca num vídeo, e ele começa. Entre o toque e a imagem, dados atravessaram cabos no fundo do mar, passaram por uns vinte equipamentos e voltaram, em menos de um décimo de segundo. Ninguém está no comando disso tudo. Como funciona?

## Uma rede de redes

A internet não é uma coisa só. São dezenas de milhares de redes independentes (provedores, universidades, empresas) que combinaram falar a mesma língua. Em casa, você está na borda. No meio, provedores se ligam uns aos outros, muitas vezes num **ponto de troca de tráfego**. O IX.br, em São Paulo, é um dos maiores do mundo.

## Pacotes

Na telefonia antiga, uma ligação reservava um fio do começo ao fim. A internet faz diferente: **corta** a mensagem em pacotes de uns 1.500 bytes, cada um com o endereço de destino, e os solta na rede. Cada um pode seguir um caminho.

```passos Enviando uma foto
foto: 4.500 bytes
> Grande demais para ir de uma vez.
---
[1|1500] [2|1500] [3|1500]
> Três pacotes, numerados e endereçados.
---
[1] --> roteador A --> roteador B --> destino
[2] --> roteador A --> roteador C --> destino
> Podem ir por caminhos diferentes.
---
chegaram: [1] [3] [2]
> Fora de ordem, ou com algum perdido.
---
[1] [2] [3] = foto
> O destino reordena e pede de novo o que faltar.
```

A vantagem: muita gente divide os mesmos cabos, e, se um caminho cai, usa-se outro. O preço: nada é garantido. A rede faz o **melhor esforço**.

## Latência e largura de banda

- **Largura de banda:** quantos bits por segundo cabem. A largura da estrada.
- **Latência:** quanto demora para chegar. O comprimento dela.

Um caminhão cheio de discos tem uma banda enorme e uma latência péssima. Num jogo on-line, a latência manda; ao baixar um filme, a banda.

Quatro atrasos se somam a cada trecho: **processar** o cabeçalho, esperar na **fila**, **transmitir** os bits (tamanho ÷ banda) e **propagar** (distância ÷ velocidade). Na fibra, a luz anda a 200 mil km/s. Aracaju a Lisboa são uns 6.500 km: 33 ms só de ida, e **nenhum plano melhor muda isso**.

```python rodar
def tempo(tamanho_mb, banda_mbps, km):
    ida = km / 200000 * 1000
    return 2 * ida, tamanho_mb * 8 / banda_mbps * 1000

for nome, mb, banda, km in [("mensagem, 100 Mb/s, 6500 km", 0.001, 100, 6500),
                            ("mensagem, 1 Gb/s, 6500 km", 0.001, 1000, 6500),
                            ("filme, 100 Mb/s, 6500 km", 2000, 100, 6500),
                            ("filme, 1 Gb/s, 6500 km", 2000, 1000, 6500)]:
    prop, trans = tempo(mb, banda, km)
    print("%-29s ida e volta %.0f ms + envio %.1f ms" % (nome, prop, trans))
```

Para a mensagem, decuplicar a banda não muda quase nada. Para o filme, muda tudo.

## Bits e bytes

Provedores anunciam mega**bits**; o computador mostra mega**bytes**. Divida por 8: 400 Mb/s são 50 MB/s, na melhor das hipóteses.

## Quem faz o quê

| Equipamento | Função |
|---|---|
| Placa de rede | liga o aparelho |
| Switch | liga aparelhos da mesma rede |
| Ponto de acesso | faz o mesmo, sem fio |
| Roteador | liga redes diferentes |
| Modem ou ONT | adapta ao cabo do provedor |

A caixinha da sua casa costuma ser tudo isso junto.

?? Por que uma videochamada trava mesmo com o teste de velocidade mostrando 300 Mb/s?
== Uma chamada usa uns 3 Mb/s: banda sobra. O problema costuma ser a **variação** do atraso (*jitter*) ou perda de pacotes, comuns num Wi-Fi fraco.
== Também pode ser alguém enviando um arquivo grande e enchendo a fila do roteador. Teste com cabo.

? O que é largura de banda?
+ Quantos bits por segundo o caminho consegue transportar
- O tempo que um pacote leva para chegar
- O número de aparelhos na rede
- O comprimento do cabo
= O tempo de chegada é a latência.
? Um plano de 200 Mb/s baixa, no máximo, quantos megabytes por segundo?
+ 25
- 200
- 20
- 1600
= 200 ÷ 8.
? Por que dividir as mensagens em pacotes?
+ Para muitos dividirem os cabos e um trecho perdido ser reenviado sozinho
- Para a mensagem ocupar menos bytes
- Para que ninguém consiga lê-la
- Para que cada roteador do caminho guarde uma parte diferente da mensagem
= Reservar um circuito inteiro por conversa desperdiçaria a rede nos silêncios.

# Camadas: OSI e TCP/IP
> Modelo OSI
Mandar uma carta envolve quem escreve, os Correios, o caminhão, a estrada. Quem escreve não precisa saber que caminhão será usado. As redes usam a mesma ideia: **camadas**, cada uma cuidando de um problema e confiando na de baixo.

@camadas

## Os dois modelos

| OSI (7) | TCP/IP | Problema que resolve | Exemplos |
|---|---|---|---|
| 7 Aplicação | Aplicação | o que os programas dizem | HTTP, DNS, SMTP |
| 6 Apresentação | Aplicação | formato, cifra | TLS, JPEG |
| 5 Sessão | Aplicação | manter a conversa | |
| 4 Transporte | Transporte | de programa a programa | TCP, UDP |
| 3 Rede | Internet | de máquina a máquina, pelo mundo | IP, ICMP |
| 2 Enlace | Acesso | até o vizinho, no mesmo cabo | Ethernet, Wi-Fi |
| 1 Física | Acesso | bits em sinais | cabo, fibra, rádio |

O OSI é usado para **falar** ("isso é um problema de camada 2"); o TCP/IP é o que de fato roda.

## Encapsular

Cada camada põe o seu envelope em volta do que recebeu. No destino, cada uma abre o seu.

```passos Um pedido de página descendo as camadas
[GET /estudos]
> A aplicação escreve o pedido.
---
[TCP porta 443 | GET /estudos]
> O transporte diz para qual programa vai, e numera.
---
[IP 104.16.1.1 | TCP | GET /estudos]
> A rede põe o endereço da máquina de destino.
---
[MAC do roteador | IP | TCP | GET /estudos | verificação]
> O enlace endereça o próximo vizinho.
---
~~~~ sinais no ar ou no cabo ~~~~
> A física transforma tudo em sinal. A cada roteador, só o envelope de fora é trocado.
```

```python rodar
def descer(dado, camadas):
    for nome, cab in camadas:
        dado = "[" + cab + "|" + dado + "]"
        print("%-11s %3d bytes  %s" % (nome, len(dado), dado))
    return dado

def subir(p):
    while p.startswith("["):
        cab, p = p[1:-1].split("|", 1)
        print("retira", cab)
    return p

p = descer("oi", [("transporte", "TCP:443"), ("rede", "IP:10.0.0.9"), ("enlace", "MAC:7c:1e")])
print("entregue:", subir(p))
```

O custo: os cabeçalhos somam uns 54 bytes por pacote. Num pacote de 1.500, 4%; numa tecla enviada sozinha, 98%.

## Por que camadas são uma boa ideia

- Trocar o Wi-Fi pelo cabo não exige mudar o navegador.
- Criar um aplicativo novo não exige mudar os roteadores.
- Dá para testar cada parte.

É a **abstração** de sempre: uma interface firme e uma implementação livre. O IP é a cintura fina da ampulheta: em cima, milhares de aplicações; embaixo, dezenas de tecnologias; no meio, um só protocolo.

## Diagnosticar de baixo para cima

Quando "a internet caiu", suba as camadas:

1. **Física e enlace:** o cabo está ligado? O Wi-Fi conectou?
2. **Rede:** `ipconfig` mostra um endereço? `ping 192.168.0.1` (roteador) responde? E `ping 1.1.1.1` (internet)?
3. **Nomes:** `nslookup lab-lacor.pages.dev` devolve um endereço?
4. **Transporte:** a porta está aberta?
5. **Aplicação:** o site dá erro só para você?

Se o ping no 1.1.1.1 funciona e o nome não resolve, é DNS. É quase sempre DNS.

## Ver com os próprios olhos

O **Wireshark** mostra cada pacote, camada por camada. Capture por dez segundos, abra um site e procure `dns` e `tls`. Use apenas na **sua** rede: espiar a dos outros é crime.

?? O roteador de casa lê o endereço IP; o switch, só o MAC. Em que camada cada um trabalha, e o que isso implica?
== O switch, na 2: entrega dentro da mesma rede. O roteador, na 3: escolhe o caminho entre redes.
== Implica que um computador e um switch sozinhos bastam para uma rede local, mas para sair dela é preciso um roteador.

? Em que camada do modelo OSI está o protocolo IP?
+ Rede
- Transporte
- Enlace
- Aplicação
= A camada 3 cuida do endereçamento e do caminho entre redes.
? O que muda no pacote a cada roteador do caminho?
+ O cabeçalho da camada de enlace
- O endereço IP de destino
- O conteúdo da aplicação
- A porta de destino
= O MAC indica só o próximo vizinho. O IP de destino permanece até o fim.
? O ping em 1.1.1.1 funciona, mas nenhum site abre pelo nome. Qual é o suspeito?
+ O DNS
- O cabo
- O roteador desligado
- O navegador
= A rede está boa. Falta traduzir nomes em endereços.

# A rede local: Ethernet e Wi-Fi
> Enlace, Equipamentos
Antes de atravessar o mundo, um pacote precisa atravessar a sala. É o trabalho da camada de enlace: entregar ao vizinho, no mesmo cabo ou no mesmo ar.

## Endereço MAC

Cada placa tem um endereço de 48 bits, como `7C:1E:52:0A:9B:33`, gravado de fábrica. Os primeiros 24 bits identificam o fabricante. Ele só vale na rede local. É como o nome da pessoa dentro de casa; o IP é o endereço da rua.

## Como o switch aprende

Ninguém configura um switch comum. Ele observa.

```passos A tabela do switch
tabela: vazia
> Acabou de ser ligado.
---
A (porta 1) envia para C
tabela: A -> porta 1        repassa a TODAS as outras portas
> Aprendeu onde está A. Como não conhece C, inunda.
---
C (porta 3) responde a A
tabela: A -> 1, C -> 3      envia só à porta 1
> Aprendeu C, e já sabe onde está A.
---
A envia para C de novo      envia só à porta 3
> Agora a conversa é particular. Entradas antigas são esquecidas em alguns minutos.
```

```python rodar
class Switch:
    def __init__(self, portas):
        self.portas, self.tabela = portas, {}
    def quadro(self, porta, de, para):
        self.tabela[de] = porta
        if para in self.tabela and para != "TODOS":
            return "porta %d" % self.tabela[para]
        return "inunda " + str([p for p in range(1, self.portas + 1) if p != porta])

s = Switch(4)
for porta, de, para in [(1, "A", "C"), (3, "C", "A"), (1, "A", "C"), (2, "B", "TODOS")]:
    print("%s -> %-5s: %s" % (de, para, s.quadro(porta, de, para)))
```

O antigo **hub** repetia tudo para todos, sempre. Ninguém mais usa.

## ARP: do IP ao MAC

Você quer falar com 192.168.0.7, que está na mesma rede. Qual é o MAC dele? Grite: "quem tem 192.168.0.7?". Ele responde. Isso é o **ARP**. A resposta fica guardada (`arp -a` mostra).

E se o destino estiver fora da rede? Você pergunta o MAC do **roteador** e entrega a ele.

O ARP confia em qualquer resposta. Um invasor na mesma rede pode dizer "sou eu o roteador" e ver tudo passar. É uma das razões para usar conexões cifradas até no Wi-Fi do shopping.

## Dividir o meio

Se dois falam juntos no mesmo ar, ninguém entende.

- **Ethernet antiga (CSMA/CD):** escute antes de falar; se colidir, pare e espere um tempo **aleatório**, que dobra a cada nova colisão. Com switches, cada cabo é exclusivo, e as colisões acabaram.
- **Wi-Fi (CSMA/CA):** quem transmite não consegue ouvir a colisão. Então **evita**: espera um tempo aleatório antes, e o destino confirma cada quadro.

É por isso que o Wi-Fi entrega metade, ou menos, da velocidade anunciada, e piora com muita gente.

```python rodar
import random
random.seed(1)
def disputa(estacoes, rodadas=3000):
    ok = 0
    for r in range(rodadas):
        sorteios = [random.randint(0, 15) for i in range(estacoes)]
        ok += sorteios.count(min(sorteios)) == 1
    return 100 * ok / rodadas
for n in [2, 5, 20, 50]:
    print("%2d aparelhos: %.0f%% das disputas sem colisão" % (n, disputa(n)))
```

## Wi-Fi na prática

- **2,4 GHz:** vai mais longe, atravessa paredes, é congestionado. Só três canais não se sobrepõem: 1, 6 e 11.
- **5 e 6 GHz:** mais rápido, menor alcance.
- Ponha o roteador no alto, no centro da casa, longe do micro-ondas, que vaza em 2,4 GHz.
- Use **WPA2 ou WPA3**, com uma senha longa. O WEP se quebra em minutos.

## VLAN

Um switch gerenciável pode ser dividido em redes separadas, por programação. Alunos numa, administração noutra, câmeras numa terceira. Uma não vê a outra, mesmo no mesmo equipamento.

## Laços

Ligue dois switches com **dois** cabos, e um aviso para todos gira para sempre, multiplicando-se, até derrubar a rede: é a tempestade de broadcast. O protocolo **Spanning Tree** desliga os caminhos a mais. É uma árvore geradora, da matéria de Grafos.

?? Numa competição com 40 equipes, os robôs perdem a conexão Wi-Fi o tempo todo. O que fazer?
== O ar é compartilhado, e todos disputam os mesmos canais. Use 5 GHz, ou programe o robô para não depender da rede durante a prova.
== E sempre com proteção: sem mensagem por meio segundo, motores parados.

? Como um switch descobre em que porta está cada aparelho?
+ Olhando o endereço de origem dos quadros que recebe
- Perguntando ao roteador
- Por uma lista configurada na fábrica
- Pelo endereço IP
= Cada quadro recebido ensina: "este MAC está nesta porta".
? Para que serve o ARP?
+ Descobrir o MAC correspondente a um IP da rede local
- Traduzir o nome de um site para o endereço IP do servidor
- Dar endereços aos aparelhos
- Cifrar a conexão
= Nomes são com o DNS; a distribuição de endereços, com o DHCP.
? Por que o Wi-Fi evita colisões em vez de detectá-las?
+ Quem transmite não consegue ouvir os outros ao mesmo tempo
- Porque no ar não há colisões
- Para gastar menos bateria
- Porque só um aparelho pode se conectar
= O próprio sinal encobre o dos demais. Por isso há espera aleatória e confirmação.

# Endereços IP e sub-redes
> Endereçamento
Todo aparelho na internet precisa de um endereço. O IPv4 usa 32 bits, escritos como quatro números: 192.168.0.10. Essa aula ensina a conta que mais assusta em redes, e que é só lógica binária.

## Rede e aparelho

Um endereço tem duas partes, como rua e número. A **máscara** diz onde uma termina e a outra começa. `/24` significa: os primeiros 24 bits são a rede.

```passos 192.168.10.77/24
192.168.10.77  =  11000000.10101000.00001010.01001101
> O endereço em binário.
---
/24            =  11111111.11111111.11111111.00000000  = 255.255.255.0
> 24 uns seguidos de 8 zeros.
---
rede           =  11000000.10101000.00001010.00000000  = 192.168.10.0
> "E" bit a bit: onde a máscara tem 1, copia; onde tem 0, zera.
---
difusão        =  11000000.10101000.00001010.11111111  = 192.168.10.255
> Todos os bits do aparelho em 1: fala com todos.
---
aparelhos: 192.168.10.1 a 192.168.10.254
> 2^8 = 256 endereços, menos esses dois: 254.
```

Dois aparelhos estão na mesma rede se têm a mesma parte de rede. Se sim, falam direto. Se não, passam pelo **gateway**, o roteador.

## Dividir uma rede

Você tem 192.168.10.0/24 e quer quatro redes. Pegue 2 bits do aparelho: /26. Cada uma tem 2⁶ = 64 endereços, 62 úteis.

| Rede | Primeiro | Último | Difusão |
|---|---|---|---|
| 192.168.10.0/26 | .1 | .62 | .63 |
| 192.168.10.64/26 | .65 | .126 | .127 |
| 192.168.10.128/26 | .129 | .190 | .191 |
| 192.168.10.192/26 | .193 | .254 | .255 |

**Truque:** o tamanho do salto é 256 menos o último número da máscara. /26 é 255.255.255.192, e 256 - 192 = 64. As redes começam em 0, 64, 128, 192.

```python rodar
def ip_num(s):
    n = 0
    for p in s.split("."): n = n << 8 | int(p)
    return n
def num_ip(n): return ".".join(str(n >> d & 255) for d in (24, 16, 8, 0))

def analisar(cidr):
    ip, p = cidr.split("/")
    p = int(p)
    m = (0xFFFFFFFF << (32 - p)) & 0xFFFFFFFF
    rede = ip_num(ip) & m
    dif = rede | (~m & 0xFFFFFFFF)
    return num_ip(m), num_ip(rede), num_ip(rede + 1), num_ip(dif - 1), num_ip(dif), dif - rede - 1

for c in ["192.168.10.77/24", "192.168.10.77/26", "10.5.130.9/20"]:
    m, r, a, b, d, q = analisar(c)
    print(c, "\n  máscara", m, "| rede", r, "| difusão", d, "\n  de", a, "a", b, "=", q, "aparelhos")
```

Use-o para conferir seus exercícios.

## Endereços especiais

| Faixa | Uso |
|---|---|
| 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 | privados: repetem-se em toda casa |
| 127.0.0.1 | esta própria máquina |
| 169.254.x.x | "não consegui endereço": o DHCP falhou |

## DHCP: ganhar um endereço

Ao conectar, seu aparelho grita "alguém me dá um endereço?". O servidor oferece, o aparelho aceita, o servidor confirma. Vêm juntos a máscara, o gateway e o DNS. É um **empréstimo**, com prazo.

## NAT: muitos atrás de um

São 4,3 bilhões de endereços IPv4 para muito mais aparelhos. O roteador de casa usa **um** endereço público para todos. Ele anota "a porta 50321 lá fora corresponde ao notebook, porta 40112" e troca os endereços na ida e na volta.

Efeito colateral: de fora, ninguém inicia uma conversa com um aparelho seu. Isso protege um pouco e atrapalha quem quer hospedar um jogo.

## IPv6

128 bits: `2001:db8::1`. São 340 undecilhões, o bastante para dar milhares de endereços a cada grão de areia. Dispensa o NAT. Já responde por cerca de metade dos acessos no Brasil. `::` abrevia uma sequência de zeros, e só pode aparecer uma vez.

?? Um computador tem 192.168.1.50/24, e a impressora, 192.168.2.10/24. Estão no mesmo switch. Eles se falam?
== Não diretamente. As redes são diferentes (1.0 e 2.0), então o computador manda ao gateway.
== Sem um roteador que conheça as duas, não funciona. Estar no mesmo cabo não basta.

? Quantos aparelhos cabem em uma rede /27?
+ 30
- 32
- 27
- 62
= 2⁵ = 32, menos o endereço de rede e o de difusão.
? Qual é o endereço de rede de 172.16.5.200/25?
+ 172.16.5.128
- 172.16.5.0
- 172.16.5.200
- 172.16.5.192
= Com /25, o salto é 128. 200 está na faixa que começa em 128.
? Seu computador mostra o endereço 169.254.33.7. O que isso sugere?
+ Ele não recebeu endereço do DHCP
- Ele está na internet, com IP público
- O DNS falhou
- A rede usa IPv6
= É um endereço que o próprio sistema inventa quando ninguém responde.

# Roteamento
> Roteamento
Nenhum roteador conhece a internet inteira. Cada um sabe só o **próximo passo**. Ainda assim, os pacotes chegam. É como pedir informação na rua: cada pessoa aponta a direção.

## A tabela

```texto
destino            próximo passo     interface
192.168.0.0/24     direto            eth0
10.20.0.0/16       10.1.1.2          eth1
10.20.30.0/24      10.1.1.6          eth2
0.0.0.0/0          200.1.1.1         eth3     <- rota padrão
```

Para 10.20.30.7, servem três linhas. Vence a **mais específica**, a de prefixo mais longo: /24. A `0.0.0.0/0` serve para tudo e só é usada quando nada mais combina.

```python rodar
def num(s):
    n = 0
    for p in s.split("."): n = n << 8 | int(p)
    return n

tabela = [("192.168.0.0/24", "direto"), ("10.20.0.0/16", "10.1.1.2"),
          ("10.20.30.0/24", "10.1.1.6"), ("0.0.0.0/0", "200.1.1.1")]

def rota(ip):
    melhor = None
    for cidr, prox in tabela:
        rede, p = cidr.split("/")
        d = 32 - int(p)
        if num(ip) >> d == num(rede) >> d and (melhor is None or int(p) > melhor[0]):
            melhor = (int(p), cidr, prox)
    return melhor[1:]

for ip in ["192.168.0.9", "10.20.99.1", "10.20.30.7", "8.8.8.8"]:
    print("%-12s ->" % ip, *rota(ip))
```

## Quem preenche a tabela?

**À mão** (rota estática), em redes pequenas. Ou por protocolos, em que os roteadores conversam.

**Vetor de distância** (RIP). Cada um conta aos vizinhos: "chego a X em 3 saltos". Quem ouve soma 1. É o Bellman-Ford distribuído.

**Estado de enlace** (OSPF). Cada um conta a **todos** quem são seus vizinhos. Com o mapa completo, cada um roda **Dijkstra**. Reage mais rápido e exige mais memória.

```passos Vetor de distância se espalhando
A --- B --- C --- D        todos querem chegar a D
D: 0
> No começo, só D sabe.
---
C: 1 (por D)
> D avisa C.
---
C: 1     B: 2 (por C)
> C avisa B.
---
C: 1     B: 2     A: 3 (por B)
> Em três rodadas, todos sabem o caminho.
---
C --X-- D      B diz: "eu chego em 2". C acredita: 3. B então: 4...
> O enlace cai, e a mentira circula. É a contagem até o infinito. O RIP considera 16 como inalcançável.
```

## Entre provedores: BGP

Dentro de uma rede, busca-se o caminho mais curto. Entre empresas, entram dinheiro e política. O **BGP** anuncia **caminhos**: "chego a este bloco passando por A, B e C", e cada um aplica suas preferências.

Ele se baseia em confiança. Em 2008, um provedor do Paquistão tentou bloquear o YouTube no país e, por engano, anunciou ao mundo que era o caminho para ele. O site sumiu por duas horas. Em 2021, um erro de configuração fez o Facebook apagar as próprias rotas e desaparecer por seis horas, crachás dos prédios inclusive.

## Não girar para sempre

Todo pacote carrega um contador, o **TTL**. Cada roteador diminui 1. Em zero, ele é descartado e o remetente recebe um aviso.

O comando `tracert` (Windows) ou `traceroute` usa isso com malícia: manda pacotes com TTL 1, 2, 3… e anota quem reclama.

```python rodar
caminho = ["192.168.0.1", "100.64.0.1", "187.16.2.9", "200.219.140.7", "destino"]
def enviar(ttl):
    for salto in caminho:
        ttl -= 1
        if salto == "destino": return "cheguei"
        if ttl == 0: return "expirou em " + salto
for t in range(1, 6):
    print("TTL", t, "->", enviar(t))
```

Rode `tracert lab-lacor.pages.dev` no seu computador e veja por onde você passa.

?? Num traceroute, o quinto salto mostra `* * *`, e os seguintes respondem normalmente. Há um problema ali?
== Não necessariamente. Muitos roteadores são configurados para não responder, ou respondem com baixa prioridade.
== Se os saltos **depois** dele chegam bem, o tráfego está passando. Preocupe-se quando o atraso aumenta num ponto e continua alto até o fim.

? Duas rotas servem para o destino: 10.0.0.0/8 e 10.5.0.0/16. Qual é usada para 10.5.1.1?
+ 10.5.0.0/16
- 10.0.0.0/8
- As duas, alternadamente
- A que foi cadastrada primeiro
= Vence o prefixo mais longo, que é o mais específico.
? Para que serve o TTL de um pacote?
+ Impedir que ele circule para sempre em caso de laço
- Dizer em quantos segundos ele deve chegar ao destino
- Definir sua prioridade
- Cifrar o conteúdo
= Cada roteador diminui 1, e em zero o pacote é descartado.
? Qual protocolo troca rotas entre provedores diferentes?
+ BGP
- OSPF
- ARP
- DHCP
= OSPF e RIP trabalham dentro de uma mesma organização.

# Transporte: TCP e UDP
> Transporte, TCP, Portas
O IP leva um pacote de máquina a máquina, sem garantia nenhuma. Mas quem conversa são **programas**, e a maioria quer receber tudo, em ordem, uma vez só. É aí que entra o transporte.

## Portas

Um servidor tem um endereço e vários programas. A **porta**, de 0 a 65535, diz qual.

| Porta | Serviço |
|---|---|
| 22 | SSH |
| 53 | DNS |
| 80 / 443 | HTTP / HTTPS |
| 25, 587 | envio de e-mail |
| 5432 | PostgreSQL |

Uma conexão é identificada por **quatro** números: IP e porta de cada lado. Assim, mil pessoas usam a porta 443 do mesmo servidor sem se misturar.

## UDP: mande e esqueça

Cabeçalho de 8 bytes. Sem conexão, sem confirmação, sem ordem. Ótimo quando chegar tarde é pior que não chegar: voz, jogos, DNS.

## TCP: a carta registrada

**Aperto de mão em três passos.**

```passos Abrindo uma conexão
cliente ---- SYN, seq=100 ----> servidor
> "Quero conversar. Vou numerar a partir de 100."
---
cliente <--- SYN+ACK, seq=300, ack=101 --- servidor
> "Aceito. Recebi até 100, espero o 101. Eu começo em 300."
---
cliente ---- ACK, ack=301 ----> servidor
> "Combinado." Já se passou uma ida e volta antes do primeiro byte útil.
```

**Confiabilidade.** Cada byte é numerado. O destino confirma o que recebeu ("espero o 501"). Se a confirmação não vem a tempo, reenvia. Se três confirmações repetidas pedem o mesmo pedaço, reenvia sem esperar o relógio.

**Controle de fluxo.** O destino diz quanto espaço tem (a **janela**). Um servidor potente não afoga um celular.

**Controle de congestionamento.** E se o gargalo estiver no meio? Ninguém avisa. O TCP deduz pelas perdas: começa devagar, dobra a cada ida e volta, depois cresce de um em um; se perde, corta pela metade.

```python rodar
janela, limite, historico = 1, 32, []
for volta in range(26):
    historico.append(janela)
    if janela > 40:
        limite = janela // 2
        janela = limite
    elif janela < limite:
        janela *= 2
    else:
        janela += 1
for t in range(0, 26):
    print("%2d %s" % (t, "#" * historico[t]))
```

É o famoso dente de serra. Na década de 1980, sem isso, a internet chegou a entrar em colapso: todos reenviavam ao mesmo tempo.

## A janela e a distância

Se você envia um pedaço e espera a confirmação, o cabo fica vazio na maior parte do tempo. O ideal é ter "no ar" uma quantidade igual a **banda × ida e volta**.

```python rodar
def vazao(janela_kb, rtt_ms): return janela_kb * 8 / rtt_ms
for rtt in [5, 40, 200]:
    print("janela 64 KB, ida e volta %3d ms: no máximo %.1f Mb/s" % (rtt, vazao(64, rtt)))
```

Um plano de 500 Mb/s não acelera um download de longe com janela pequena.

## QUIC

O Google criou, e o HTTP/3 adotou: um transporte sobre UDP que junta o aperto de mão com a criptografia, em uma só volta, e evita que a perda de um pacote atrase as outras partes da página. A conexão sobrevive até à troca do Wi-Fi pelo 4G.

| | TCP | UDP |
|---|---|---|
| Garante entrega e ordem | sim | não |
| Abre conexão | sim | não |
| Cabeçalho | 20 bytes ou mais | 8 bytes |
| Uso | web, e-mail, arquivos | voz, jogos, DNS |

?? Um jogo de tiro envia a posição dos jogadores 60 vezes por segundo. Por que UDP?
== Se a posição do quadro 100 se perde, já existe a do 101, mais atual. Reenviar a velha seria inútil, e o TCP ainda seguraria as novas até ela chegar.
== Já a mensagem "o jogador morreu" precisa chegar. Muitos jogos criam sua própria confirmação sobre UDP só para o que importa.

? Qual é a sequência de abertura de uma conexão TCP?
+ SYN, SYN+ACK, ACK
- ACK, SYN, FIN
- GET, OK, FIN
- SYN, SYN, ACK
= Três mensagens, com que os dois lados combinam os números iniciais.
? O que o TCP faz ao perceber perda de pacotes?
+ Reenvia e diminui o ritmo
- Aumenta o ritmo para compensar
- Encerra a conexão
- Passa a usar UDP
= Perda é tratada como sinal de rede congestionada.
? Para que servem as portas?
+ Identificar qual programa da máquina deve receber os dados
- Identificar em que cabo a máquina está ligada na rede
- Medir a velocidade
- Escolher o caminho dos pacotes
= O IP leva à máquina, e a porta, ao programa.

# DNS: a agenda da internet
> Conceitos, Portas
Você digita um nome; a rede precisa de um número. Quem traduz é o **DNS**, um dos maiores bancos de dados distribuídos do mundo, em que ninguém tem a lista completa.

## Uma árvore

Leia de trás para a frente: `lab-lacor.pages.dev`. Primeiro a **raiz**, depois `.dev`, depois `pages`, depois `lab-lacor`.

```passos A primeira visita a um site
navegador -> cache do computador: não sei
> Cada nível guarda respostas. Ninguém sabia desta.
---
resolvedor (do provedor ou 1.1.1.1) -> raiz: "quem cuida de .dev?"
> Há 13 endereços de servidores raiz, com mais de mil cópias pelo mundo.
---
resolvedor -> servidor do .dev: "quem cuida de pages.dev?"
> A raiz só indica o próximo.
---
resolvedor -> servidor de pages.dev: "e lab-lacor?"
> Este é o que tem autoridade sobre o nome.
---
resposta: 172.66.x.x, válida por 300 segundos
> O resolvedor guarda, e responde na hora aos próximos.
```

```python rodar
mundo = {
    ".": {"br": "ns-br", "dev": "ns-dev"},
    "ns-br": {"com.br": "ns-combr"}, "ns-combr": {"lacor.com.br": "ns-lacor"},
    "ns-lacor": {"www.lacor.com.br": "200.1.2.3"},
}
cache, consultas = {}, 0

def resolver(nome):
    global consultas
    if nome in cache: return cache[nome] + " (do cache)"
    servidor, partes = ".", nome.split(".")
    for i in range(len(partes) - 1, -1, -1):
        zona = ".".join(partes[i:])
        consultas += 1
        if zona in mundo.get(servidor, {}): servidor = mundo[servidor][zona]
        else: return "NXDOMAIN: não existe"
    cache[nome] = servidor
    return servidor

for n in ["www.lacor.com.br", "www.lacor.com.br", "x.lacor.com.br"]:
    print(n, "->", resolver(n), "| consultas até agora:", consultas)
```

## Tipos de registro

| Tipo | Diz |
|---|---|
| A / AAAA | o IPv4 / IPv6 do nome |
| CNAME | este nome é um apelido de outro |
| MX | quem recebe e-mails do domínio |
| TXT | texto livre: prova de posse, SPF contra falsificação de e-mail |
| NS | quem tem autoridade |

Experimente: `nslookup -type=mx gmail.com`.

## O TTL, de novo

Aqui, TTL é o prazo de validade da resposta. Longo: menos consultas, mudanças demoram. Vai trocar de servidor? Baixe o TTL para 60 segundos **um dia antes**. A famosa "propagação" nada mais é do que caches vencendo.

## Segurança

- O DNS comum viaja **aberto**, por UDP, porta 53. O provedor vê todos os sites que você procura, e alguém no caminho pode mentir.
- **DoH e DoT** cifram a consulta.
- **DNSSEC** assina as respostas: prova que não foram alteradas.
- Nomes parecidos (`rnicrosoft.com`, com r e n) são a base de muitos golpes. Olhe a barra de endereço com atenção.

## Mais do que traduzir

Um mesmo nome pode devolver endereços diferentes: para dividir a carga ou para mandar cada pessoa ao servidor mais perto. É assim que uma **CDN** funciona: cópias do site em centenas de cidades. Este laboratório é servido por uma.

## Registrar um domínio

No Brasil, `.br` se registra no Registro.br, por cerca de 40 reais ao ano. Você ganha o direito de dizer que servidores têm autoridade sobre o nome. Ative a verificação em duas etapas: quem toma seu domínio toma seu site e seus e-mails.

?? Você trocou o site de servidor. No seu computador já aparece o novo, e um colega ainda vê o antigo. Está quebrado?
== Não: o resolvedor dele ainda tem a resposta antiga em cache, dentro do prazo.
== Mantenha os dois servidores funcionando até o TTL antigo vencer, e ninguém verá um erro.

? O que faz o DNS?
+ Traduz nomes em endereços IP
- Distribui endereços IP na rede local
- Cifra as páginas
- Escolhe a rota dos pacotes
= Distribuir endereços é tarefa do DHCP.
? Que registro indica para onde vão os e-mails de um domínio?
+ MX
- A
- CNAME
- NS
= MX vem de mail exchange.
? Antes de mudar um site de servidor, por que reduzir o TTL do DNS?
+ Para as respostas antigas saírem logo dos caches
- Para o site ficar mais rápido
- Para gastar menos memória no servidor
- Para impedir ataques
= Com prazo curto, todos passam a consultar o novo endereço em pouco tempo.

# HTTP: a língua da web
> Conceitos, Transporte
Todo site e quase todo aplicativo conversam em **HTTP**: um pedido, uma resposta. É um protocolo de texto, tão simples que você consegue ler e escrever à mão.

## O pedido e a resposta

```texto
GET /estudos/ HTTP/1.1           HTTP/1.1 200 OK
Host: lab-lacor.pages.dev        Content-Type: text/html; charset=utf-8
Accept-Language: pt-BR           Cache-Control: max-age=300
                                 Content-Length: 5120

                                 <!DOCTYPE html>...
```

Primeira linha, cabeçalhos, uma linha em branco e o corpo.

## Métodos

| Método | Intenção | Repetir causa estrago? |
|---|---|---|
| GET | ler | não |
| POST | criar, enviar | pode duplicar |
| PUT | substituir | não |
| PATCH | alterar parte | depende |
| DELETE | apagar | não |

A última coluna é a **idempotência**: fazer duas vezes dá no mesmo que fazer uma. Se a conexão cai no meio de um GET, tente de novo sem medo. No meio de um POST de pagamento, cuidado: envie junto um identificador único para o servidor reconhecer a repetição.

## Códigos

- **2xx:** deu certo. 200 OK, 201 criado, 204 sem conteúdo.
- **3xx:** vá para outro lugar. 301 mudou para sempre, 304 use a sua cópia.
- **4xx:** erro **seu**. 400 pedido malformado, 401 identifique-se, 403 proibido, 404 não existe, 429 muitos pedidos.
- **5xx:** erro **do servidor**. 500, 502, 503.

```python rodar
paginas = {"/": "bem-vindo", "/admin": "painel"}
def servidor(pedido):
    linhas = pedido.split("\r\n")
    partes = linhas[0].split(" ")
    if len(partes) != 3: return "400 Bad Request"
    metodo, caminho, _ = partes
    cab = {}
    for l in linhas[1:]:
        if ": " in l:
            k, v = l.split(": ", 1)
            cab[k.lower()] = v
    if caminho not in paginas: return "404 Not Found"
    if metodo != "GET": return "405 Method Not Allowed"
    if caminho == "/admin" and "authorization" not in cab: return "401 Unauthorized"
    return "200 OK | " + paginas[caminho]

for p in ["GET / HTTP/1.1\r\nHost: x", "GET /nada HTTP/1.1\r\n", "DELETE / HTTP/1.1\r\n",
          "GET /admin HTTP/1.1\r\n", "oi"]:
    print("%-28s ->" % p.split("\r\n")[0], servidor(p))
```

## Sem memória

O HTTP não lembra de você entre um pedido e outro. Quem cria a lembrança é o **cookie**: o servidor manda um, o navegador o devolve em toda visita. Marque os de login com `HttpOnly` (o JavaScript da página não lê), `Secure` (só em HTTPS) e `SameSite`.

## Cache

O pedido mais rápido é o que não acontece. `Cache-Control: max-age=31536000, immutable` diz: guarde por um ano. Como atualizar, então? Mudando o **nome** do arquivo a cada versão, como em `app-8f3c2.js`. Este laboratório faz assim.

## HTTPS

HTTP dentro de um túnel cifrado pelo **TLS**. Ele garante três coisas:

```passos O que o TLS faz na abertura
cliente -> servidor: "oi, conheço estas cifras" + metade de uma chave
> Chega sem nenhum segredo, e tudo bem.
---
servidor -> cliente: a outra metade + certificado
> O certificado diz "sou mesmo lab-lacor.pages.dev", assinado por uma autoridade em que o navegador confia.
---
os dois calculam a mesma chave secreta, sem nunca tê-la enviado
> Matemática modular. Você viu a ideia em Discreta e verá mais em Segurança.
---
daqui em diante, tudo cifrado
> Ninguém no caminho lê nem altera. No TLS 1.3, isso leva uma única ida e volta.
```

O cadeado diz que a conexão é **privada**, e não que o site é **honesto**. Golpistas também têm certificado.

## Versões

- **HTTP/1.1:** um pedido por vez em cada conexão.
- **HTTP/2:** muitos ao mesmo tempo, cabeçalhos compactados.
- **HTTP/3:** o mesmo, sobre QUIC.

E para conversar nos dois sentidos, em tempo real, existe o **WebSocket**: a conexão começa em HTTP e continua aberta. O sumô com amigos deste laboratório usa um canal assim.

?? Um site funciona no computador, mas um script em Python recebe 403. O que pode ser?
== O servidor pode recusar pedidos sem cookie de sessão ou que se identificam como robô (cabeçalho `User-Agent`).
== Compare os cabeçalhos dos dois na aba Rede do navegador. E leia as regras do site: se ele não quer robôs, procure uma API oficial.

? Qual código indica que a página não foi encontrada?
+ 404
- 500
- 200
- 301
= Família 4xx: o pedido tem um problema. A 5xx é falha do servidor.
? Qual método é o mais seguro de repetir após uma falha de rede?
+ GET
- POST
- PATCH
- Nenhum
= Ele só lê. Repetir um POST pode criar dois registros.
? O cadeado do HTTPS garante que
+ a conexão é cifrada até aquele endereço
- o site é honesto
- o site não tem vírus
- seus dados não serão guardados
= Um site de golpe também pode ter HTTPS. Confira o nome do domínio.

# Desempenho e diagnóstico
> Desempenho, TCP
"Está lento" é a reclamação mais comum e a menos útil. Esta aula é um método para descobrir **onde** o tempo está indo.

## Decompor o tempo

Abra as ferramentas do navegador (F12), aba **Rede**, e clique num arquivo. O tempo aparece dividido:

```passos Abrindo uma página distante, ida e volta de 120 ms
DNS          30 ms
> Traduzir o nome.
---
DNS + TCP    30 + 120 ms
> Uma ida e volta só para apertar as mãos.
---
DNS + TCP + TLS    30 + 120 + 120 ms
> Mais uma para combinar a chave.
---
... + espera do servidor    30 + 120 + 120 + 120 + 80 ms
> O pedido vai, o servidor pensa 80 ms, e o primeiro byte volta.
---
470 ms antes de aparecer qualquer coisa
> 360 deles são distância. Um servidor mais rápido só mexeria nos 80.
```

```python rodar
def pagina(rtt, servidor, kb, mbps, arquivos, versao):
    abertura = {1: 3, 2: 2, 3: 1}[versao] * rtt
    paralelos = 6 if versao == 1 else 100
    rodadas = -(-arquivos // paralelos)
    return abertura + rtt + servidor + rodadas * rtt + kb * 8 / mbps

base = dict(rtt=120, servidor=80, kb=1500, mbps=50, arquivos=40)
def mostra(nome, **m):
    v = 1
    d = dict(base)
    d.update(m)
    v = d.pop("versao", 1)
    print("%-34s %.0f ms" % (nome, pagina(versao=v, **d)))
mostra("como está")
mostra("internet 10 vezes mais rápida", mbps=500)
mostra("servidor 2 vezes mais rápido", servidor=40)
mostra("CDN perto (ida e volta 15 ms)", rtt=15)
mostra("HTTP/3", versao=3)
mostra("CDN + HTTP/3 + metade dos arquivos", rtt=15, versao=3, arquivos=20)
```

O modelo é simplificado, mas a lição é real: **a distância domina**. Aproximar o conteúdo e fazer menos viagens rendem mais que comprar banda.

## Ferramentas

| Pergunta | Comando |
|---|---|
| Responde? Quanto demora? | `ping` |
| Por onde passa? | `tracert` |
| O nome resolve? | `nslookup` |
| Que conexões estão abertas? | `netstat -ano` |
| O que o servidor devolve? | `curl -v https://…` |
| O que passa no cabo? | Wireshark |

## Perda de pacotes

1% parece pouco. Para o TCP, é um desastre, porque cada perda corta o ritmo pela metade. A vazão máxima segue, aproximadamente:

$ vazão ≈ 1,22 × tamanho do pacote ÷ (ida e volta × √perda)

```python rodar
def mathis(rtt_ms, perda): return 1.22 * 1460 * 8 / (rtt_ms / 1000 * perda ** 0.5) / 1e6
for perda in [0.0001, 0.001, 0.01]:
    print("perda de %.2f%% a 50 ms: até %.1f Mb/s" % (perda * 100, mathis(50, perda)))
```

## A fila escondida

Alguém começa a enviar um arquivo, e o ping sobe de 20 para 600 ms. O roteador tem uma fila grande demais, e seus pacotes esperam atrás dos outros. É o **bufferbloat**. Roteadores com SQM ou QoS resolvem, mantendo a fila curta.

## Medir direito

- Meça várias vezes, em horários diferentes.
- Olhe a mediana e o p95, não a média.
- Compare com cabo e com Wi-Fi.
- Troque uma coisa por vez.
- Teste até um servidor **perto** e um **longe**.

## Um roteiro para "o site está lento"

1. Está lento para todos ou só para mim?
2. Sempre ou em certos horários?
3. Que linha da aba Rede é a mais comprida? É espera (servidor) ou download (tamanho)?
4. São muitos arquivos pequenos? Imagens gigantes?
5. O que mudou desde que estava bom?

A quinta pergunta resolve metade dos casos.

?? Uma empresa em Aracaju usa um sistema num servidor em Tóquio, com ida e volta de 300 ms. Cada tela faz 20 consultas, uma após a outra. Quanto demora, e o que fazer?
== 20 × 300 = 6 segundos por tela, com qualquer internet.
== Juntar as 20 numa só, ou fazê-las em paralelo, leva a 0,3 s. Mudar o servidor para São Paulo (30 ms) leva a 0,6 s sem tocar no código.

? Um arquivo pequeno demora muito, com ida e volta de 200 ms. O que mais ajudaria?
+ Aproximar o servidor, usando uma CDN
- Contratar mais largura de banda
- Usar um cabo mais grosso
- Aumentar o tamanho do arquivo
= O tempo é quase todo distância, e não quantidade de dados.
? O que o comando tracert mostra?
+ Os roteadores por onde os pacotes passam
- Os programas abertos
- A senha do Wi-Fi
- O tamanho das páginas
= Ele usa o TTL para que cada salto se revele.
? O ping sobe muito quando alguém envia um arquivo grande. Qual é a causa provável?
+ A fila do roteador ficou cheia
- O DNS falhou
- O endereço IP mudou
- O cabo se partiu
= Os pacotes esperam atrás do envio. Chama-se bufferbloat.

# Compartilhar um endereço: NAT, DHCP e IPv6 @11
Sua casa tem oito aparelhos ligados e **um** endereço na internet. Como a resposta do vídeo volta para a TV e a da conversa para o celular? Um truque dos anos 1990, feito para ser provisório, segura a internet até hoje.

## Ganhar um endereço: DHCP

O celular entra no Wi-Fi e não sabe nada. Ele grita para todos, e o roteador responde:

```ordenar texto A conversa do DHCP
Descobrir: "tem alguém que dá endereço?"
Oferta: "que tal 192.168.0.23?"
Pedido: "quero esse mesmo"
Confirmação: "é seu por 24 horas, e a saída é 192.168.0.1"
```

Vem emprestado, com prazo. E, junto, a máscara, a porta de saída e o servidor DNS. Aparelho com endereço `169.254.x.x` é sinal de que **ninguém respondeu**.

## NAT: a recepção do prédio

Endereços como 192.168.x.x e 10.x.x.x são **privados**: não circulam na internet. O roteador troca o endereço interno pelo público e **anota** em uma tabela, usando a porta para lembrar:

```python rodar
publico, tabela, proxima = "177.20.5.9", {}, 40001
def sair(ip, porta, destino):
    global proxima
    for p, dono in tabela.items():
        if dono == (ip, porta): return p
    tabela[proxima] = (ip, porta)
    proxima += 1
    return proxima - 1
def voltar(porta): return tabela.get(porta, "descarta: ninguém pediu isso")
for ip, porta, destino in [("192.168.0.10", 5000, "vídeo"), ("192.168.0.23", 5000, "conversa"), ("192.168.0.10", 5001, "jogo")]:
    print("%s:%d -> %s sai como %s:%d" % (ip, porta, destino, publico, sair(ip, porta, destino)))
print("resposta em 40002 vai para", voltar(40002))
print("visita em 55555:", voltar(55555))
```

Dois aparelhos usaram a mesma porta 5000, e não houve confusão. E a última linha mostra um efeito colateral: quem vem de fora **sem ser chamado** não entra. Para um servidor em casa, é preciso abrir a porta à mão (redirecionamento).

Não confunda com segurança completa: quem você **chama** consegue responder o que quiser.

## Dois NATs

Muitos provedores põem **outro** NAT na rua inteira (CGNAT). Aí, nem abrindo a porta do seu roteador alguém chega. É a causa de muito "não consigo hospedar o jogo".

## IPv6: endereço para todos

O IPv4 tem 32 bits: 4,3 bilhões, já esgotados. O IPv6 tem **128**:

```python rodar
print("IPv4:", 2 ** 32)
print("IPv6:", 2 ** 128)
def encurtar(ip):
    partes = [p.lstrip("0") or "0" for p in ip.split(":")]
    melhor, ini = 0, -1
    for i in range(8):
        n = 0
        while i + n < 8 and partes[i + n] == "0": n += 1
        if n > melhor: melhor, ini = n, i
    if melhor < 2: return ":".join(partes)
    return ":".join(partes[:ini]) + "::" + ":".join(partes[ini + melhor:])
for ip in ["2001:0db8:0000:0000:0000:0000:0000:0001", "fe80:0000:0000:0000:02aa:00ff:fe28:9c5a", "0000:0000:0000:0000:0000:0000:0000:0001"]:
    print(ip, "=", encurtar(ip))
```

O `::` esconde uma sequência de zeros e só pode aparecer **uma** vez.

Com IPv6, cada aparelho tem o seu endereço público, e o NAT some. Quem protege passa a ser o **firewall**, de propósito, e não por acaso.

```ligar O endereço e o que ele é
192.168.0.23 = privado, da rede de casa
127.0.0.1 = eu mesmo
169.254.10.4 = não consegui um endereço
fe80::1 = IPv6 que só vale no enlace local
8.8.8.8 = público
```

```classificar O endereço circula na internet?
Público: 8.8.8.8; 200.17.40.5; 2001:4860:4860::8888
Só local: 10.0.0.7; 172.16.5.1; 192.168.1.1
```

?? Dois computadores na mesma rede têm o IP 192.168.0.50. O que acontece, e como apareceu isso?
== Os dois brigam: ora um funciona, ora outro.
== Alguém pôs o endereço à mão, dentro da faixa que o DHCP distribui. Reserve o endereço no roteador ou use um fora da faixa.

? O NAT distingue os aparelhos da casa usando
+ a porta anotada em uma tabela
- o nome do aparelho
- a cor do cabo
- a velocidade
= Cada conversa sai por uma porta pública diferente.
? Um endereço 169.254.x.x indica que
+ o aparelho não recebeu endereço do DHCP
- a internet está rápida
- o aparelho é um servidor
- o IPv6 está ligado
= Ele se deu um endereço por conta própria.
? No IPv6, o "::" representa
+ uma sequência de grupos de zeros
- um erro de digitação
- o fim do endereço
- a porta
= Só pode ser usado uma vez, para não haver dúvida.

# Muralhas e túneis: firewall, VPN e TLS @12
O café tem Wi-Fi grátis. Quem mais está ouvindo? Que portas do seu computador estão abertas? A segurança de redes tem três ferramentas principais, e cada uma protege de uma coisa **diferente**.

## Firewall: a lista da portaria

Regras lidas **de cima para baixo**, e vale a primeira que combina. A última deve ser "negar o resto":

```python rodar
regras = [("negar",    "10.0.9.",  None, "visitantes não acessam nada interno"),
          ("permitir", "10.0.",    443,  "site interno"),
          ("permitir", "10.0.5.",  22,   "só a equipe técnica entra nos servidores"),
          ("negar",    "",         None, "o que não está escrito é proibido")]
def decidir(origem, porta):
    for acao, rede, p, motivo in regras:
        if origem.startswith(rede) and p in (None, porta): return acao + " (" + motivo + ")"
for origem, porta in [("10.0.3.7", 443), ("10.0.5.2", 22), ("10.0.3.7", 22), ("10.0.9.8", 443), ("200.1.2.3", 443)]:
    print("%s porta %3d: %s" % (origem + " " * (10 - len(origem)), porta, decidir(origem, porta)))
```

Troque a ordem das duas primeiras, e os visitantes entram. É o erro número um.

Firewalls com **estado** lembram quem começou a conversa: a resposta ao que você pediu entra; uma visita, não.

## TLS: o envelope lacrado

O cadeado do navegador garante três coisas: ninguém **lê**, ninguém **altera**, e o servidor é **quem diz ser**.

```passos O aperto de mão do TLS 1.3
navegador -> servidor: "olá; falo estas cifras; aqui está minha metade da chave"
> Já manda a parte da troca de chaves, para ganhar tempo.
---
servidor -> navegador: "olá; minha metade; meu certificado; assinado"
> Com as duas metades, os dois calculam a mesma chave, que nunca viajou.
---
navegador confere o certificado
> É deste endereço? Está no prazo? Quem assinou é de confiança?
---
os dois: conversa cifrada
> Uma ida e volta só. Na versão anterior, eram duas.
```

O cadeado **não** diz que o site é honesto. Um golpista também consegue certificado para `banco-seguro-atualiza.com`.

## VPN: um túnel

A VPN cria um caminho cifrado até outra rede, e o seu computador passa a agir como se estivesse **lá**. Serve para acessar a rede da empresa de casa e para não confiar no Wi-Fi do café. Não deixa ninguém anônimo: só troca quem enxerga, do dono do café para o dono da VPN.

```classificar Quem resolve?
Firewall: impedir que a internet acesse a impressora; separar a rede dos visitantes
TLS: a senha não ser lida no caminho; ter certeza de que o site é o do banco
VPN: usar o sistema interno da faculdade em casa; ligar duas filiais pela internet
```

## Separar em pedaços

A câmera barata e o servidor de notas não deveriam estar na mesma rede. **VLANs** dividem um mesmo switch em redes isoladas. Se um lado for invadido, o outro continua inteiro.

A ideia atual, **confiança zero**, vai além: estar "dentro" não dá direito a nada. Cada acesso é conferido, pela pessoa, pelo aparelho e pelo pedido.

```ligar O ataque e a defesa
escutar o Wi-Fi do café = TLS
site falso com o endereço parecido = conferir o endereço e o certificado
varrer portas abertas = firewall que nega por padrão
aparelho invadido que ataca os vizinhos = separar em redes
enxurrada de pedidos = filtragem no provedor ou em uma rede de distribuição
```

?? O navegador avisa "certificado inválido" no site da sua escola, no Wi-Fi do aeroporto. Você continua?
== Não. Pode ser alguém no meio, com um certificado falso. Tente pelos dados do celular.
== Se lá o aviso some, era a rede. Se continua, o certificado da escola venceu: avise-os.

? Em uma lista de regras de firewall, vale
+ a primeira regra que combina
- a última sempre
- a mais curta
- a média delas
= Por isso a ordem importa.
? Um site golpista também pode mostrar o cadeado do HTTPS, porque o cadeado
+ só garante a cifra e o endereço, e não a honestidade do dono
- é um desenho que qualquer página pode copiar para o seu texto
- só aparece nos sites que ainda não foram denunciados
- confere os preços, mas não confere as entregas
= Um certificado prova que o endereço é aquele. Leia o endereço com atenção.
? Uma VPN
+ leva o tráfego por um túnel cifrado até outra rede
- deixa a pessoa completamente anônima
- acelera qualquer internet
- substitui o antivírus
= Quem opera a outra ponta passa a ver o tráfego.

# Falar pela rede com o seu programa: sockets @13
Todo aplicativo que "se conecta" faz, no fundo, as mesmas seis chamadas. São as de 1983, e o jogo de celular de ontem ainda as usa. Entender os **sockets** tira o mistério de metade dos erros de rede.

## As duas pontas

Um socket é um ponto de conversa: endereço **e** porta.

```python
import socket
servidor = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
servidor.bind(("0.0.0.0", 5000))
servidor.listen()
while True:
    cliente, endereco = servidor.accept()
    pedido = cliente.recv(1024)
    cliente.sendall(b"ola, " + pedido)
    cliente.close()
```

```ordenar texto A vida de um servidor TCP
Criar o socket
Prender a um endereço e porta (bind)
Começar a escutar (listen)
Aceitar uma conexão (accept)
Receber e responder
Fechar a conexão e aceitar a próxima
```

`0.0.0.0` quer dizer "por qualquer placa de rede". Se usar `127.0.0.1`, só o próprio computador entra: é a resposta para "funciona aqui e não no celular".

## TCP é um cano, e não um correio

Você envia "OLA" e depois "MUNDO". O outro lado pode receber "OLAMU" e depois "NDO". O TCP garante os **bytes** em ordem, e não onde cada mensagem começa. É o erro de rede mais comum de quem começa.

A solução é combinar um **formato**: o tamanho na frente, ou um separador no fim:

```python rodar
import random
random.seed(5)
def empacotar(texto):
    b = texto.encode()
    return bytes([len(b) >> 8, len(b) & 255]) + b
class Leitor:
    def __init__(self): self.sobra = b""
    def chegou(self, pedaco):
        self.sobra += pedaco
        prontas = []
        while len(self.sobra) >= 2:
            n = self.sobra[0] << 8 | self.sobra[1]
            if len(self.sobra) < 2 + n: break
            prontas.append(self.sobra[2:2 + n].decode())
            self.sobra = self.sobra[2 + n:]
        return prontas
fluxo = empacotar("andar 30") + empacotar("girar 90 à direita") + empacotar("parar")
leitor, i = Leitor(), 0
while i < len(fluxo):
    n = random.randint(1, 12)
    print("chegaram %2d bytes -> mensagens: %s" % (len(fluxo[i:i + n]), leitor.chegou(fluxo[i:i + n])))
    i += n
```

Não importa como a rede corte: as mensagens saem inteiras.

## UDP: cartões-postais

No UDP, cada envio é uma mensagem inteira, que pode se perder ou chegar fora de ordem. Bom para a posição de um jogador: se uma se perde, a próxima já é mais nova.

```classificar TCP ou UDP?
TCP: enviar um arquivo; mensagens de bate-papo; comandos que não podem sumir
UDP: posição do robô 50 vezes por segundo; voz ao vivo; descobrir aparelhos na rede local
```

## Muitos ao mesmo tempo

O exemplo atende **um** por vez. Três saídas: uma thread por cliente; um laço que vigia todos (`select`, ou `asyncio`); ou vários processos. A segunda aguenta milhares, porque quase todos estão apenas esperando.

## Mensagens de erro, traduzidas

```ligar O erro e o que costuma ser
conexão recusada = a máquina existe, e ninguém escuta nessa porta
tempo esgotado = firewall no caminho, ou endereço errado
endereço já em uso = outro programa, ou o anterior, ainda segura a porta
conexão encerrada pelo outro lado = o servidor caiu ou desistiu
```

Repare na diferença entre as duas primeiras: **recusada** é uma resposta rápida e boa notícia. **Tempo esgotado** é silêncio.

## WebSocket

Páginas não abrem sockets comuns, por segurança. O **WebSocket** começa como um pedido HTTP e vira um canal de duas mãos. É o que placares ao vivo e jogos no navegador usam, e ele já entrega **mensagens** inteiras.

?? O robô obedece por Wi-Fi, mas às vezes executa dois comandos grudados: "andar 30parar". Onde está o erro?
== Quem recebe supôs que cada `recv` é um comando. O TCP juntou dois.
== Ponha um fim de linha em cada comando e só processe linhas completas.

? O TCP garante que
+ os bytes chegam em ordem, sem dizer onde cada mensagem termina
- cada envio chega em um recebimento separado
- a conexão nunca cai
- a mensagem é secreta
= É preciso combinar um formato para separá-las.
? O erro "conexão recusada" normalmente quer dizer que
+ a máquina respondeu, mas nenhum programa escuta naquela porta
- a internet acabou
- a senha está errada
- o arquivo é grande demais
= Se fosse bloqueio silencioso, o tempo se esgotaria.
? Um servidor preso a 127.0.0.1
+ só aceita conexões do próprio computador
- aceita conexões de qualquer lugar
- funciona só com UDP
- não pode ser iniciado
= Para a rede, usa-se 0.0.0.0 ou o IP da placa.

# Projeto: planejar a rede de uma escola
> Endereçamento, Equipamentos, Roteamento
Um caso completo, do papel ao funcionamento. Você pode montá-lo de graça no Cisco Packet Tracer e testar.

## O pedido

"Temos 3 laboratórios com 30 computadores cada, uma secretaria com 12, 5 câmeras e Wi-Fi para 200 celulares de visitantes. Os visitantes não podem acessar a secretaria."

## Passo 1: separar por função

Cada grupo com regras próprias vira uma **VLAN**, com sua sub-rede.

| VLAN | Nome | Precisa | Prefixo | Rede |
|---|---|---|---|---|
| 10 | visitantes | 200 | /24 (254) | 10.1.0.0/24 |
| 20 | laboratórios | 90 | /25 (126) | 10.1.1.0/25 |
| 30 | secretaria | 12 | /28 (14) | 10.1.1.128/28 |
| 40 | câmeras | 5 | /29 (6) | 10.1.1.144/29 |

## Passo 2: calcular os tamanhos

Ordene do **maior** para o **menor** e vá encaixando. É o VLSM. Assim nunca sobra um buraco no meio.

```python rodar
def num_ip(n): return ".".join(str(n >> d & 255) for d in (24, 16, 8, 0))
def planejar(base, pedidos):
    pos = base
    for nome, qtd in sorted(pedidos, key=lambda p: -p[1]):
        bits = 2
        while 2 ** bits - 2 < qtd: bits += 1
        tam = 2 ** bits
        pos = (pos + tam - 1) // tam * tam
        print("%-13s %3d pedidos -> %s/%d  gateway %s  sobram %d" % (
            nome, qtd, num_ip(pos), 32 - bits, num_ip(pos + 1), tam - 2 - qtd))
        pos += tam

planejar(10 << 24 | 1 << 16, [("laboratórios", 91), ("visitantes", 201), ("secretaria", 13), ("câmeras", 6)])
```

Somamos 1 a cada grupo por causa do gateway. Repare que as câmeras ficaram **sem folga**. Uma a mais, e a rede não comporta. Na prática, reserve o dobro: endereço privado é de graça.

## Passo 3: equipamentos e desenho

```texto
            internet
               |
          [ roteador / firewall ]
               |  (tronco: todas as VLANs no mesmo cabo, etiquetadas)
          [ switch central ]
         /     |      |      \
   [sw lab1] [sw lab2] [sw lab3] [sw adm] -- câmeras (PoE)
                                    |
                              [pontos de acesso Wi-Fi]
```

- **Tronco:** um cabo que leva várias VLANs, cada quadro com uma etiqueta.
- **PoE:** energia pelo cabo de rede, prático para câmeras e pontos de acesso.
- Para 200 celulares, 1 ponto de acesso não basta: conte uns 30 a 50 por aparelho, em canais diferentes.

## Passo 4: regras

VLANs só se falam pelo roteador, e ali se decide.

```passos A lista de regras, lida de cima para baixo
1. laboratórios -> internet: permite
> A primeira regra que combina vale. A ordem importa.
---
2. visitantes -> qualquer rede interna: NEGA
> O requisito principal.
---
3. visitantes -> internet: permite
> Se esta viesse antes da 2, como "permite tudo", a proteção sumiria.
---
4. secretaria -> impressora dos laboratórios: permite
> Exceções, sempre específicas.
---
5. todo o resto: NEGA
> Negar por padrão. O que não foi pensado fica bloqueado.
```

```python rodar
regras = [("visitantes", "internas", False), ("visitantes", "internet", True),
          ("laboratórios", "internet", True), ("secretaria", "*", True)]
internas = {"laboratórios", "secretaria", "câmeras", "visitantes"}
def passa(de, para):
    grupo = "internas" if para in internas else para
    for d, p, ok in regras:
        if d == de and p in (grupo, "*"): return ok
    return False
for de, para in [("visitantes", "secretaria"), ("visitantes", "internet"), ("câmeras", "internet"), ("secretaria", "câmeras")]:
    print("%s -> %s: %s" % (de, para, "passa" if passa(de, para) else "bloqueado"))
```

As câmeras não acessam a internet: câmeras invadidas são um clássico.

## Passo 5: serviços

- **DHCP** com um conjunto de endereços por VLAN. Fixe os da impressora e das câmeras.
- **DNS** com filtro de conteúdo para os laboratórios.
- **Wi-Fi** de visitantes com senha própria, limite de banda e isolamento entre aparelhos.

## Passo 6: testar e documentar

Teste o que deve funcionar **e o que não deve**: da rede de visitantes, tente abrir a secretaria. Etiquete os cabos. Guarde o desenho, a tabela de endereços e uma cópia das configurações. Daqui a um ano, alguém vai agradecer, talvez você.

?? A escola pergunta: "não é mais simples pôr tudo numa rede só?". O que responder?
== É, até o dia em que o celular infectado de um visitante alcança o computador das notas, ou uma tempestade de broadcast derruba a escola inteira.
== Separar limita o estrago e facilita o diagnóstico. O custo é uma tarde de configuração.

? Um setor precisa de 50 endereços úteis. Qual é o menor prefixo que atende?
+ /26
- /27
- /25
- /28
= /26 dá 62 úteis. O /27 dá só 30.
? Para que serve uma VLAN?
+ Separar redes lógicas no mesmo equipamento físico
- Aumentar o alcance do Wi-Fi com mais antenas
- Cifrar todo o tráfego
- Dar mais velocidade ao cabo
= Quadros de VLANs diferentes só se encontram passando por um roteador.
? Por que terminar a lista de regras de um firewall com "negar tudo"?
+ Para bloquear o que ninguém previu
- Para impedir o acesso à internet
- Para o firewall trabalhar menos
- Porque a primeira regra sempre permite tudo
= Permite-se só o necessário, e o restante fica fechado por padrão.
