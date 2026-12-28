mercado: Quase toda vaga de back-end pede alguma nuvem (AWS, Azure ou Google Cloud), Docker e entrega contínua. Quem une desenvolvimento e operação trabalha como DevOps, SRE ou engenheiro de plataforma, funções bem pagas e com muita vaga remota.
referencias:
- NIST. [The NIST Definition of Cloud Computing](https://csrc.nist.gov/pubs/sp/800/145/final). A definição oficial em poucas páginas, em inglês.
- Google. [Site Reliability Engineering](https://sre.google/books/). Livro completo e gratuito na internet, em inglês.
- Gene Kim, Jez Humble, Patrick Debois e John Willis. **Manual de DevOps**.
- [Documentação do Docker](https://docs.docker.com/). Guias passo a passo, em inglês.
- [Documentação do Kubernetes](https://kubernetes.io/pt-br/docs/home/). Boa parte em português.

# Alugar em vez de comprar
Sua equipe vai lançar um site de inscrições. Na maior parte do ano, dez pessoas por dia. Na semana da competição, dez mil por hora. Que computador você compra: o de dez ou o de dez mil?

## O problema da compra

Comprar para o pico deixa uma máquina cara parada onze meses. Comprar para o dia comum derruba o site justo quando ele importa. E a compra demora: orçamento, entrega, instalação, ar-condicionado, energia de reserva.

**Computação em nuvem** é usar computadores de outra empresa pela internet, pagando pelo que usar. O instituto americano NIST resumiu em cinco características:

1. **Autosserviço:** você cria um servidor sozinho, em minutos, sem falar com vendedor.
2. **Acesso pela rede:** funciona de qualquer lugar com internet.
3. **Recursos compartilhados:** a mesma máquina física atende muitos clientes, separados uns dos outros.
4. **Elasticidade rápida:** cresce e encolhe conforme a demanda.
5. **Serviço medido:** há um relógio, como na conta de luz.

Faltou uma delas? Pode ser só uma hospedagem comum com nome bonito.

## Investimento ou despesa

Comprar é **investimento** (em inglês, CapEx): sai muito dinheiro de uma vez, e o equipamento perde valor com os anos. Alugar é **despesa** (OpEx): sai um pouco por mês, e para quando você para.

```python rodar
# Valores inventados, só para comparar as formas
compra = 60000          # servidores para o pico
manter = 1200           # energia, espaço e técnico por mês
hora = 1.10             # aluguel de uma máquina por hora

def nuvem(meses, comum=1, pico=20, dias_pico=7):
    horas_ano = 24 * 365
    por_ano = hora * (comum * horas_ano + (pico - comum) * 24 * dias_pico)
    return por_ano * meses / 12

print("meses   comprar    alugar")
for m in [6, 12, 24, 36, 60]:
    print("%5d %9.0f %9.0f" % (m, compra + manter * m, nuvem(m)))
```

Agora mude `comum=1` para `comum=20` e rode de novo. Quando o uso é alto **o tempo todo**, alugar pode sair mais caro. A nuvem brilha com demanda que varia.

## Pública, privada e híbrida

- **Pública:** a empresa vende para qualquer um. AWS, Azure, Google Cloud.
- **Privada:** a mesma ideia dentro de uma organização, em máquinas dela.
- **Híbrida:** parte em casa, parte fora. Bancos e hospitais usam muito, por regra ou por herança.
- **Multinuvem:** mais de uma pública ao mesmo tempo. Reduz a dependência e dobra o que a equipe precisa saber.

```classificar Isto é vantagem ou cuidado da nuvem?
Vantagem: criar um servidor em minutos; pagar só no mês de pico; testar uma ideia sem comprar nada; ter cópias em outra cidade com poucos cliques
Cuidado: a conta cresce se algo ficar ligado sem uso; sem internet, não há acesso; trocar de fornecedor dá trabalho; os dados ficam em máquinas de terceiros
```

## O que não muda

A nuvem não conserta programa lento, senha fraca nem banco mal desenhado. Ela executa seus erros mais rápido e em mais lugares. Tudo o que você viu em redes, sistemas operacionais e segurança continua valendo, só que o computador fica longe.

?? Uma escola tem um sistema de notas usado por 40 professores, o dia todo, o ano inteiro, sem picos. A nuvem compensa?
== Pelo argumento da elasticidade, pouco: o uso é constante.
== Ainda pode compensar por outros motivos: a escola não precisa de técnico para trocar disco, tem cópia de segurança e acesso de casa. A decisão compara o custo **total**, com as horas das pessoas, e não só o preço da máquina.

? Qual situação aproveita melhor a elasticidade da nuvem?
+ Site com picos de acesso em poucas semanas do ano
- Sistema com uso constante o dia todo
- Computador usado sem internet
- Programa que roda uma vez e não volta
= Elasticidade é crescer e encolher conforme a demanda varia.
? No modelo de despesa operacional (OpEx), a empresa
+ paga aos poucos, conforme o uso
- compra o equipamento de uma vez
- não paga nada no primeiro ano
- vira dona do servidor no final
= Comprar o equipamento é investimento, o CapEx.
? Uma hospedagem em que é preciso ligar para o vendedor e esperar dois dias por mais memória deixa de cumprir qual característica do NIST?
+ Autosserviço sob demanda
- Acesso pela rede
- Recursos compartilhados entre clientes
- Serviço medido
= Na nuvem, o próprio cliente cria e muda recursos, na hora. A demora também impede a elasticidade rápida.

# IaaS, PaaS, SaaS e quem cuida do quê
Você pode fazer pizza em casa do zero, comprar a massa pronta, pedir para entregar ou ir ao restaurante. A nuvem também vem em vários pontos de preparo.

## Três modelos

- **IaaS (infraestrutura como serviço):** você aluga a máquina virtual vazia. Instala o sistema, o banco, o programa. Liberdade total, trabalho total. Ex.: EC2, Compute Engine.
- **PaaS (plataforma como serviço):** você entrega só o código; a plataforma cuida do sistema, do certificado e das cópias. Ex.: Heroku, App Engine, Cloudflare Pages.
- **SaaS (software como serviço):** você só usa. Ex.: Gmail, Google Docs, o Lab LACOR.

| Camada | Em casa | IaaS | PaaS | SaaS |
|---|---|---|---|---|
| Aplicativo | você | você | você | fornecedor |
| Dados e acessos | você | você | você | você |
| Linguagem e bibliotecas | você | você | fornecedor | fornecedor |
| Sistema operacional | você | você | fornecedor | fornecedor |
| Servidor e disco | você | fornecedor | fornecedor | fornecedor |
| Prédio, energia e rede | você | fornecedor | fornecedor | fornecedor |

Repare na linha "Dados e acessos": é **sempre você**. Se alguém deixa a senha num papel, nenhum fornecedor resolve.

## Responsabilidade compartilhada

Os fornecedores chamam isso de **modelo de responsabilidade compartilhada**: eles cuidam da segurança **da** nuvem (prédio, discos, rede física), e você cuida da segurança **na** nuvem (configuração, senhas, quem acessa o quê).

A maioria dos vazamentos famosos na nuvem não veio de invasão ao fornecedor. Veio de uma pasta deixada pública, ou de uma chave de acesso publicada no GitHub.

```classificar De quem é a responsabilidade em uma máquina virtual (IaaS)?
Sua: atualizar o sistema operacional; configurar o firewall da máquina; escolher quem tem senha; corrigir uma falha no seu código
Do fornecedor: trocar o disco físico que queimou; guardar o prédio com vigilância; manter a energia ligada; descartar os discos velhos com segurança
```

## Como escolher

Uma regra prática: **suba o máximo que puder** nessa lista. Comece perguntando "existe pronto (SaaS)?". Se não, "alguma plataforma roda meu código?". Só desça para a máquina virtual quando precisar de algo que a plataforma não permite.

O motivo é o seu tempo. Cada camada sob sua responsabilidade é atualização às duas da manhã.

```python rodar
# Horas de trabalho por mês que cada modelo pede (estimativa para comparar)
tarefas = {
    "atualizar o sistema": ("casa", "iaas"),
    "trocar peças": ("casa",),
    "configurar o banco": ("casa", "iaas"),
    "publicar o código": ("casa", "iaas", "paas"),
    "controlar acessos": ("casa", "iaas", "paas", "saas"),
}
horas = {"atualizar o sistema": 6, "trocar peças": 4, "configurar o banco": 8, "publicar o código": 3, "controlar acessos": 2}
for modelo in ["casa", "iaas", "paas", "saas"]:
    total = sum(horas[t] for t, quem in tarefas.items() if modelo in quem)
    print("%-5s %2d horas %s" % (modelo, total, "#" * total))
```

## O preço da facilidade

Quanto mais pronto o serviço, mais difícil sair dele. É o **aprisionamento** (*lock-in*). Um banco de dados comum em uma máquina virtual muda de fornecedor em um fim de semana. Um sistema construído sobre dez serviços exclusivos pode levar um ano.

Não é para fugir de tudo que é exclusivo. É para saber o preço antes. Use formatos abertos nos **dados**, que são o que você não pode perder.

?? Uma startup de duas pessoas escolheu máquinas virtuais "para ter controle". O que você perguntaria?
== "Controle do quê, exatamente?" Se a resposta não for uma necessidade concreta, como um programa que a plataforma não aceita, estão pagando em horas por algo que não usam.
== Com duas pessoas, cada hora de manutenção sai do produto.

? Em qual modelo o cliente entrega o código e a plataforma cuida do sistema operacional?
+ PaaS
- IaaS
- SaaS
- Servidor próprio
= No IaaS, o sistema operacional é do cliente. No SaaS, nem o código é dele.
? Segundo a responsabilidade compartilhada, o que é sempre do cliente?
+ Os dados e quem pode acessá-los
- A energia do prédio
- A troca de discos com defeito
- A atualização do sistema em qualquer modelo
= Nem no SaaS o fornecedor escolhe as suas senhas ou com quem você compartilha.
? Uma empresa descobre que levaria um ano para sair do fornecedor atual. O nome desse problema é
+ aprisionamento, ou lock-in
- elasticidade
- latência
- redundância
= Ele cresce com o uso de serviços que só existem naquele fornecedor.

# Regiões, zonas e o que significa 99,9%
"Nossa disponibilidade é de 99,9%." Parece quase perfeito. Quantas horas por ano o sistema pode ficar fora do ar com essa promessa? Quase nove.

## A nuvem tem endereço

A nuvem é um conjunto de prédios. Uma **região** é uma área geográfica, como São Paulo. Dentro dela há **zonas de disponibilidade**: um ou mais prédios com energia e rede separadas, perto o bastante para conversar rápido e longe o bastante para não alagar juntos.

A escolha da região pesa em três coisas:

- **Distância:** a luz na fibra leva tempo. De Aracaju a São Paulo, uma ida e volta fica em algumas dezenas de milissegundos; até a Virgínia, passa de cem.
- **Lei:** alguns dados não podem sair do país, ou exigem cuidado extra quando saem.
- **Preço:** São Paulo costuma custar mais que a Virgínia.

## A conta dos noves

```python rodar
ano = 365 * 24 * 60   # minutos
for d in [99, 99.5, 99.9, 99.95, 99.99, 99.999]:
    fora = ano * (1 - d / 100)
    print("%7.3f%%  fora do ar: %6.0f min por ano = %5.1f horas" % (d, fora, fora / 60))
```

Cada nove a mais divide o tempo parado por dez, e custa muito mais que o anterior.

## Em série e em paralelo

Se o site depende do servidor **e** do banco, os dois precisam estar de pé. As probabilidades se **multiplicam**, e o resultado é pior que o de cada um:

$ série: A = A1 × A2

Se há duas cópias e basta **uma**, o sistema só cai quando as duas caem:

$ paralelo: A = 1 − (1 − A1) × (1 − A2)

```python rodar
def serie(*a):
    r = 1
    for x in a:
        r *= x
    return r

def paralelo(*a):
    cai = 1
    for x in a:
        cai *= 1 - x
    return 1 - cai

servidor, banco = 0.99, 0.995
print("um de cada:           %.4f" % serie(servidor, banco))
print("dois servidores:      %.4f" % serie(paralelo(servidor, servidor), banco))
print("dois de cada:         %.6f" % serie(paralelo(servidor, servidor), paralelo(banco, banco)))
```

Olhe a segunda linha: dobrar o servidor ajudou, e agora quem limita é o banco. É sempre assim: **o elo único** decide. Chamamos de **ponto único de falha**.

A conta do paralelo supõe que as falhas são **independentes**. Duas cópias no mesmo prédio caem juntas quando falta luz. Por isso se usa uma em cada zona.

## O que o contrato promete

O **SLA** (acordo de nível de serviço) diz a disponibilidade prometida e o que você recebe se ela falhar. Quase sempre é um desconto na próxima conta, e não o prejuízo da sua loja parada. E o SLA de máquina única costuma ser bem menor que o de máquinas em duas zonas.

```completar texto Complete com o que você viu
Um grupo de prédios em uma área geográfica é uma {{região|regiao}}.
Dentro dela, prédios com energia separada formam uma {{zona|zona de disponibilidade}}.
A peça sem cópia, que derruba tudo quando falha, é o ponto {{único|unico}} de falha.
O documento com a promessa de disponibilidade é o {{SLA}}.
```

?? Um sistema tem três servidores em três zonas, um banco com cópia, e usa um serviço de e-mail externo só para o "esqueci a senha". O serviço de e-mail caiu. O sistema está fora do ar?
== Para quem já entrou, não. Para quem esqueceu a senha, sim.
== Disponibilidade se mede por **função**. Um bom projeto deixa a parte quebrada quebrar sozinha: a tela avisa que o e-mail vai demorar, e o resto segue.

? Um sistema precisa do servidor (99%) e do banco (99%) ao mesmo tempo. A disponibilidade do conjunto é de cerca de
+ 98%
- 99%
- 99,99%
- 50%
= Em série, multiplica-se: 0,99 × 0,99 = 0,9801.
? Por que pôr as duas cópias em zonas diferentes?
+ Para que uma falha no prédio não derrube as duas
- Para dobrar a velocidade de cada pedido
- Porque a lei brasileira obriga
- Para gastar bem menos com transferência de dados
= A conta da redundância só vale se as falhas forem independentes.
? Com 99,9% de disponibilidade, o tempo máximo fora do ar em um ano é de cerca de
+ 9 horas
- 9 minutos
- 4 dias
- 1 minuto
= 0,1% de 8.760 horas são 8,76 horas.

# Contêineres na prática
"Na minha máquina funciona." Então vamos entregar a sua máquina. Um **contêiner** é quase isso: o programa com tudo de que ele precisa, em um pacote que roda igual em qualquer lugar.

## Por que não uma máquina virtual?

A máquina virtual leva um sistema operacional inteiro. O contêiner usa o núcleo (*kernel*) do sistema que já está lá e isola só o resto: arquivos, processos, rede. Por isso liga em menos de um segundo e pesa megabytes em vez de gigabytes.

```texto
Máquina virtual            Contêiner
[ app ][ app ]             [ app ][ app ][ app ]
[ SO  ][ SO  ]             [ bibliotecas de cada ]
[ hipervisor ]             [ Docker ou similar   ]
[ hardware   ]             [ SO único            ]
                           [ hardware            ]
```

## Imagem, contêiner e registro

- **Imagem:** a receita pronta e congelada. Não muda.
- **Contêiner:** a imagem em execução. Pode haver dez da mesma imagem.
- **Registro:** o lugar de onde se baixam imagens, como o Docker Hub.

É a mesma relação entre **classe** e **objeto**, ou entre a forma e o bolo.

## Escrever um Dockerfile

```yaml
# Dockerfile de um serviço em Python
FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
USER nobody
EXPOSE 8000
CMD ["python", "servidor.py"]
```

Cada instrução vira uma **camada**, e camadas que não mudaram são reaproveitadas. É por isso que `requirements.txt` é copiado **antes** do resto: as bibliotecas mudam pouco, o seu código muda toda hora.

```python rodar
# Quais camadas são refeitas quando um arquivo muda?
def construir(camadas, mudou):
    refazer = False
    total = 0
    for nome, usa, tempo in camadas:
        refazer = refazer or mudou in usa
        total += tempo if refazer else 0
        print("  %-8s %s" % ("refaz" if refazer else "reusa", nome))
    print("  tempo: %d s\n" % total)

ruim = [("imagem base", [], 20), ("copiar tudo", ["codigo", "bibliotecas"], 1), ("instalar bibliotecas", ["bibliotecas"], 90)]
bom = [("imagem base", [], 20), ("copiar lista", ["bibliotecas"], 1), ("instalar bibliotecas", ["bibliotecas"], 90), ("copiar código", ["codigo"], 1)]
print("Mudei uma linha do código, ordem ruim:")
construir(ruim, "codigo")
print("Mudei uma linha do código, ordem boa:")
construir(bom, "codigo")
```

Noventa segundos contra um, dezenas de vezes por dia.

```ordenar yaml Monte o Dockerfile de um serviço em Node
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
CMD ["node", "servidor.js"]
```

## Os comandos do dia a dia

Com meia dúzia de comandos, você resolve quase tudo. Quando algo não sobe, siga sempre o mesmo caminho: `docker ps -a` mostra se o contêiner morreu, `docker logs` diz o que ele reclamou, e `docker exec` deixa você olhar por dentro dos que ainda estão vivos.

```bash
docker build -t inscricoes:1.0 .        # cria a imagem
docker run -p 8080:8000 inscricoes:1.0  # liga: porta 8080 de fora, 8000 de dentro
docker ps                               # o que está rodando
docker logs <id>                        # o que o programa escreveu
docker exec -it <id> sh                 # entrar para investigar
docker compose up                       # subir vários juntos (app, banco, cache)
```

## O contêiner é descartável

Tudo que ele grava dentro de si some quando ele morre. Dados ficam em um **volume** (uma pasta de fora ligada nele) ou em um banco. Configuração e senha entram por **variáveis de ambiente**, nunca na imagem: quem baixar a imagem leva a senha junto.

E mais dois cuidados: fixe a versão da base (`3.13-slim`, e não `latest`, que muda sem avisar) e não rode como administrador.

?? Você apagou a senha do Dockerfile, criou a imagem de novo e publicou. Mas a versão de ontem tinha a senha. Resolveu?
== Não. A imagem de ontem continua no registro, e quem baixou também tem.
== A senha vazou: **troque a senha**. Apagar o rastro não desfaz a cópia.

? Qual a diferença entre imagem e contêiner?
+ A imagem é o pacote pronto; o contêiner é ela em execução
- A imagem é a foto da tela; o contêiner é o arquivo de texto
- A imagem roda no servidor; o contêiner só no notebook
- São dois nomes para a mesma coisa
= De uma imagem podem sair muitos contêineres iguais.
? Por que copiar a lista de bibliotecas antes do resto do código no Dockerfile?
+ Para reaproveitar a camada das bibliotecas quando só o código muda
- Porque o Docker exige ordem alfabética
- Para deixar as bibliotecas secretas
- Porque o código não roda sem isso
= Quando uma camada muda, todas as seguintes são refeitas.
? Um contêiner gravou pedidos em um arquivo interno e foi substituído por uma versão nova. O que houve com os pedidos?
+ Sumiram com o contêiner antigo
- Passaram sozinhos para o contêiner novo
- Foram para a imagem
- Ficaram no registro
= Dados que importam vão para um volume ou um banco de dados.

# Orquestrar contêineres
Um contêiner você liga na mão. E quando são oitenta, em dez máquinas, e uma delas queima às três da manhã? Alguém precisa notar, religar em outro lugar e avisar a rede. Esse alguém é o **orquestrador**.

## Estado desejado

O **Kubernetes** (ou K8s) é o orquestrador mais usado. A ideia central é simples e poderosa: você não dá ordens, você **descreve como quer que esteja**. Um programa compara o desejado com o real, sem parar, e corrige a diferença.

É o mesmo laço do robô seguidor de linha: medir, comparar, corrigir.

```python rodar
import random
random.seed(4)
desejado = 4
vivos = ["app-1"]
proximo = 2
for minuto in range(8):
    if minuto in (3, 5) and vivos:
        morto = random.choice(vivos)
        vivos.remove(morto)
        print("%d: %s caiu" % (minuto, morto))
    if minuto == 6:
        desejado = 2
        print("6: agora quero 2")
    while len(vivos) < desejado:
        vivos.append("app-%d" % proximo)
        proximo += 1
    while len(vivos) > desejado:
        vivos.pop()
    print("%d: desejado %d, rodando %s" % (minuto, desejado, vivos))
```

Ninguém escreveu "se cair, religue". A regra "faça o real igual ao desejado" já resolve queda, crescimento e redução.

## O vocabulário

```ligar Junte cada peça do Kubernetes ao que ela faz
Pod = menor unidade: um ou mais contêineres que vivem juntos
Deployment = mantém o número certo de cópias e troca a versão aos poucos
Service = endereço fixo que reparte os pedidos entre as cópias
Node = uma das máquinas do conjunto
Ingress = porta de entrada que leva cada domínio ao serviço certo
Secret = guarda senhas fora da imagem
```

## Descrever em um arquivo

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: inscricoes
spec:
  replicas: 3
  selector:
    matchLabels: { app: inscricoes }
  template:
    metadata:
      labels: { app: inscricoes }
    spec:
      containers:
        - name: web
          image: registro.exemplo/inscricoes:1.4
          ports: [{ containerPort: 8000 }]
          readinessProbe:
            httpGet: { path: /pronto, port: 8000 }
          resources:
            requests: { cpu: 100m, memory: 128Mi }
            limits: { memory: 256Mi }
```

Duas partes que muita gente esquece:

- **`readinessProbe`:** a pergunta "você está pronto?". Sem ela, um contêiner que ainda está abrindo já recebe pedidos e devolve erro.
- **`resources`:** quanto cada um pode usar. Sem limite, um programa com vazamento de memória derruba os vizinhos.

## Trocar a versão sem parar

```passos Atualização gradual, da 1.4 para a 1.5
[1.4] [1.4] [1.4]
> Três cópias no ar.
---
[1.4] [1.4] [1.4] [1.5 abrindo]
> Sobe uma nova. Ela ainda não recebe ninguém.
---
[1.4] [1.4] [1.5 pronta]
> Respondeu "pronta": entra no rodízio, e uma antiga sai.
---
[1.5] [1.5] [1.5]
> Repete até o fim. Se a 1.5 nunca ficasse pronta, a troca pararia ali, com a 1.4 atendendo.
```

Durante a troca, **as duas versões convivem**. Se a 1.5 apagou uma coluna do banco, a 1.4 quebra. Mudança de banco se faz em etapas: primeiro acrescenta, depois troca o código, só então remove.

## Você precisa disso?

Provavelmente ainda não. Kubernetes cobra caro em conhecimento e manutenção. Para um sistema com dois ou três serviços, uma plataforma pronta (PaaS) ou um único servidor com `docker compose` atende bem. Aprenda os conceitos, que aparecem em entrevistas, e adote quando o número de peças pedir.

?? Um contêiner entra em um ciclo: liga, dá erro, morre, o Kubernetes religa, dá erro... O orquestrador está com defeito?
== Não, ele faz o que foi pedido: manter uma cópia viva. O estado aparece como `CrashLoopBackOff`, e a espera entre tentativas vai aumentando.
== O defeito está no programa ou na configuração. O caminho é ler os registros do contêiner que morreu.

? O que significa trabalhar com estado desejado?
+ Descrever como o sistema deve estar e deixar o orquestrador corrigir as diferenças
- Escrever um roteiro com cada comando na ordem
- Desejar que nada falhe e conferir uma vez por dia
- Manter um estado global dentro do programa
= O laço compara o real com o desejado o tempo todo.
? Para que serve a readinessProbe?
+ Só mandar pedidos para a cópia que já está pronta
- Medir o tamanho da imagem
- Escolher a máquina mais barata
- Guardar senhas
= Sem ela, a cópia que ainda está abrindo recebe pedidos e devolve erro.
? Durante uma atualização gradual, o que é preciso garantir?
+ Que a versão antiga e a nova funcionem com o mesmo banco ao mesmo tempo
- Que todos os usuários saiam antes
- Que exista uma única cópia no ar
- Que a versão nova use outra linguagem
= Por alguns minutos as duas atendem, então a mudança no banco precisa servir às duas.

# Guardar arquivos e dados na nuvem
As fotos dos robôs, o banco de inscrições e o disco do servidor são "dados". Guardar os três do mesmo jeito é caro, lento ou perigoso.

## Três formas de armazenar

| Tipo | Como se usa | Bom para | Exemplo |
|---|---|---|---|
| Bloco | um disco ligado a uma máquina | banco de dados, sistema | EBS |
| Arquivo | uma pasta de rede para várias máquinas | programas antigos que esperam pasta | EFS |
| Objeto | pedidos HTTP: enviar e baixar | fotos, vídeos, cópias, sites | S3, R2 |

No **armazenamento de objetos** não há pastas de verdade: cada objeto tem uma chave, como `2026/robos/foto1.jpg`, um conteúdo e alguns metadados. Não dá para mudar um pedaço; você troca o objeto inteiro. Em troca, ele cresce sem limite prático e custa pouco.

## Durável não é o mesmo que disponível

- **Disponibilidade:** consigo ler agora?
- **Durabilidade:** o dado ainda existe?

Os grandes serviços de objetos prometem durabilidade de onze noves (99,999999999%): guardam várias cópias em prédios diferentes. Guarde dez milhões de arquivos, e a expectativa é perder um a cada dez mil anos.

Mas atenção: essa conta é para **falha de disco**. Se o seu programa apagar o arquivo, todas as cópias são apagadas com perfeição.

## Cópia de segurança

Replicação não é cópia de segurança. A réplica repete o erro em milissegundos. A cópia guarda o **passado**.

A regra **3-2-1**: três cópias, em dois tipos de lugar, uma delas fora (outra conta, outro fornecedor, desligada da rede). A de fora protege até de quem invadiu a sua conta.

Duas siglas para conversar com o cliente:

- **RPO:** quanto dado posso perder? Se a cópia é diária, até 24 horas.
- **RTO:** em quanto tempo volto a funcionar?

```python rodar
# Quanto se perde e quanto se espera, conforme a cópia
def plano(nome, intervalo_h, tamanho_gb, velocidade_gb_h, preparo_h):
    print("%-22s perde até %5.1f h, volta em %4.1f h" % (nome, intervalo_h, preparo_h + tamanho_gb / velocidade_gb_h))

plano("cópia diária em arquivo", 24, 200, 50, 1)
plano("cópia de hora em hora", 1, 200, 50, 1)
plano("registro contínuo", 0.1, 200, 50, 1.5)
plano("réplica pronta", 0.01, 0, 1, 0.1)
```

E a regra que mais se descumpre: **cópia que nunca foi restaurada não é cópia, é esperança**. Marque no calendário um teste de restauração.

## Classes e ciclo de vida

Objeto pouco acessado pode ir para uma classe fria: guardar fica muito mais barato, e ler fica mais caro e às vezes demora horas. Regras de ciclo de vida fazem isso sozinhas:

```json
{
  "regra": "registros",
  "depois_de_30_dias": "mover para acesso raro",
  "depois_de_180_dias": "mover para arquivo morto",
  "depois_de_5_anos": "apagar"
}
```

## Banco gerenciado

Você pode instalar o PostgreSQL em uma máquina ou usar um **banco gerenciado**: o fornecedor faz as cópias, aplica correções e troca a máquina quando ela falha. Custa mais por hora e devolve suas noites. Para quase todo projeto que começa, é a escolha certa. O que continua com você: modelo, índices, consultas e quem tem acesso.

```classificar Onde guardar cada coisa?
Objetos: fotos dos robôs; vídeos das partidas; arquivos do site; cópias antigas do banco
Banco de dados: inscrições; placar de cada partida; quem é de qual equipe
Disco em bloco: os arquivos internos do PostgreSQL que você mesmo instalou; o sistema operacional da máquina
```

?? A equipe guarda uma réplica do banco em outra região e cancelou as cópias diárias "porque já temos redundância". Um script apagou a tabela errada. E agora?
== A réplica apagou junto, quase no mesmo instante. Não há de onde recuperar.
== Redundância protege da **falha da máquina**. Cópia com histórico protege do **erro humano** e do ataque. São necessárias as duas.

? O que o RPO define?
+ Quanto dado se aceita perder
- Em quanto tempo o sistema volta
- O preço por gigabyte
- O número de réplicas
= O tempo para voltar é o RTO.
? Por que a replicação não substitui a cópia de segurança?
+ Porque ela repete na hora os erros e as exclusões
- Porque ela é mais lenta que a cópia
- Porque só funciona com arquivos pequenos
- Porque a réplica fica no mesmo disco
= A cópia guarda versões do passado; a réplica só conhece o presente.
? Onde guardar 200 mil fotos que serão servidas em um site?
+ No armazenamento de objetos
- Em uma coluna do banco relacional
- No disco de um contêiner
- Na memória do servidor
= É barato, cresce sem limite prático e entrega por HTTP.

# Rede e identidade na nuvem
Em 2019, um banco americano teve dados de mais de 100 milhões de clientes expostos na nuvem. Havia um firewall mal configurado e uma identidade com permissão demais. As duas partes desta aula.

## Uma rede só sua

A **VPC** (nuvem privada virtual) é uma rede isolada dentro do fornecedor, com faixas de endereços que você escolhe. Nela se criam **sub-redes**:

- **Pública:** tem caminho para a internet. Só o balanceador de carga fica aqui.
- **Privada:** sem entrada direta. Servidores e banco ficam aqui.

```texto
internet
   |
[balanceador]        sub-rede pública   10.0.1.0/24
   |
[servidores]         sub-rede privada   10.0.2.0/24
   |
[banco]              sub-rede privada   10.0.3.0/24
```

Se o banco precisa de endereço público "para eu acessar de casa", o desenho está errado. Use uma VPN ou um ponto de entrada controlado.

## Grupos de segurança

São firewalls ligados a cada recurso. O padrão certo é **negar tudo** e abrir só o necessário:

```python rodar
regras = [
    # de onde, para onde, porta
    ("internet", "balanceador", 443),
    ("balanceador", "servidores", 8000),
    ("servidores", "banco", 5432),
]
def passa(origem, destino, porta):
    return (origem, destino, porta) in regras

for teste in [("internet", "balanceador", 443), ("internet", "banco", 5432), ("servidores", "banco", 5432), ("internet", "servidores", 22)]:
    print("%-12s -> %-12s %5d  %s" % (teste + ("passa" if passa(*teste) else "bloqueado",)))
```

## Identidade: quem pode fazer o quê

O **IAM** (gestão de identidade e acesso) responde a três perguntas em cada pedido: **quem** é, **o que** quer fazer e **em qual** recurso.

- **Usuário:** uma pessoa.
- **Grupo:** pessoas com a mesma função.
- **Papel** (*role*): permissões que uma máquina ou um serviço "veste" por um tempo, sem senha guardada.
- **Política:** o texto que permite ou nega.

```json
{
  "efeito": "permitir",
  "acoes": ["objetos:ler", "objetos:gravar"],
  "recurso": "fotos-dos-robos/*"
}
```

## Privilégio mínimo

Cada identidade recebe só o que precisa. O serviço que mostra fotos **lê** fotos; ele não apaga servidores. Se for invadido, o estrago fica do tamanho da permissão.

O contrário é o asterisco: `"acoes": ["*"], "recurso": "*"`. Funciona de primeira, e é por isso que é tão comum e tão perigoso.

```classificar Boa prática ou risco?
Boa prática: verificação em duas etapas na conta principal; papel temporário para o servidor ler o banco; revisar permissões a cada semestre; banco em sub-rede privada
Risco: chave de acesso dentro do código; todos usando a mesma conta de administrador; permissão com asterisco para testar; porta 22 aberta para a internet toda
```

## A conta raiz e as chaves

A conta que criou tudo pode tudo, inclusive apagar tudo. Guarde-a com verificação em duas etapas e use no dia a dia uma conta menor.

Chaves de acesso no GitHub são encontradas por robôs em **minutos**. O resultado clássico: dezenas de máquinas ligadas para minerar moeda, e uma conta de milhares de reais. Se vazou, revogue a chave primeiro e investigue depois.

?? Um estagiário precisa consultar os registros do sistema por uma semana. Como dar acesso?
== Um papel só de **leitura**, só nos **registros**, com data para **expirar**.
== Repare nas três limitações: ação, recurso e tempo. "Coloca no grupo de administradores que é mais rápido" fica lá para sempre.

? Onde deve ficar o banco de dados em uma rede bem desenhada?
+ Em uma sub-rede privada, acessível só pelos servidores
- Na sub-rede pública, com senha forte
- Fora da VPC
- No mesmo endereço do balanceador
= Sem entrada direta da internet, ele nem aparece para quem procura portas abertas.
? O princípio do privilégio mínimo diz que
+ cada identidade recebe só as permissões de que precisa
- só o diretor tem acesso ao sistema
- a senha deve ser a menor possível
- todos começam como administradores e perdem acesso com o tempo
= Assim, uma conta invadida causa o menor estrago possível.
? Você publicou por engano uma chave de acesso no GitHub. Qual é a primeira ação?
+ Revogar a chave
- Apagar o arquivo e enviar de novo
- Deixar o repositório privado e esperar
- Avisar os colegas na segunda-feira
= O histórico guarda a chave, e robôs a encontram em minutos. Só a revogação a torna inútil.

# Sem servidor: funções sob demanda
Um aluno envia uma foto, e ela precisa virar miniatura. Isso acontece vinte vezes por dia. Vale manter um servidor ligado 24 horas para trabalhar um minuto?

## A ideia

Em **serverless** (sem servidor), você escreve uma **função** e diz qual **evento** a dispara. O fornecedor liga a máquina, roda, cobra pelos milissegundos e desliga. Há servidor, claro; só não é problema seu.

Eventos comuns:

- um pedido HTTP;
- um arquivo novo no armazenamento;
- uma mensagem em uma fila;
- um horário, como "todo dia às 3h".

```javascript
export async function aoEnviarFoto(evento) {
  const foto = await objetos.ler(evento.chave);
  const pequena = await reduzir(foto, 320);
  await objetos.gravar(`miniaturas/${evento.chave}`, pequena);
}
```

## A partida a frio

Se a função não roda há um tempo, o fornecedor precisa preparar o ambiente antes: é a **partida a frio** (*cold start*), de dezenas de milissegundos a alguns segundos. Depois ela fica morna por alguns minutos.

```python rodar
# Pedidos chegando em certos minutos; a função esfria depois de 10 min parada
chegadas = [0, 1, 2, 3, 30, 31, 90, 91, 92, 200]
ultimo = None
for t in chegadas:
    frio = ultimo is None or t - ultimo > 10
    print("minuto %3d: %4d ms %s" % (t, 60 + (900 if frio else 0), "(partida a frio)" if frio else ""))
    ultimo = t
```

Para uma tarefa de fundo, ninguém nota. Para o primeiro clique do cliente, nota-se. Linguagens leves e poucas bibliotecas diminuem o problema.

## Sem memória entre chamadas

Cada chamada pode cair em uma máquina diferente. Guardar algo em uma variável global e contar com aquilo depois é um defeito que só aparece às vezes. O que precisa durar vai para um banco, um cache ou um objeto.

```python rodar
import random
random.seed(1)
maquinas = [{"contador": 0}, {"contador": 0}, {"contador": 0}]
banco = {"contador": 0}
for pedido in range(9):
    m = random.choice(maquinas)
    m["contador"] += 1
    banco["contador"] += 1
print("na memória de cada máquina:", [m["contador"] for m in maquinas])
print("no banco:", banco["contador"])
```

## Pode rodar duas vezes

Muitos disparadores garantem entrega **pelo menos uma vez**. Se a rede falhar na confirmação, a função roda de novo. Ela precisa ser **idempotente**: executar duas vezes dá o mesmo resultado que uma. Gravar a miniatura de novo não faz mal. Cobrar o cartão de novo faz.

O remédio é um identificador do evento: antes de cobrar, veja se aquele número já foi processado.

## Quando a conta vira

```python rodar
def funcoes(pedidos, ms=200, por_milhao=1.0, por_gb_s=0.09, gb=0.25):
    return pedidos / 1e6 * por_milhao + pedidos * ms / 1000 * gb * por_gb_s / 1000 * 1.0

servidor = 90.0   # por mês, sempre ligado (valores de exemplo)
print("pedidos/mês   funções  servidor")
for p in [10**4, 10**6, 10**7, 10**8]:
    print("%11d %9.2f %9.2f %s" % (p, funcoes(p), servidor, "<- servidor ganha" if funcoes(p) > servidor else ""))
```

Uso raro ou irregular: funções. Uso pesado e constante: um servidor. Também não servem bem para tarefas longas (há limite de tempo) nem para conexões abertas por horas.

```classificar Função sob demanda ou servidor sempre ligado?
Função: gerar a miniatura de uma foto enviada; mandar um relatório toda segunda às 8h; receber o aviso de pagamento de outro sistema
Servidor: partida multijogador com conexão aberta por uma hora; processamento de vídeo por 6 horas seguidas; API com milhares de pedidos por segundo o dia todo
```

?? Uma função de "enviar e-mail de boas-vindas" às vezes manda dois e-mails. O código está certo e só tem uma chamada de envio. O que está acontecendo?
== O evento foi entregue duas vezes, o que é permitido pelo serviço.
== Guarde o identificador do evento ao processar e ignore os repetidos.

? O que é a partida a frio?
+ O tempo extra para preparar o ambiente da função que estava parada
- O desligamento do servidor por calor
- A primeira versão do código
- Um erro de memória
= Depois da primeira chamada, a função continua pronta por alguns minutos.
? Por que uma função sob demanda precisa ser idempotente?
+ Porque o mesmo evento pode ser entregue mais de uma vez
- Porque ela só aceita números inteiros
- Porque não há banco de dados na nuvem
- Porque o código é público
= Rodar duas vezes deve dar o mesmo resultado que rodar uma.
? Uma API recebe tráfego alto e constante, dia e noite. Em geral, o que sai mais barato?
+ Servidores sempre ligados
- Uma função por pedido
- Desligar a API à noite
- Rodar no computador da equipe
= O modelo por chamada compensa no uso raro ou irregular.

# Infraestrutura como código
Lúcia montou o servidor clicando no painel, durante três meses. Lúcia saiu da empresa. Alguém sabe montar outro igual? Esse servidor tem até nome: **floco de neve**, único e impossível de refazer.

## Um arquivo no lugar de cliques

**Infraestrutura como código** (IaC) é descrever redes, máquinas e permissões em arquivos de texto, guardados no Git. Uma ferramenta lê e cria tudo. As mais conhecidas são Terraform e OpenTofu.

```yaml
# Terraform, na linguagem HCL
resource "maquina" "web" {
  tamanho = "pequena"
  regiao  = "sao-paulo"
  copias  = 2
}

resource "banco" "principal" {
  motor      = "postgres"
  versao     = "17"
  backup_dias = 14
}
```

O que se ganha:

- **Repetir:** o ambiente de testes nasce igual ao real.
- **Revisar:** a mudança passa por um pull request, como o código.
- **Voltar:** o Git sabe como era ontem.
- **Documentar:** o arquivo não mente sobre o que está no ar.

## Declarativo: diga o quê, não o como

Um roteiro com comandos é **imperativo**: "crie duas máquinas". Rode duas vezes e terá quatro. O **declarativo** diz "devem existir duas máquinas". Rode cem vezes e terá duas.

```python rodar
real = {"web-1": "pequena", "velho": "grande"}
desejado = {"web-1": "media", "web-2": "media"}

def planejar(real, desejado):
    plano = []
    for nome in sorted(set(real) | set(desejado)):
        if nome not in real:
            plano.append(("+ criar", nome, desejado[nome]))
        elif nome not in desejado:
            plano.append(("- apagar", nome, real[nome]))
        elif real[nome] != desejado[nome]:
            plano.append(("~ mudar", nome, real[nome] + " -> " + desejado[nome]))
    return plano

for p in planejar(real, desejado):
    print("%-9s %-6s %s" % p)
real = dict(desejado)
print("de novo:", planejar(real, desejado) or "nada a fazer")
```

Esse é o coração do comando `plan`: mostrar a diferença **antes** de mexer.

```ordenar texto O caminho seguro de uma mudança
Mudar o arquivo em um ramo do Git
Gerar o plano e ler o que será criado, mudado e apagado
Pedir a revisão de um colega
Aplicar no ambiente de testes
Aplicar no ambiente real
Conferir os gráficos depois da mudança
```

## O estado

A ferramenta guarda um arquivo de **estado** com o que ela criou. Ele precisa ficar em um lugar compartilhado e com trava, para que duas pessoas não apliquem ao mesmo tempo. E costuma conter senhas, então nunca vai para o Git.

## Desvio

Alguém muda algo no painel "só para resolver rápido". O arquivo diz uma coisa e a realidade, outra: é o **desvio** (*drift*). Na próxima aplicação, a mudança manual é desfeita, às vezes no pior momento. A regra é: emergência se resolve no painel, e **no mesmo dia** vai para o arquivo.

## Gado, e não bichos de estimação

Uma frase famosa da área: servidor não deve ser bicho de estimação, com nome e tratamento especial. Deve ser gado: numerado, igual aos outros, substituível. Se um adoece, sobe outro no lugar. Isso se chama **infraestrutura imutável**: não se conserta a máquina, troca-se por uma nova feita da receita.

?? Você lê o plano e aparece "- apagar banco principal, + criar banco principal". Você só mudou o nome dele. O que fazer?
== **Não aplicar.** Algumas mudanças não podem ser feitas no lugar, e a ferramenta destrói e recria. Os dados iriam junto.
== É para isso que se lê o plano. As ferramentas têm proteção contra exclusão; ligue-a em tudo que guarda dados.

? Qual é a vantagem do estilo declarativo?
+ Aplicar várias vezes leva sempre ao mesmo resultado
- Roda mais rápido que o imperativo
- Dispensa a revisão
- Não precisa de arquivo
= Descreve-se o estado final, e a ferramenta calcula a diferença.
? O que é o desvio (drift)?
+ A diferença entre o arquivo e o que está de fato no ar
- A demora para criar uma máquina
- A mudança de fornecedor
- O crescimento da conta mensal
= Costuma nascer de mudanças feitas à mão no painel.
? Antes de aplicar uma mudança de infraestrutura, o mais importante é
+ ler o plano e procurar o que será apagado
- desligar o banco de dados
- apagar o arquivo de estado
- aplicar primeiro no ambiente real
= Uma troca de nome pode virar "apagar e recriar", com os dados junto.

# Entrega contínua
Há equipes que publicam uma vez por mês, numa sexta à noite, com pizza e medo. Outras publicam trinta vezes por dia, no meio da tarde, sem ninguém notar. O segundo grupo tem **menos** problemas. Parece contraditório?

## Lotes pequenos

Trinta mudanças juntas que quebram algo: qual delas foi? Uma mudança que quebra algo: foi ela. Publicar pouco de cada vez torna o erro fácil de achar e de desfazer. Mas só funciona se publicar for **automático**.

- **Integração contínua (CI):** todo código novo é juntado e testado várias vezes ao dia.
- **Entrega contínua:** tudo que passa nos testes está pronto para ir ao ar com um clique.
- **Implantação contínua:** nem o clique. Passou, publicou.

As duas últimas têm a mesma sigla, CD, e muita gente confunde.

## A esteira

```yaml
# Um fluxo do GitHub Actions
name: publicar
on:
  push: { branches: [main] }
jobs:
  verificar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with: { node-version: 22 }
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
```

A ordem importa: o que é rápido e falha mais vem primeiro. Não faz sentido esperar dez minutos para saber que faltou um ponto e vírgula.

```python rodar
# (nome, minutos, chance de achar um problema)
etapas = [("formatação", 0.5, 0.20), ("tipos", 1, 0.15), ("testes rápidos", 3, 0.25), ("testes de tela", 12, 0.10)]
def espera_media(ordem):
    total, chega = 0, 1
    for nome, minutos, falha in ordem:
        total += chega * minutos
        chega *= 1 - falha
    return total
print("do rápido ao lento: %.1f min" % espera_media(etapas))
print("do lento ao rápido: %.1f min" % espera_media(etapas[::-1]))
```

## Formas de publicar

| Estratégia | Como é | Voltar atrás |
|---|---|---|
| Recriar | desliga a velha, liga a nova | lento, com o site fora |
| Gradual | troca uma cópia por vez | troca de volta |
| Azul e verde | dois ambientes; vira a chave de um para o outro | vira a chave, em segundos |
| Canário | 1% dos usuários primeiro, depois 10%, depois todos | poucos foram afetados |

O nome **canário** vem das minas de carvão: o pássaro sentia o gás antes das pessoas.

```passos Publicação canário com um defeito
versão 1: 99%   versão 2: 1%
> Erros na v1: 0,1%. Erros na v2: 0,1%. Pode avançar.
---
versão 1: 90%   versão 2: 10%
> Erros na v1: 0,1%. Erros na v2: 4%. Algo está errado.
---
versão 1: 100%  versão 2: 0%
> A volta foi automática. Um em cada dez usuários viu o problema por alguns minutos, e não todos por horas.
```

## Chaves de funcionalidade

Publicar o código e **ligar** a novidade podem ser momentos diferentes. Uma chave (*feature flag*) esconde a função até a hora certa, ou a mostra só para a equipe:

```javascript
if (chaves.ligada('novo-placar', usuario)) mostrarNovoPlacar();
else mostrarPlacar();
```

Lembre-se de apagar as chaves velhas. Cada uma dobra os caminhos possíveis do programa.

## As quatro medidas

O estudo DORA acompanha milhares de equipes e usa medidas como: **frequência** de publicação, **tempo** do código até o ar, **taxa de falha** das mudanças e **tempo para se recuperar**. O achado mais conhecido: as equipes rápidas também costumam ser as estáveis. Velocidade e segurança andam juntas quando a esteira é boa.

?? O chefe proíbe publicar às sextas, "para não ter problema no fim de semana". É uma boa regra?
== É um sintoma: a equipe não confia nos testes nem na volta atrás.
== Enquanto isso for verdade, a proibição é prudente. O objetivo é melhorar a esteira até a regra perder o sentido.

? Por que publicar mudanças pequenas com frequência reduz o risco?
+ Porque fica fácil achar e desfazer a mudança que causou o problema
- Porque mudanças pequenas não têm defeitos
- Porque os testes deixam de ser necessários
- Porque os usuários não usam o sistema no meio da tarde
= Em um lote grande, qualquer uma das trinta mudanças pode ser a culpada.
? Na publicação canário, a versão nova
+ vai primeiro para uma parte pequena dos usuários
- substitui todas as cópias de uma vez
- fica em um ambiente que ninguém acessa
- só é publicada à noite
= Se algo der errado, poucos são afetados, e a volta é rápida.
? Em que ordem ficam as verificações na esteira?
+ As rápidas primeiro, as demoradas depois
- As mais demoradas primeiro, para garantir
- Em ordem alfabética
- Todas depois de publicar
= Assim, o erro simples aparece em segundos.

# Observar: métricas, registros e rastros
O cliente liga: "o site está lento". Você abre o seu computador, e está rápido. Lento para quem? Desde quando? Em qual página? Sem medir, resta adivinhar.

## Três tipos de sinal

- **Métricas:** números ao longo do tempo. "340 pedidos por segundo, 2% com erro." Baratas, ótimas para alarme.
- **Registros** (*logs*): o que aconteceu, evento por evento. "14:02:11 pedido 8841 recusado: cartão vencido." Ótimos para entender o caso.
- **Rastros** (*traces*): o caminho de **um** pedido por todos os serviços, com o tempo de cada trecho. Ótimos para achar onde demora.

As métricas dizem **que** há um problema, os rastros dizem **onde**, os registros dizem **por quê**.

## A média mente

```python rodar
tempos = [80] * 95 + [90, 100, 3000, 4200, 6000]   # milissegundos de 100 pedidos
tempos.sort()
def percentil(p):
    return tempos[min(len(tempos) - 1, int(len(tempos) * p / 100))]
print("média: %.0f ms" % (sum(tempos) / len(tempos)))
for p in [50, 90, 95, 99]:
    print("p%d: %d ms" % (p, percentil(p)))
```

A média diz 210 ms, um tempo que **ninguém** teve. O **p50** mostra o caso típico, e o **p99** mostra o que sofrem os azarados. E se uma página faz 50 pedidos, cerca de 40% dos usuários encontram pelo menos um dos lentos.

## Quatro sinais de ouro

O livro de SRE do Google sugere começar por quatro:

1. **Latência:** quanto demora.
2. **Tráfego:** quantos pedidos chegam.
3. **Erros:** quantos falham.
4. **Saturação:** o quão cheio está (memória, disco, fila).

## Objetivo e orçamento de erro

- **SLI:** o que se mede. "Porcentagem de pedidos respondidos em menos de 300 ms."
- **SLO:** a meta interna. "99,5% no mês."
- **SLA:** o contrato com o cliente, com punição. Fica abaixo do SLO, para sobrar margem.

A diferença até 100% é o **orçamento de erro**. Se a meta é 99,5%, 0,5% dos pedidos podem falhar. Enquanto sobra orçamento, publique novidades. Se acabou, pare e arrume. A briga entre "quero lançar" e "quero estabilidade" vira uma conta.

```python rodar
pedidos = 2000000
meta = 99.5
falhas = [1200, 900, 5100, 800]    # por semana
orcamento = round(pedidos * (100 - meta) / 100)
print("orçamento do mês: %d falhas" % orcamento)
for semana, f in enumerate(falhas, 1):
    orcamento -= f
    print("semana %d: gastou %4d, sobra %5d (%s)" % (semana, f, orcamento, "pode publicar" if orcamento > 2000 else "segurar as mudanças"))
```

## Alarme bom e alarme ruim

Um alarme deve significar "alguém precisa agir **agora**". Se toca vinte vezes por noite sem motivo, na vigésima primeira ninguém levanta. Avise sobre o que o **usuário sente** (erros, demora), e não sobre toda causa possível (processador em 80% pode ser só um servidor bem aproveitado).

```classificar Acordar alguém ou deixar para amanhã?
Acordar: um em cada cinco pagamentos está falhando; o site não responde há 3 minutos; o disco do banco enche em 40 minutos
Amanhã: o processador passou de 80% por um minuto; o certificado vence em 25 dias; uma cópia do servidor reiniciou sozinha e voltou
```

## Depois do incidente

Escreve-se um **relato sem culpados** (*postmortem*): linha do tempo, impacto, causas e o que muda. A pergunta é "por que o sistema permitiu?", e não "quem fez?". Onde se pune, as pessoas escondem, e o mesmo erro volta.

?? O painel mostra 0 erros por minuto. Está tudo bem?
== Olhe o **tráfego**. Se também for zero, talvez ninguém esteja conseguindo chegar ao servidor.
== Por isso se combinam os sinais, e se usa um robô de fora que tenta entrar no site como um cliente faria.

? Para saber em qual serviço um pedido específico demorou, o melhor sinal é
+ o rastro
- a métrica de processador
- a média do dia
- o SLA
= O rastro mostra o tempo de cada trecho do caminho daquele pedido.
? O p99 de latência é 3 segundos. Isso quer dizer que
+ 1 em cada 100 pedidos demora 3 segundos ou mais
- 99 em cada 100 pedidos demoram 3 segundos
- a média é de 3 segundos
- o servidor cai a cada 99 pedidos
= 99% ficam abaixo desse tempo.
? O orçamento de erro do mês acabou. O que a equipe faz?
+ Segura as novidades e trabalha na estabilidade
- Aumenta a meta para 100%
- Desliga os alarmes
- Publica mais rápido para compensar
= Ele transforma a discussão entre lançar e estabilizar em uma regra combinada.

# A conta no fim do mês
Um estudante deixou uma máquina com placa de vídeo ligada depois do trabalho da disciplina. Trinta dias depois, chegou a fatura. Na nuvem, esquecer custa dinheiro, então custo também é assunto de engenharia.

## Do que se paga

- **Computação:** por hora ou segundo, conforme o tamanho.
- **Armazenamento:** por gigabyte por mês.
- **Saída de dados:** o tráfego que **sai** da nuvem para a internet. Costuma ser a surpresa.
- **Pedidos:** alguns serviços cobram por mil ou por milhão de operações.
- **O que está parado:** disco sem máquina, endereço reservado, balanceador sem tráfego.

```python rodar
# Preços de exemplo, em reais. Consulte sempre a tabela atual do fornecedor
preco = {"maquina_h": 0.60, "disco_gb": 0.80, "objeto_gb": 0.15, "saida_gb": 0.70}
uso = {
    "2 máquinas o mês todo": 2 * 730 * preco["maquina_h"],
    "máquina de teste esquecida": 730 * preco["maquina_h"],
    "100 GB de disco": 100 * preco["disco_gb"],
    "500 GB de fotos": 500 * preco["objeto_gb"],
    "2.000 GB de saída": 2000 * preco["saida_gb"],
}
total = sum(uso.values())
for nome, valor in sorted(uso.items(), key=lambda x: -x[1]):
    print("%-28s %8.2f  %4.0f%%" % (nome, valor, 100 * valor / total))
print("%-28s %8.2f" % ("total", total))
```

As fotos custam pouco para guardar e muito para **entregar**. Uma rede de distribuição (CDN) com cache na borda ataca justo a maior linha.

## Quatro jeitos de comprar a mesma máquina

| Forma | Preço | Para quê |
|---|---|---|
| Sob demanda | cheio | uso incerto, testes |
| Compromisso de 1 ou 3 anos | desconto grande | a base que nunca desliga |
| Sobra de capacidade (*spot*) | desconto enorme | tarefa que aceita ser interrompida |
| Camada gratuita | zero até um limite | aprender |

A máquina *spot* pode ser tomada de volta com poucos minutos de aviso. É ótima para processar imagens em lote e péssima para o banco de dados.

## Reduzir sem perder qualidade

1. **Desligar** o que ninguém usa: ambientes de teste à noite e no fim de semana.
2. **Diminuir** máquinas ociosas. Se o processador passa o mês em 5%, ela é grande demais.
3. **Escalar sozinho**, para acompanhar a demanda.
4. **Guardar no lugar certo:** dado frio em classe fria.
5. **Corrigir o programa:** uma consulta sem índice pode ser a diferença entre uma máquina e quatro.

```python rodar
horas_mes = 730
uteis = 22 * 10
print("teste ligado sempre:  %d h" % horas_mes)
print("só em horário útil:   %d h, economia de %.0f%%" % (uteis, 100 * (1 - uteis / horas_mes)))
```

## Alguém precisa olhar

**FinOps** é a prática de juntar quem gasta, quem paga e quem desenvolve. Três hábitos resolvem a maior parte:

- **Etiquetas** em cada recurso: de qual projeto, de qual equipe.
- **Alerta de orçamento** em 50%, 80% e 100%. Crie no **primeiro dia**, antes da primeira máquina.
- **Custo por unidade:** quanto sai cada inscrição? Se o total subiu porque dobraram os inscritos, ótimo. Se subiu com o mesmo público, há desperdício.

```completar texto Complete as recomendações
Dados que saem da nuvem para a internet são cobrados como {{saída|saida|egress}}.
Máquina barata que pode ser interrompida: {{spot}}.
Para saber de quem é cada gasto, use {{etiquetas|tags|etiqueta}}.
Antes da primeira máquina, crie um {{alerta|alarme}} de orçamento.
```

## Para o estudante

Use a camada gratuita com o alerta ligado, prefira serviços que **param** no limite em vez de cobrar, e apague tudo no fim do exercício. A infraestrutura como código ajuda até aqui: um comando destrói o que você criou.

?? A conta de um site dobrou de um mês para o outro. Os acessos subiram 5%. Por onde começar?
== Pela **divisão por serviço e por etiqueta**, comparando os dois meses. Um item costuma explicar quase tudo.
== Suspeitos comuns: ambiente de teste esquecido, registros guardados sem prazo, imagem enorme na página inicial, robô baixando arquivos.

? Qual gasto costuma surpreender quem serve muitos vídeos e fotos?
+ A saída de dados para a internet
- O número de usuários cadastrados
- A criação de contas de acesso
- O envio de arquivos para a nuvem
= Guardar é barato; entregar milhares de vezes custa. Uma CDN ajuda.
? Para qual tarefa uma máquina spot é adequada?
+ Converter um lote de vídeos que pode recomeçar de onde parou
- Hospedar o banco de dados principal
- Atender os pagamentos
- Guardar a única cópia dos arquivos
= Ela é barata porque pode ser retirada com pouco aviso.
? Qual medida mostra se o aumento da conta é saudável?
+ O custo por usuário ou por pedido
- O número de máquinas
- O valor total em reais
- A quantidade de serviços usados no mês
= Se o público cresceu e o custo unitário caiu, gastar mais é bom sinal.

# Projeto: subir um sistema para mil alunos
Hora de juntar tudo. O pedido: "a universidade quer um sistema de inscrição em oficinas. São 300 vagas, abertas segunda às 8h, e mil alunos vão entrar no mesmo minuto."

## Primeiro, os números

Sem conta, qualquer desenho parece bom.

```python rodar
alunos = 1000
chegam_no_primeiro_minuto = 0.8
pedidos_por_aluno = 12        # página, lista, detalhes, inscrição
por_segundo = alunos * chegam_no_primeiro_minuto * pedidos_por_aluno / 60
print("pico médio: %.0f pedidos por segundo" % por_segundo)
print("com folga de 3 vezes: %.0f" % (por_segundo * 3))
capacidade = 120              # medida com um teste de carga, por cópia
copias = -(-por_segundo * 3 // capacidade)
print("cópias necessárias: %d" % copias)
```

Menos de quinhentos por segundo, já com folga, é bem menos assustador que "mil alunos ao mesmo tempo". E o número de capacidade veio de **teste de carga**, não de palpite.

## O desenho

```passos Construindo a arquitetura, uma necessidade por vez
[ servidor com tudo dentro ]
> Funciona na sala. Cai às 8h01, e leva o banco junto.
---
[ CDN ] -> [ servidor ] -> [ banco gerenciado ]
> A parte estática (página, imagens) sai da CDN. Dois terços dos pedidos nem chegam ao servidor.
---
[ CDN ] -> [ balanceador ] -> [ 4 cópias, em 2 zonas ] -> [ banco com réplica ]
> Sem ponto único de falha.
---
[ ... ] -> [ fila ] -> [ função que manda o e-mail ]
> O e-mail de confirmação não segura a inscrição. Se o serviço de e-mail cair, a fila espera.
```

## O ponto delicado: a última vaga

Dois alunos clicam no mesmo instante, e resta uma vaga. Se o programa **lê** quantas há e depois **grava**, os dois passam. Quem resolve é o banco, em uma única operação:

```sql rodar
CREATE TABLE oficina (id INTEGER PRIMARY KEY, nome TEXT, vagas INTEGER CHECK (vagas >= 0));
INSERT INTO oficina VALUES (1, 'Robótica', 1);
-- cada inscrição desconta só se ainda houver vaga
UPDATE oficina SET vagas = vagas - 1 WHERE id = 1 AND vagas > 0;
SELECT 'primeiro' AS aluno, changes() AS conseguiu;
UPDATE oficina SET vagas = vagas - 1 WHERE id = 1 AND vagas > 0;
SELECT 'segundo' AS aluno, changes() AS conseguiu;
SELECT nome, vagas FROM oficina;
```

Nenhuma quantidade de servidores substitui essa linha.

```ordenar texto O roteiro da véspera
Rodar o teste de carga com o dobro do esperado
Corrigir o gargalo que apareceu e testar de novo
Restaurar uma cópia do banco em outro lugar, para ver se funciona
Subir o número mínimo de cópias uma hora antes
Congelar publicações até o fim das inscrições
Acompanhar erros e latência das 8h às 8h30
Voltar ao tamanho normal e escrever o que aprendemos
```

A quarta linha é importante: a escala automática leva alguns minutos para reagir. Pico com **hora marcada** se prepara antes.

## O que entregar

Um bom projeto de disciplina, ou de portfólio, tem:

- um **desenho** da arquitetura com o porquê de cada peça;
- o repositório com Dockerfile, esteira e infraestrutura em arquivos;
- o resultado do teste de carga, com gráfico;
- a **estimativa de custo** por mês;
- o que você faria diferente com dez vezes mais gente.

## Revisão relâmpago

Antes de fechar, confira se você ligaria cada situação à ideia certa sem olhar a matéria. É mais ou menos assim que uma entrevista de emprego funciona: contam um problema e esperam que você diga o nome da saída e o preço dela.

```ligar Cada situação pede uma ideia desta matéria
O site só enche na semana de matrícula = elasticidade
O prédio pode ficar sem luz = cópias em duas zonas
Um script pode apagar a tabela errada = cópia de segurança testada
O servidor invadido não pode apagar o resto = privilégio mínimo
A versão nova pode ter defeito = publicação canário
Ninguém lembra como montou o ambiente = infraestrutura como código
```

?? Um colega propõe dez microsserviços e Kubernetes para esse sistema, "porque é assim que as grandes fazem". Qual é a sua resposta?
== As grandes têm centenas de pessoas e problemas que este sistema não tem. Aqui, um serviço em quatro cópias atende com folga.
== A melhor arquitetura é a mais simples que cumpre os números. Dá para dividir depois, se um dia for preciso.

? As vagas abrem às 8h em ponto. Por que não confiar só na escala automática?
+ Ela leva minutos para reagir, e o pico é instantâneo
- Ela só funciona de madrugada
- Ela apaga o banco de dados
- Ela não existe na nuvem pública
= Com hora marcada, sobe-se a capacidade antes.
? Como garantir que a última vaga não seja vendida duas vezes?
+ Com uma atualização que só desconta se ainda houver vaga
- Com mais cópias do servidor
- Lendo o número de vagas duas vezes no navegador
- Pondo a página em uma CDN
= Ler e gravar em passos separados deixa uma brecha entre eles.
? Por que mandar o e-mail de confirmação por uma fila?
+ Para a inscrição não depender do serviço de e-mail
- Para o e-mail chegar antes da inscrição
- Porque a fila é obrigatória por lei
- Para gastar mais processador
= Se o e-mail cair, as mensagens esperam, e as inscrições continuam.
