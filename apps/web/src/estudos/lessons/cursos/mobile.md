mercado: Desenvolvimento móvel tem vagas em Kotlin, Swift, Flutter e React Native, e muito espaço para quem trabalha por conta própria. Um aplicativo publicado na loja, mesmo pequeno, é um dos melhores cartões de visita que existem.
referencias:
- [Guia de desenvolvimento do Android](https://developer.android.com/guide?hl=pt-br). Oficial, em português.
- [Human Interface Guidelines, da Apple](https://developer.apple.com/design/human-interface-guidelines). Como um aplicativo de iPhone deve se comportar, em inglês.
- [Documentação do Flutter](https://docs.flutter.dev/) e do [React Native](https://reactnative.dev/docs/getting-started). Oficiais, em inglês.
- [MDN: aplicativos web progressivos](https://developer.mozilla.org/pt-BR/docs/Web/Progressive_web_apps). Em português.

# O celular não é um computador pequeno
Você está em pé no ônibus, com uma mão, sol na tela, 12% de bateria e o sinal indo e vindo. É para **essa** pessoa que se faz um aplicativo. Quem projeta sentado em frente a um monitor costuma esquecer.

## O que muda

- **Atenção:** sessões de segundos, com interrupção a qualquer momento.
- **Entrada:** o dedo é grosso e cobre o que toca. Teclado é ruim.
- **Rede:** lenta, cara e ausente.
- **Energia:** tudo gasta bateria.
- **Sensores:** câmera, posição, movimento, biometria. O que o computador não tem.
- **Pessoal:** está sempre junto e guarda a vida inteira.

```classificar Combina mais com o celular ou com o computador?
Celular: registrar o gasto na hora da compra; ler um QR code na entrada; receber um aviso de que o robô parou
Computador: escrever um relatório de dez páginas; comparar cinco planilhas; montar uma cena 3D cheia de peças
```

## A zona do polegar

Com uma mão, o polegar alcança bem a parte de **baixo** da tela. Ações principais ficam embaixo. O que é perigoso (apagar) fica longe do alcance casual.

Alvos de toque: ao menos **48 × 48 dp** no Android e **44 × 44 pt** no iPhone, com espaço entre eles.

## Densidade: o que é dp

Telas têm densidades diferentes. Um botão de 48 **pixels** some em uma tela fina. Por isso se mede em **dp** (Android) ou **pt** (Apple), unidades que ocupam o mesmo tamanho **físico**:

$ pixels = dp × (densidade ÷ 160)

```python rodar
telas = [("celular simples", 720, 1600, 270), ("celular atual", 1080, 2400, 420), ("tablet", 1600, 2560, 320)]
for nome, l, a, dpi in telas:
    escala = dpi / 160
    largura = l / escala
    tipo = "compacta" if largura < 600 else "média" if largura < 840 else "expandida"
    print("%-16s %4d px = %3.0f dp de largura (%s); botão de 48 dp = %3.0f px" % (nome, l, largura, tipo, 48 * escala))
```

O celular atual tem 50% mais pixels de largura que o simples e quase a **mesma** largura em dp. Desenhe pela classe da tela, e não pelo modelo.

## Orçamento de tempo

Para parecer fluida, a tela é redesenhada 60 vezes por segundo, ou mais. Sobram **16 milissegundos** por quadro. Passou disso, engasga. Abrir o aplicativo deve levar menos de dois segundos.

```ligar Junte a situação à consequência
conta pesada na linha principal = a tela congela
imagem de 12 megapixels em um quadradinho = memória estourada
GPS ligado o tempo todo = bateria acaba até o almoço
botões colados = toque no lugar errado
```

?? Um sistema web funciona bem no computador. O chefe pede "coloca igual no celular". Por onde começar?
== Pergunte **o que** as pessoas precisam fazer longe da mesa. Talvez sejam duas das trinta telas.
== Aprovar um pedido em um toque vale mais que reproduzir a tabela de quinze colunas.

? A unidade dp serve para
+ manter o mesmo tamanho físico em telas de densidades diferentes
- medir a velocidade da rede
- contar os pixels da câmera
- definir a cor do botão
= Um botão de 48 dp tem tamanho parecido em qualquer aparelho.
? Para rodar a 60 quadros por segundo, cada quadro precisa ficar pronto em cerca de
+ 16 milissegundos
- 60 milissegundos
- 1 segundo
- 100 milissegundos
= 1000 ÷ 60.
? As ações principais devem ficar na parte de baixo da tela porque
+ é a região que o polegar alcança com facilidade
- a tela é mais brilhante ali
- as lojas exigem
- gasta menos bateria
= Em telas grandes, o topo pede a segunda mão.

# Nativo, híbrido ou web?
Três equipes, o mesmo aplicativo de agenda. Uma escreveu duas vezes, outra escreveu uma, a terceira fez um site. As três acertaram, para problemas diferentes.

## As opções

- **Nativo:** Kotlin no Android, Swift no iPhone. Acesso total, melhor desempenho, **dois** códigos.
- **Multiplataforma:** um código, dois aplicativos. **Flutter** (linguagem Dart) desenha a própria tela; **React Native** (JavaScript) usa os componentes do sistema; **Kotlin Multiplatform** compartilha a lógica.
- **Híbrido:** um site dentro de uma casca, como o Capacitor.
- **PWA:** um site que se instala, funciona sem rede e pode mandar avisos.

| | Nativo | Flutter / React Native | PWA |
|---|---|---|---|
| Códigos | 2 | 1 | 1 (e serve no computador) |
| Desempenho | ótimo | muito bom | bom |
| Sensores | todos | quase todos | alguns |
| Loja | sim | sim | não precisa |
| Atualizar | passa pela loja | em parte | na hora |

```python rodar
pesos_projetos = {
    "jogo com realidade aumentada": {"desempenho": 5, "custo": 1, "sensores": 5, "atualizar rápido": 1},
    "agenda da barbearia": {"desempenho": 2, "custo": 5, "sensores": 1, "atualizar rápido": 5},
    "app de entregas": {"desempenho": 3, "custo": 4, "sensores": 4, "atualizar rápido": 2},
}
notas = {"nativo": {"desempenho": 5, "custo": 1, "sensores": 5, "atualizar rápido": 2}, "multiplataforma": {"desempenho": 4, "custo": 3.5, "sensores": 4.5, "atualizar rápido": 2}, "PWA": {"desempenho": 2, "custo": 5, "sensores": 1, "atualizar rápido": 5}}
for p, pesos in pesos_projetos.items():
    total = {o: sum(pesos[c] * n[c] for c in pesos) for o, n in notas.items()}
    print("%s:" % p, ", ".join("%s %g" % (o, total[o]) for o in sorted(total, key=lambda o: -total[o])))
```

Os pesos são discutíveis, e essa é a graça: a tabela obriga a dizer **por quê**.

## O mesmo contador em duas línguas

```dart
// Flutter
class Contador extends StatefulWidget {
  const Contador({super.key});
  @override
  State<Contador> createState() => _ContadorState();
}
class _ContadorState extends State<Contador> {
  int n = 0;
  @override
  Widget build(BuildContext context) => TextButton(
        onPressed: () => setState(() => n++),
        child: Text('Voltas: $n'),
      );
}
```

```kotlin
// Android nativo, com Jetpack Compose
@Composable
fun Contador() {
    var n by rememberSaveable { mutableIntStateOf(0) }
    Button(onClick = { n++ }) { Text("Voltas: $n") }
}
```

Repare no que têm em comum: a tela é uma **função do estado**. Você não manda "mude o texto". Muda o número, e a tela se redesenha. É o estilo **declarativo**, igual ao React, ao SwiftUI e ao Compose. Aprendeu um, os outros ficam fáceis.

```ligar Junte a tecnologia à linguagem
Android nativo = Kotlin
iPhone nativo = Swift
Flutter = Dart
React Native = JavaScript ou TypeScript
```

## Pensar no futuro

Nenhuma escolha é para sempre, mas trocar custa caro: reescrever um aplicativo leva quase o tempo de fazê-lo. Por isso, faça um **protótipo do pedaço mais difícil** nas duas tecnologias finalistas antes de decidir. Se o aplicativo depende de ler um código com a câmera em um celular simples, é isso que se testa em dois dias, e não a tela de entrada.

Pergunte: quem vai **manter** isto daqui a dois anos? A melhor tecnologia é uma que a sua equipe sabe, ou que se acha gente para contratar.

?? Uma ONG quer um aplicativo para voluntários preencherem uma ficha, com 30 usuários e nenhum dinheiro. O que sugerir?
== Um PWA, ou até um formulário pronto. Sem loja, sem taxa, sem duas versões.
== Se depois precisar de câmera em segundo plano ou de muito uso sem rede, aí se pensa em outro caminho.

? Uma vantagem do PWA é
+ funcionar a partir do navegador, sem depender da loja
- ter acesso a todos os sensores
- ser sempre o mais rápido
- só funcionar no iPhone
= E a atualização chega a todos na hora.
? No estilo declarativo de interface, para mudar a tela você
+ muda o estado, e a tela é refeita a partir dele
- apaga a tela e desenha pixel a pixel
- reinicia o aplicativo
- edita o arquivo de imagem
= A tela é uma função do estado.
? Para um jogo com realidade aumentada e gráficos pesados, tende a servir melhor
+ o desenvolvimento nativo ou um motor de jogos
- um formulário na internet
- um PWA
- uma planilha
= Desempenho e acesso aos sensores pesam mais.

# O ciclo de vida: nascer, sumir e voltar
Você preenchia um cadastro longo. O telefone tocou. Voltou, e estava tudo em branco. Alguém não estudou o **ciclo de vida**.

## Quem manda é o sistema

No computador, o programa fica aberto. No celular, o sistema pode **pausar** ou **matar** o seu aplicativo quando quiser, para dar memória a outro. Você só recebe avisos.

```ordenar texto A vida de uma tela do Android, do início ao fim
onCreate: montar a tela
onStart: ficou visível
onResume: recebe toques
onPause: algo passou na frente
onStop: não está mais visível
onDestroy: acabou
```

No iPhone, a ideia é a mesma, com outros nomes: ativo, inativo, em segundo plano, suspenso.

## O que fazer em cada aviso

```classificar Em que momento?
Ao voltar para a frente: religar a câmera; buscar o que mudou no servidor
Ao sair da frente: pausar o vídeo; guardar o rascunho; soltar a câmera
Nunca contar com isto: salvar só no onDestroy, que pode nem ser chamado
```

A última linha é a pegadinha. Quando o sistema mata o aplicativo por falta de memória, **não avisa**. Guarde ao **sair da frente**.

## Girar a tela

No Android, girar destrói e recria a tela. Uma variável comum volta ao valor inicial. Vamos simular:

```python rodar
class Sistema:
    def __init__(self): self.pacote, self.disco = {}, {}
class Tela:
    def __init__(self, s):
        self.s = s
        self.comum = 0                                # memória da tela
        self.guardado = s.pacote.get("n", 0)          # pacote que o sistema devolve
        self.salvo = s.disco.get("n", 0)              # banco no aparelho
    def tocar(self):
        self.comum += 1; self.guardado += 1; self.salvo += 1
        self.s.disco["n"] = self.salvo
    def sair(self): self.s.pacote["n"] = self.guardado
def mostrar(quando, t): print("%-34s comum %d  pacote %d  disco %d" % (quando, t.comum, t.guardado, t.salvo))
s = Sistema()
t = Tela(s)
for _ in range(3): t.tocar()
mostrar("três toques", t)
t.sair(); t = Tela(s)
mostrar("girou a tela", t)
s.pacote = {}; t = Tela(s)
mostrar("a pessoa fechou e abriu de novo", t)
```

Três lugares, três durações:

- **memória da tela:** some ao girar;
- **estado guardado** (`rememberSaveable`, `ViewModel` e parentes): sobrevive a girar, e parte dele à morte por falta de memória;
- **disco:** sobrevive a tudo, menos a desinstalar.

A pergunta que decide: **quanto a pessoa ficaria chateada de perder isto?** Posição da rolagem: pacote. Texto de um cadastro: disco.

## A linha principal

Uma única linha de execução desenha a tela e recebe toques. Se ela for buscar algo na rede, tudo congela. No Android, depois de uns 5 segundos, aparece "o aplicativo não está respondendo". Trabalho demorado vai para outra linha (*coroutines* em Kotlin, `async` em Dart e Swift), e **só o resultado** volta para a principal.

## Trabalho com a tela fechada

Enviar fotos depois que a pessoa saiu? Peça ao sistema: "faça isto quando houver wi-fi e carregador" (WorkManager, BGTaskScheduler). Ele escolhe a hora e agrupa com os outros, e a bateria agradece.

?? O aplicativo de corrida para de contar quando a tela apaga. Os testes na mesa estavam ótimos. O que houve?
== Na mesa, a tela ficava acesa. Em segundo plano, o sistema suspendeu o aplicativo.
== É preciso um serviço em **primeiro plano**, com uma notificação visível. E testar **na rua**.

? O momento certo para guardar o rascunho é
+ quando a tela deixa de estar na frente
- só quando o aplicativo for destruído de vez
- uma vez por dia
- na próxima abertura
= O aviso de destruição pode nunca chegar.
? Ao girar a tela no Android, uma variável comum da tela
+ volta ao valor inicial, porque a tela é recriada
- é mantida para sempre
- vai para a nuvem
- dobra de valor
= É preciso usar um estado que sobreviva à recriação.
? Buscar dados da rede na linha principal causa
+ o congelamento da tela
- uma grande economia de bateria
- mais segurança
- a rotação da tela
= Ela é a mesma que desenha e recebe os toques.

# Telas, listas e navegação
Um aplicativo é, quase sempre, uma **lista** que leva a um **detalhe**. Faça bem essas duas telas e o caminho entre elas, e 80% está pronto.

## Montar uma tela

Pense em caixas: **coluna**, **linha** e **pilha** (uma sobre a outra). Cada caixa diz como divide o espaço que sobra.

```css desafio Um cartão de aula, com o botão empurrado para a direita
.cartao {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  min-height: 48px;
}
.cartao .texto { flex: 1; }
```

O `flex: 1` do texto ocupa a sobra e empurra o botão para o fim. O mesmo conceito existe como `Expanded` no Flutter e `weight` no Compose.

## Listas longas

Mil itens, dez visíveis. Criar mil caixas trava. A lista **preguiçosa** (LazyColumn, ListView.builder, FlatList) só monta as que aparecem e **recicla**:

```python rodar
def lista(total, altura_item, altura_tela, rolagem, folga=2):
    primeiro = max(0, rolagem // altura_item - folga)
    ultimo = min(total - 1, (rolagem + altura_tela) // altura_item + folga)
    return primeiro, ultimo
for r in [0, 720, 36000, 71280]:
    a, b = lista(1000, 72, 720, r)
    print("rolou %5d: monta do item %3d ao %3d (%d caixas de 1000)" % (r, a, b, b - a + 1))
```

Dê a cada item uma **chave** estável (o id, e não a posição). Sem isso, apagar o terceiro item faz a marcação pular para o quarto.

## Os quatro estados

Toda tela que busca dados tem quatro caras. A maioria dos aplicativos ruins só desenhou uma:

```ligar Cada estado e o que mostrar
carregando = a forma do conteúdo, em cinza
vazio = o que é este lugar e como começar
erro = o que houve e um botão de tentar de novo
com dados = a lista
```

E um quinto, cada vez mais esperado: **dados antigos, sem rede**. Mostre o que tem, com um aviso discreto.

## Navegação

As telas formam uma **pilha**: abrir empilha, voltar desempilha. As abas de baixo são de três a cinco lugares principais, cada uma com a sua pilha. O **voltar** do Android precisa sempre fazer o que a pessoa espera.

**Links profundos** (*deep links*) levam de um aviso direto à tela certa. Cuidado: se a pessoa abriu pela notificação, "voltar" deve ir à lista, e não fechar o aplicativo.

```classificar Bom ou ruim em uma tela pequena?
Bom: um botão principal por tela; puxar para atualizar; campo de número que já abre o teclado de números
Ruim: menu escondido com 14 itens; aviso que some em um segundo; pedir a mesma senha a cada abertura
```

## Formulários

Digitar no celular é penoso. Peça o mínimo, use o teclado certo (número, e-mail), aceite colar, preencha sozinho o que der, valide ao **sair** do campo e nunca apague o que a pessoa digitou por causa de um erro.

?? O teste mostrou que as pessoas não acham a busca, que fica atrás de um ícone no topo. O que mudar?
== Ponha um campo de busca **visível**, ou uma aba embaixo.
== Ícone sem texto só funciona para o que todo mundo já conhece, e mesmo a lupa perde para o campo escrito "Buscar".

? Uma lista preguiçosa é rápida porque
+ só monta os itens que estão visíveis
- mostra os itens fora de ordem
- guarda tudo em imagem
- limita a lista a dez itens
= Os que saem da tela são reaproveitados.
? A chave de um item em uma lista deve ser
+ um identificador estável do próprio item
- a posição dele na lista
- um número sorteado a cada desenho
- a cor do item
= A posição muda quando algo é apagado ou inserido.
? Na primeira vez que a pessoa abre a lista, ainda sem nada, o melhor é mostrar
+ o que aparecerá ali e como começar
- uma tela em branco
- uma mensagem de erro
- um círculo girando sem parar, para sempre
= O estado vazio é uma oportunidade de orientar.

# Sem rede: guardar e sincronizar
O monitor registra empréstimos no galpão, onde não pega sinal. Aperta "salvar", e o círculo gira. Fecha o aplicativo. Perdeu tudo. A rede não é garantida; projete como se ela **não existisse** e seja feliz quando ela aparecer.

## Primeiro o aparelho

No desenho **offline primeiro**, a tela lê e grava no banco **local**. Um processo separado conversa com o servidor.

```ordenar texto O caminho de um toque em "salvar"
Gravar no banco do aparelho, com um id criado ali mesmo
Mostrar na tela na hora, com um sinal de "a enviar"
Pôr a tarefa em uma fila de envio
Quando houver rede, enviar ao servidor
Receber a confirmação e tirar o sinal
```

O id criado no aparelho (um UUID) é o que permite enviar **duas vezes** sem duplicar, se a resposta se perder no caminho.

```python rodar
servidor = {}
def receber(item):
    novo = item["id"] not in servidor
    servidor[item["id"]] = item["valor"]
    return novo
fila = [{"id": "a1", "valor": "motor"}, {"id": "b2", "valor": "sensor"}, {"id": "c3", "valor": "bateria"}]
rede = [False, True, "resposta perdida", True, True]
for tentativa, sinal in enumerate(rede, 1):
    if not fila: break
    if sinal is False:
        print("tentativa %d: sem rede, espera %d s" % (tentativa, 2 ** tentativa)); continue
    novo = receber(fila[0])
    if sinal == "resposta perdida":
        print("tentativa %d: %s chegou, mas a resposta se perdeu. Vai reenviar" % (tentativa, fila[0]["valor"])); continue
    print("tentativa %d: %s confirmado%s" % (tentativa, fila[0]["valor"], "" if novo else " (já estava lá, sem duplicar)"))
    fila.pop(0)
print("servidor tem", len(servidor), "| falta enviar", len(fila))
```

Repare na espera que dobra a cada falha: o **recuo exponencial**. Sem ele, mil celulares insistindo derrubam o servidor que tentava voltar.

## Onde guardar

```ligar O que guardar e onde
preferência de tema = chave e valor (DataStore, UserDefaults)
lista de empréstimos = banco local (SQLite, com Room ou Drift)
foto do equipamento = arquivo na pasta do aplicativo
senha ou chave de acesso = cofre do sistema (Keystore, Keychain)
```

Senha em chave e valor comum é uma falha clássica, e das primeiras que um auditor procura.

## Conflito

Duas pessoas editaram o mesmo registro sem rede. Quem vence?

- **O último a gravar:** simples, e alguém perde trabalho sem saber.
- **Juntar campo a campo:** um mudou o telefone, e o outro, o endereço. Dá para salvar os dois.
- **Perguntar:** mostrar as duas versões.
- **Tipos que se juntam sozinhos** (CRDT): usados em editores colaborativos.

```classificar Que estratégia combina?
O último vence: tema escuro ou claro; posição de leitura do livro
Juntar: dois campos diferentes do mesmo cadastro; itens acrescentados a uma lista de compras
Perguntar: o mesmo parágrafo do relatório editado por dois; o preço de um produto com dois valores
```

E desconfie do relógio do celular: ele pode estar errado em anos. Use a hora do servidor, ou um número de versão.

## Cache com bom senso

Para cada dado: por quanto tempo ele ainda serve? Cardápio, um dia. Saldo, segundos, sempre com a hora ao lado: "atualizado às 14:02".

?? O aplicativo mostra "salvo!" assim que grava no aparelho. O usuário troca de celular e perde uma semana. O que melhorar?
== O texto prometeu mais do que fez. Diga "salvo no aparelho, falta enviar", com a quantidade pendente visível.
== E avise antes de sair da conta se ainda houver algo na fila.

? Criar o identificador no próprio aparelho permite
+ reenviar sem duplicar o registro no servidor
- economizar memória
- dispensar o servidor
- adivinhar a senha
= O servidor reconhece que já recebeu aquele id.
? O recuo exponencial consiste em
+ esperar cada vez mais entre as tentativas
- tentar o mais rápido possível
- desistir na primeira falha
- diminuir o tamanho do arquivo
= Isso evita sobrecarregar um servidor em dificuldade.
? Uma chave de acesso deve ser guardada
+ no cofre do sistema, como Keychain ou Keystore
- em um arquivo de texto
- nas preferências comuns
- no nome do aplicativo
= Ele protege com o apoio do hardware.

# Sensores, permissões e bateria
O celular tem mais sensores que o robô do laboratório. E cada um deles é uma porta para a vida de alguém. Usar bem é, metade, técnica, e metade, respeito.

## O que há dentro

```ligar Junte o sensor ao uso
acelerômetro = contar passos e girar a tela
giroscópio = medir rotação em jogos
magnetômetro = bússola
barômetro = saber se subiu um andar
GPS = posição ao ar livre
proximidade = apagar a tela no ouvido
```

## Contar passos

Cada passo é um pico na aceleração. Um filtro tira o tremor, e um limite com tempo mínimo evita contar duas vezes:

```python rodar
import math, random
random.seed(11)
sinal = [9.8 + (3 * math.sin(2 * math.pi * 2 * t / 50) if 50 <= t < 300 else 0) + random.uniform(-0.6, 0.6) for t in range(350)]
def contar(sinal, limite, espera, suave):
    passos, ultimo, y, acima = 0, -999, 9.8, False
    for t, s in enumerate(sinal):
        y += suave * (s - y)
        if y > limite and not acima and t - ultimo >= espera:
            passos += 1; ultimo = t
        acima = y > limite
    return passos
print("caminhada de 5 segundos a 2 passos por segundo: o certo é 10")
print("limite baixo, sem filtro nem espera:", contar(sinal, 10.0, 0, 1.0))
print("com filtro e espera:                ", contar(sinal, 11.0, 12, 0.4))
```

## Pedir licença

Regras que fazem a pessoa dizer "sim":

- peça **na hora do uso**, e não na abertura;
- explique antes, com uma frase sua: "para mostrar os pontos perto de você";
- peça o **mínimo**: localização aproximada e só durante o uso;
- funcione, ainda que pior, se a resposta for **não**.

```ordenar texto Uma boa conversa de permissão
A pessoa toca em "usar minha localização"
O aplicativo explica em uma frase para que serve
O sistema mostra o pedido oficial
Se aceitar, usa e mostra o resultado na hora
Se recusar, oferece digitar o bairro
```

Se a pessoa negar duas vezes, o sistema para de mostrar o pedido. Você só tem **uma ou duas** chances. Não gaste na primeira tela.

## Bateria

```python rodar
gasto = {"tela": 300, "GPS preciso": 140, "GPS a cada 5 min": 12, "rede a cada 10 s": 90, "rede em lote": 15, "Bluetooth": 10}   # mA, valores ilustrativos
bateria = 4500
for nome, usa in [("guloso", ["GPS preciso", "rede a cada 10 s"]), ("educado", ["GPS a cada 5 min", "rede em lote"])]:
    ma = sum(gasto[u] for u in usa)
    print("%-8s em segundo plano: %3d mA, gasta %4.1f%% da bateria em 8 horas" % (nome, ma, 100 * ma * 8 / bateria))
```

O rádio é o vilão escondido: cada conversa curta o mantém acordado por vários segundos depois. Dez mensagens de uma vez custam quase o mesmo que **uma**. Junte.

## Notificação é visita

Mande quando ajuda a pessoa, e não a sua métrica. Deixe escolher o tipo. "Sua impressão terminou" é serviço. "Sentimos sua falta!" às 22h é motivo para desinstalar.

```classificar Vale uma notificação?
Vale: o robô parou no meio da tarefa; seu professor respondeu; a entrega chega em 5 minutos
Não vale: temos novidades; você não abre há 2 dias; avalie nosso aplicativo
```

?? Uma lanterna pede acesso aos contatos. O que isso indica?
== Que ela quer mais do que precisa. Dados são o negócio, e a lanterna é a isca.
== O mesmo olhar vale para o **seu** aplicativo e para cada biblioteca de anúncios que você põe nele.

? O melhor momento de pedir a permissão da câmera é
+ quando a pessoa toca em algo que precisa dela
- assim que o aplicativo abre pela primeira vez
- na instalação, junto com todas as outras
- depois que ela negar duas vezes
= O motivo fica evidente, e a chance de aceitar aumenta.
? Agrupar os envios de rede economiza bateria porque
+ o rádio continua ligado por um tempo depois de cada uso
- os dados ficam menores
- o GPS é desligado
- a tela escurece
= Menos despertares, menos energia.
? Se a pessoa negar a localização, o aplicativo deve
+ continuar funcionando, com uma alternativa manual
- fechar
- pedir de novo em um laço
- buscar a localização de alguma outra forma, sem avisar
= Respeitar a recusa é regra das lojas e da boa educação.

# Segurança no bolso alheio
Seu aplicativo vai rodar em um aparelho que você **não controla**. Alguém pode abri-lo, ler o que está dentro, mudar e observar toda conversa com o servidor. Parta desse princípio.

## O cliente mente

O código do aplicativo pode ser **desmontado**. Conclusões:

- chave secreta dentro do aplicativo é chave **pública**;
- toda regra que importa é conferida no **servidor**;
- "o botão fica escondido para quem não é admin" não é segurança.

```python rodar
# O servidor ingênuo acredita no que o aplicativo manda
precos = {"camiseta": 60}
def ingenuo(pedido): return pedido["qtd"] * pedido["preco"]
def correto(pedido):
    if pedido["item"] not in precos: return "item não existe"
    if not (isinstance(pedido["qtd"], int) and 1 <= pedido["qtd"] <= 50): return "quantidade inválida"
    return pedido["qtd"] * precos[pedido["item"]]
for p in [{"item": "camiseta", "qtd": 2, "preco": 60}, {"item": "camiseta", "qtd": 2, "preco": 0.01}, {"item": "camiseta", "qtd": -3, "preco": 60}]:
    print("pedido", p["qtd"], "x", p["preco"], "| ingênuo cobra", ingenuo(p), "| correto:", correto(p))
```

O terceiro pedido faz a loja ingênua **dever** 180 reais ao cliente.

## A lista da OWASP

A OWASP, que muitos conhecem pela web, mantém também uma lista para aplicativos móveis. Os campeões:

```ligar A falha e a defesa
chave de API dentro do código = guardar no servidor e intermediar
dados guardados sem proteção = cofre do sistema e banco cifrado
conexão sem conferir certificado = HTTPS sempre, sem exceções de teste
biblioteca antiga ou suspeita = atualizar e revisar cada dependência
confiar na conferência da tela = repetir a conferência no servidor
```

## Entrar na conta

- Não guarde a senha. Guarde um **token** de curta duração e outro para renovar, no cofre.
- **Biometria** destrava o cofre do aparelho. A digital **nunca** sai do celular.
- **Passkeys** trocam a senha por um par de chaves: a pública no servidor, a privada no aparelho. Não há o que digitar em um site falso.
- Ofereça sair de todos os aparelhos.

```passos Entrar com uma passkey
servidor -> envia um desafio aleatório
> Vale uma vez só.
---
aparelho -> pede a digital ou o rosto
> A conferência é local.
---
aparelho -> assina o desafio com a chave privada
> A chave não sai dali, e só funciona no endereço verdadeiro.
---
servidor -> confere com a chave pública
> Se vazar o banco do servidor, ele só tem chaves públicas.
```

## O que escapa sem querer

A **captura** da tela na lista de aplicativos recentes mostra o saldo. O **registro de depuração** imprime o token. A **área de transferência** guarda a senha. O **teclado** aprende o número do cartão. Cada um tem um ajuste simples; só é preciso lembrar.

```classificar Pode ficar no aparelho?
Pode, em claro: o tema escolhido; a lista de aulas públicas
Só no cofre: o token de acesso; a chave que cifra o banco local
Não deve ficar: a senha digitada; o número completo do cartão; a chave secreta do servidor
```

## Privacidade é lei e é loja

A LGPD vale. E as lojas obrigam a declarar o que se coleta, para quê e com quem se divide, **incluindo** o que fazem as bibliotecas de terceiros. Declarar errado derruba o aplicativo. É obrigatório também um caminho para **apagar a conta**.

?? Um colega "protegeu" a chave da API embaralhando-a no código. Resolve?
== Atrasa em alguns minutos. A chave precisa ser remontada para usar, e aí se lê na memória ou na rede.
== A chamada deve passar pelo **seu servidor**, que tem a chave e confere quem está pedindo.

? Por que as regras de preço devem ser conferidas no servidor?
+ Porque o pedido enviado pelo aplicativo pode ser alterado
- Porque o celular não sabe multiplicar
- Porque a tela é pequena
- Porque gasta menos bateria
= O aparelho está nas mãos do usuário, e o servidor, nas suas.
? No uso de biometria, a impressão digital
+ fica no aparelho, e só destrava a chave local
- é enviada ao servidor
- é guardada pela loja
- substitui a criptografia
= O servidor nunca a recebe.
? Uma chave secreta colocada no código do aplicativo
+ deve ser considerada pública
- está segura depois de compilada
- só o autor consegue ver
- é apagada na instalação
= O pacote pode ser desmontado por qualquer pessoa.

# Testar em mil aparelhos
Funciona no seu celular. Existem milhares de modelos de Android, do aparelho de 4 anos com 2 GB de memória ao dobrável de última geração. E seu tio aumentou a letra para 200%.

## Os testes

```classificar Que tipo de teste resolve?
Unidade: o cálculo do frete; a regra que junta duas versões de um registro
De tela: ao tocar em salvar, aparece a mensagem; o botão fica desligado sem nome
Em aparelho real: a câmera abre rápido?; dá para ler ao sol?; quanto gasta de bateria?
```

A pirâmide continua valendo: muitos de unidade, alguns de tela, poucos do caminho completo. Para testar sem o aparelho inteiro, **separe a lógica da tela**. É a razão de existir de padrões como o **MVVM**: a tela mostra o estado, e o *ViewModel* decide.

```python teste A lógica separada da tela pode ser testada em milissegundos
def estado_da_tela(carregando, itens, erro, tem_rede):
    # devolva: "carregando", "erro", "vazio", "lista" ou "lista antiga"
    if itens:
        return "lista" if tem_rede and not erro else "lista antiga"
    if carregando:
        return "carregando"
    if erro or not tem_rede:
        return "erro"
    return "vazio"
---
assert estado_da_tela(True, [], None, True) == "carregando"
assert estado_da_tela(False, [], None, True) == "vazio"
assert estado_da_tela(False, [], "500", True) == "erro"
assert estado_da_tela(False, ["a"], None, True) == "lista"
assert estado_da_tela(True, ["a"], None, False) == "lista antiga"
```

A ordem dos `if` é uma decisão de produto: se há algo para mostrar, **mostre**, mesmo sem rede.

## As condições da vida real

```ordenar texto Uma rodada de testes à mão, em quinze minutos
Instalar do zero e usar sem nenhuma permissão
Ligar o modo avião no meio de um envio
Girar a tela durante o preenchimento
Aumentar a letra para o máximo
Trocar para o modo escuro
Receber uma ligação e voltar
Usar com o leitor de tela e os olhos fechados
```

A última ensina mais que dez reuniões. **TalkBack** no Android e **VoiceOver** no iPhone já vêm no aparelho.

## Que aparelhos?

Não dá para ter todos. Olhe os dados de quem usa e escolha poucos que cubram muito: um fraco, um comum, um grande, a versão mais antiga que você promete suportar. Laboratórios na nuvem (Firebase Test Lab e outros) rodam seus testes em aparelhos reais.

```python rodar
uso = [("simples, Android 11", 22), ("comum, Android 14", 31), ("comum, Android 15", 18), ("topo, Android 16", 12), ("tablet", 5), ("Android 8", 3), ("outros", 9)]
acumulado = 0
for nome, p in sorted(uso, key=lambda u: -u[1]):
    acumulado += p
    print("%s %3d%%  acumulado %3d%%" % (nome + " " * (22 - len(nome)), p, acumulado))
```

Com quatro perfis, cobrem-se 83%. Os 3% do Android 8 pagam o custo de mantê-los? Às vezes sim, se são justamente os alunos que não podem trocar de aparelho.

## Depois de publicar

Relatório automático de **travamentos**, com modelo e versão. A meta comum é acima de 99,5% de sessões sem travar. E a avaliação de uma estrela com texto é um defeito descrito de graça.

?? O aplicativo trava para 2% das pessoas, e a equipe não consegue repetir. Por onde ir?
== Agrupe os relatórios: mesmo modelo? Mesma versão? Pouca memória? Algum idioma?
== Quase sempre há um fator comum. Consiga **um** aparelho igual, ou use um da nuvem.

? Separar a lógica da tela facilita os testes porque
+ as regras podem ser testadas sem abrir o aplicativo
- a tela fica mais bonita
- o pacote fica maior
- não é preciso testar a tela
= São testes de unidade, rápidos e estáveis.
? Um teste que só se faz bem em aparelho real é
+ o consumo de bateria e a leitura ao sol
- a conta do desconto
- a ordenação de uma lista
- a validação de um e-mail
= O emulador não tem sol, dedo nem bateria de verdade.
? O TalkBack e o VoiceOver são
+ leitores de tela que já vêm no aparelho
- lojas de aplicativos
- ferramentas de compilação
- tipos de notificação
= Servem a pessoas cegas e são ótimos para testar.

# Publicar e manter
O aplicativo está pronto. Falta metade: ícone, textos, política de privacidade, revisão, primeira nota de uma estrela, e a atualização que quebrou para quem estava na versão de março.

## O caminho até a loja

```ordenar texto Do código à loja
Aumentar o número da versão
Gerar o pacote de lançamento, assinado
Testar esse pacote, e não o de desenvolvimento
Escrever a ficha: nome, descrição, capturas de tela
Declarar os dados coletados e a classificação etária
Enviar para um grupo de testadores
Liberar para uma pequena parte e aumentar aos poucos
```

- **Google Play:** taxa única de cadastro. Contas pessoais novas precisam fazer antes um teste fechado com um grupo mínimo de pessoas, por duas semanas. O pacote é o **AAB**.
- **App Store:** anuidade, revisão por pessoas, e é preciso um Mac (próprio ou na nuvem) para gerar o pacote.

As regras mudam. Leia a página oficial antes de prometer uma data.

## Assinatura

O pacote é assinado com uma **chave sua**. Quem tem a chave publica no seu nome; quem a perde pode não conseguir atualizar. Guarde em cofre, com cópia, e **nunca** no Git.

## Versão

`1.4.2`: maior quebra, menor acrescenta, última corrige. E um número interno que só cresce. A pessoa **não** atualiza na hora: em um dia qualquer, haverá cinco versões suas conversando com o mesmo servidor.

```python rodar
def mais_nova(a, b):
    return [int(p) for p in a.split(".")] > [int(p) for p in b.split(".")]
print("1.10.0 é mais nova que 1.9.3?", mais_nova("1.10.0", "1.9.3"), "| comparando como texto:", "1.10.0" > "1.9.3")
usuarios = {"2.1.0": 41, "2.0.3": 28, "1.9.3": 19, "1.8.0": 9, "1.2.0": 3}
minima = "1.9.0"
for v, p in usuarios.items():
    print("%s  %2d%%  %s" % (v, p, "ok" if not mais_nova(minima, v) else "pedir para atualizar"))
```

O servidor precisa aceitar as antigas por meses. Deixe pronta, desde a **primeira** versão, uma tela de "atualize para continuar". No dia em que precisar dela, será tarde para criar.

## Liberar aos poucos

1%, 10%, 50%, 100%, olhando os travamentos em cada degrau. Não existe "desfazer" na loja: a correção é uma versão **nova**, que passa por revisão. Por isso também as **chaves de função** (*feature flags*), que desligam um pedaço pelo servidor.

```classificar O que ajuda quando a versão nova dá problema?
Ajuda na hora: desligar a função pelo servidor; pausar a liberação em 10%
Demora: enviar uma correção para revisão; esperar que todos atualizem; pedir que cada pessoa reinstale
Não existe: voltar todos à versão anterior com um botão
```

## Ficha que convence

As duas primeiras capturas decidem. Mostre o aplicativo **em uso**, com uma frase curta. Nas primeiras linhas da descrição, o problema que ele resolve. Responda às avaliações com educação: quem lê é o próximo usuário.

## Ganhar dinheiro

Grátis com anúncios, compra dentro do aplicativo, assinatura, pago. Bens digitais costumam ter de usar o pagamento da loja, que fica com uma parte (em geral de 15% a 30%, com regras que variam por país). Produto físico e serviço fora do aplicativo não entram nessa regra.

?? A versão nova mudou o nome de um campo na resposta do servidor. Os testes passaram. No dia seguinte, metade dos usuários reclama. Por quê?
== A metade que ainda está na versão **antiga** espera o nome velho.
== Mande os dois nomes por um tempo e só retire o velho quando quase ninguém o usar.

? Por que o servidor precisa aceitar versões antigas do aplicativo?
+ Porque as pessoas não atualizam todas ao mesmo tempo
- Porque a loja proíbe versões novas
- Porque o código antigo é melhor
- Porque o Git exige
= Várias versões convivem durante meses.
? A chave que assina o pacote deve
+ ficar em cofre, com cópia, e fora do repositório
- ser publicada no Git
- mudar a cada versão
- ser enviada aos usuários
= Quem a tem pode publicar no seu nome.
? Liberar para 1% das pessoas primeiro serve para
+ perceber problemas antes que atinjam todos
- economizar armazenamento
- aumentar a nota na loja
- evitar a revisão
= Se os travamentos subirem, a liberação é pausada.

# Projeto: o app de empréstimos do laboratório
O laboratório empresta motores, sensores e multímetros em um caderno. Some coisa. Vamos projetar o aplicativo, do problema à primeira versão, com tudo que vimos.

## Quem e onde

O **monitor**, em pé, com uma peça na mão, no fundo do laboratório, onde o wi-fi falha. Ele tem dez segundos por pessoa. Essa frase decide quase tudo:

```classificar O que a frase nos diz?
Precisa: ler o código da peça com a câmera; funcionar sem rede; botão grande embaixo
Pode esperar: gráficos de uso; tema personalizado; exportar para planilha
Não fazer: cadastro de vinte campos; login a cada empréstimo; reconhecer o rosto do aluno
```

## As telas

```texto
+------------------+  +------------------+  +------------------+
| Emprestados (7)  |  |  [  câmera   ]   |  | Motor 12         |
| Motor 12  Ana  ! |  |  aponte para o   |  | para: [Ana     ] |
| Sensor 4  Beto   |  |  código da peça  |  | volta: sex, 17h  |
| ...              |  |                  |  |                  |
| 2 a enviar       |  |  digitar código  |  |                  |
| [ LER CÓDIGO ]   |  |  [ CANCELAR ]    |  | [ EMPRESTAR ]    |
+------------------+  +------------------+  +------------------+
```

Três telas. O "!" é atraso. "2 a enviar" conta a verdade sobre a rede. "Digitar código" é o caminho de quem negou a câmera.

## O coração: regras sem tela

```python teste As regras do empréstimo, prontas para testar
def emprestar(estado, peca, pessoa, agora, dias=3):
    if peca in estado:
        return "já está com " + estado[peca][0]
    if sum(1 for p, _ in estado.values() if p == pessoa) >= 3:
        return "limite de 3 peças"
    if any(p == pessoa and volta < agora for p, volta in estado.values()):
        return "tem peça atrasada"
    estado[peca] = (pessoa, agora + dias)
    return "ok"

def devolver(estado, peca):
    return "ok" if estado.pop(peca, None) else "não estava emprestada"
---
e = {}
assert emprestar(e, "motor 12", "Ana", 1) == "ok"
assert emprestar(e, "motor 12", "Beto", 1) == "já está com Ana"
assert emprestar(e, "sensor 4", "Ana", 5) == "tem peça atrasada"
assert devolver(e, "motor 12") == "ok"
assert devolver(e, "motor 12") == "não estava emprestada"
assert emprestar(e, "sensor 4", "Ana", 5) == "ok"
```

Rode, e pense: a ordem das conferências muda a mensagem que o monitor vê. Qual é a mais útil?

## Dois monitores sem rede

Os dois emprestaram o **mesmo** motor, cada um no seu celular? Fisicamente, impossível: a peça está em uma mão só. Mas um deles pode ter lido o código errado. Guarde **os dois eventos** e avise. Não deixe o último apagar o primeiro em silêncio.

## O caminho

```ordenar texto Seis semanas, com algo usável desde a segunda
Semana 1: observar o caderno e testar as telas em papel
Semana 2: lista e empréstimo, guardando só no aparelho
Semana 3: leitura do código e testes no fundo do laboratório
Semana 4: envio ao servidor e a fila
Semana 5: aviso de atraso e testes de acessibilidade
Semana 6: teste fechado com dois monitores e ajustes
```

Decisão de tecnologia: 60 usuários, sem dinheiro, câmera e uso sem rede. Um **PWA** resolve, e está no ar na semana 2. Se a leitura do código pela câmera do navegador for lenta nos aparelhos deles, Flutter. Teste isso na **primeira semana**: é o maior risco.

## Pronto quando

- empréstimo em menos de 10 segundos, medido;
- 20 empréstimos em modo avião chegam todos ao servidor, sem repetir;
- funciona com letra no máximo e com leitor de tela;
- o caderno foi aposentado por duas semanas, e ninguém pediu de volta.

O último é o único que importa de verdade.

?? A coordenação pede "aproveita e já põe o controle de presença". Qual é a sua resposta?
== "Dá, na segunda versão." Primeiro prove que o empréstimo substitui o caderno.
== Presença lida com outras pessoas, outras regras e mais dados pessoais. É outro produto.

? A característica mais importante do contexto de uso foi
+ o monitor estar em pé, com pressa e sem rede confiável
- a cor da parede do laboratório
- o modelo do servidor
- o número de telas do caderno
= Ela definiu câmera, botão grande e funcionamento sem rede.
? O maior risco técnico do PWA, a ser testado na primeira semana, é
+ a leitura do código pela câmera nos aparelhos dos monitores
- a cor do botão
- o nome do aplicativo
- a política de férias
= Se falhar, a escolha da tecnologia muda.
? A melhor prova de que o aplicativo deu certo é
+ o caderno deixar de ser usado
- o número de telas
- a quantidade de código
- a nota do desenvolvedor
= O objetivo era substituir o caderno com vantagem.
