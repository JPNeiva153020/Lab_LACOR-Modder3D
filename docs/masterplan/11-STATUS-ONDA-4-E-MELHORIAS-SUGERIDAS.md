# 11 — Status das Ondas 4 e 5 e Melhorias Sugeridas

**Atualizado em:** 25/12/2026 · Ondas 4 e 5A a 5E já estão na `main`; a 5F (sinais, regulamento, EV3 e SPIKE, visão) está na branch `feat/onda-5f-grafico-e-regulamento`

## 1. Status da Onda 4

| Item planejado | Estado | Observação |
| --- | :---: | --- |
| `zod` 4 e `vitest` 5 | Feito | `npm audit` passou de 4 alertas para 0 |
| `.lacorproj.json` v2 e migração v1 → v2 | Feito | Um arquivo guarda Eletrônica, CAD, Montagem e Arena |
| IndexedDB com vários projetos | Feito | Abrir, renomear, duplicar, excluir, importar e exportar |
| Miniatura dos projetos | Feito | 3D, também no catálogo, nos modelos e nas missões (`apps/web/src/scene/thumbnails.ts`) |
| Tokens 90/8/2, Inter e JetBrains Mono, TopBar 44 px | Feito | Tokens em `apps/web/src/styles/index.css` |
| Home com projetos e modelos, Ctrl+K | Feito | 8 modelos e 5 missões |
| Peças com cantos arredondados, luz de estúdio e rodas detalhadas | Feito | Mesma luz e mesmos construtores nos quatro estúdios (`apps/web/src/scene`) |
| Missões guiadas corrigidas pelo ERC | Feito | `apps/web/src/project/missions.ts`; a correção olha o circuito, não um gabarito |
| Peça nova nasce em espaço livre | Feito | `apps/web/src/store/freeSpot.ts` |
| Enquadrar mostra todas as peças | Feito | Calculado pelas medidas reais, em 3D e 2D |
| Pacote separado `@lacor/ui` | Falta | Só compensa quando existir um segundo app |
| Tema claro | Falta | |
| Painéis retráteis com `[Tab]` | Parcial | Há botões na Eletrônica. `Tab` conflita com a navegação por teclado; escolher outra tecla |
| Desfazer/refazer com 100 níveis | Feito | Eletrônica, CAD e Montagem. Texto do firmware usa o histórico do próprio editor |
| Clique direto 3D no CAD e na Montagem, ViewCube, reordenar árvore CSG | Feito | Onda 5E |
| Scorecard visual `>= 85/100` | Não medido | Conferência manual em 1440×900 e 1280×720, sem nota formal |

### Limites conhecidos

- O STL importado vai dentro do JSON, então o teto de importação é 64 MB, e não os 10 MB do capítulo 01.
- Chassi do CAD e montagem enviados à Arena não são restaurados ao reabrir; é preciso enviá-los de novo.
- Os projetos ficam só no navegador. Limpar os dados do site apaga tudo; exportar é a cópia de segurança até a Onda 6.

## 2. O que entrou na Onda 5

| Item | Observação |
| --- | --- |
| O código do aluno dirige o robô | Sensores de linha, ponte H e motores seguem os fios da bancada. A Arena lista o que falta ligar |
| Compilador Arduino | Variáveis, vetores, funções, laços, PWM e servo, com erro em português e número da linha |
| Missão que termina na pista | Começa com um código que só anda reto e pede uma volta em menos de 8 s |
| Blocos de sensor de linha e rodas | Os blocos agora ficam salvos no projeto e não apagam o C++ escrito à mão |
| Código CAD isolado | Sem rede, sem banco de dados e sem compilar texto. Ver `SECURITY.md` |
| Funciona sem internet | Abre e simula sem rede depois da primeira visita; pode ser instalado como aplicativo |

### 5C — para quem estuda e para quem compete

| Item | Quem usa | Observação |
| --- | --- | --- |
| Exemplos da internet compilam | Estudo | `float`, `long`, `unsigned`, `millis()`, `micros()`, `map()`, `switch`, `do…while`, `static`, `random()` e `pulseIn()`. As contas de `float` e de 32 bits são comparadas bit a bit com o padrão nos testes |
| HC-SR04 de verdade | Estudo | O código manda o pulso em TRIG e mede o ECHO, como na placa real. Sem fio ou sem alimentação não há leitura |
| Desenhar a pista | Competição | Arrastar pontos, cantos vivos, falhas na linha, ponto de largada. A pista vira um texto curto para mandar à equipe |
| Pista de 90° com falhas | Competição | Treino no estilo da OBR. Não é a pista oficial |
| Volta só vale completa | Competição | Cortar caminho ou andar na contramão não conta |
| Lista e gráfico de voltas | Os dois | Última volta contra a melhor, no mesmo ponto da pista; até 50 voltas |
| Telemetria em CSV | Os dois | Abre direto no Excel em português |
| Mini-sumô pelo código do aluno | Competição | O robô acha a caixa pelo ultrassom, empurra e recua na borda branca. Sem lastro ele patina, como na vida real |

### Limites conhecidos da 5C

- O compilador ainda não aceita `String`, `char`, `struct`, operadores de bits, recursão e `Serial.print(x, HEX)`. A mensagem de erro diz isso; para esses casos, compile na IDE do Arduino e importe o `.hex`.
- A pista desenhada precisa ser fechada.

### 5D — código real e pista de resgate

| Item | Quem usa | Observação |
| --- | --- | --- |
| Blocos geram Arduino de verdade | Estudo | O bloco do HC-SR04 usa `pulseIn` nos pinos TRIG e ECHO ligados na bancada. `readDistanceCm()` só continua aceito em projetos antigos |
| Passo a passo | Estudo | Executa uma linha por vez, ou devagar, com a linha destacada e o valor das variáveis |
| Cruzamento, falha e obstáculo | Competição | No editor e em uma pista pronta. No cruzamento, a contagem segue o trecho em que o robô vinha |
| Ultrassom na pista | Competição | Mede a caixa à frente do robô, dentro do cone do sensor |
| Modelo "Resgate estilo OBR" | Os dois | Circuito, pista e código que passa pelas falhas e contorna a caixa |
| Ruído dos sensores | Competição | Luz do ambiente, diferença entre sensores e ecos perdidos. Os testes cobrem até 25% no resgate |

### Limites conhecidos da 5D

- É treino no estilo da OBR, não a pista oficial. Faltam a marca verde, que pede um sensor de cor no catálogo, e a rampa no meio da pista.
- O desvio do obstáculo usa tempos fixos, ajustados para o robô do modelo. Se houver outra linha perto da caixa, o robô pode pegar a errada.
- O passo a passo vale para código escrito aqui. Um `.hex` importado não traz as linhas nem os nomes das variáveis.

### 5E, primeira parte — editar com o mouse e comparar versões

| Item | Quem usa | Observação |
| --- | --- | --- |
| Clicar na forma ou na peça | Os dois | O motor CAD informa de qual forma veio cada face, então o clique também acerta furos e cópias |
| Mover, girar e esticar por alças | Os dois | Atalhos G, R e S, com a medida na tela. Esticar vale só no CAD; peças eletrônicas têm tamanho real |
| Duplicar, apagar e reordenar | Os dois | Ctrl+D, Delete e setas na árvore, com desfazer |
| Cubo de visão | Os dois | Mostra o lado atual e leva a câmera para a face clicada |
| Voltas salvas no projeto | Competição | Até 100 voltas e 20 versões do código. As melhores nunca saem da lista |
| Resultado por versão do código | Competição | Melhor tempo e média por pista, e botão para voltar a uma versão. O código atual é guardado antes da troca |
| Bibliotecas atualizadas | — | three 0.188, Rapier 0.21, lucide 1.94 e TypeScript 7.1 |

### Limites conhecidos da 5E

- As versões comparam só o código. Mudar motor, bateria ou ruído também muda o tempo, e isso ainda não fica anotado na volta.
- O CSV completo vale para as voltas feitas com a página aberta; o projeto guarda um resumo de cada volta.
- Uma peça por vez: ainda não há seleção múltipla nem alinhamento.

### 5E, segunda parte — resgate com cor, sumô de verdade e peças da equipe

| Item | Quem usa | Observação |
| --- | --- | --- |
| Marca verde e rampa na pista | Competição | Entram na pista pronta "Marca verde e rampa" e no desenho de pistas |
| Sensor de cor TCS3200 | Os dois | O código lê o pulso de cada cor com `pulseIn`, como na peça real. Há um exemplo de leitura e um de resgate |
| Modelo "Resgate com marca verde e rampa" | Os dois | Robô montado, ligado e programado: vira na marca verde e sobe a rampa |
| Sumô contra outro robô | Competição | Dois adversários, três largadas, resultado da rodada e placar |
| Cadastro de peças por formulário | Os dois | Nome, tamanho, peso, tensão e pinos. A peça entra na bancada, no CAD, na montagem e no peso do robô |
| Conferência de tensão | Os dois | O ERC acusa peça cadastrada ligada em tensão fora da faixa |
| Armário da equipe | Os dois | Quantidade de cada peça e aviso do que falta para montar o projeto |
| Lista de peças em arquivo | Os dois | Exportar e importar. As peças usadas também viajam dentro do projeto |

### Limites conhecidos da segunda parte da 5E

- O simulador não imita o funcionamento das peças cadastradas: o código não recebe leituras delas.
- A lista e o armário ficam em cada navegador. Para dividir com outra pessoa, exporte e importe o arquivo; ao importar, as quantidades do arquivo substituem as locais.
- Duas marcas verdes no mesmo cruzamento (meia-volta, na OBR) ainda não têm exemplo pronto.
- O sumô não tem tempo limite nem empate: a rodada só acaba quando um robô sai do dojô.
- O piloto automático segue a linha, mas não lê a marca verde; quem decide a curva é o código do aluno.

### 5F — sinais, regulamento, EV3 e SPIKE, visão computacional

| Item | Quem usa | Observação |
| --- | --- | --- |
| Gráfico da Serial e osciloscópio | Os dois | Na bancada e na Arena, com frequência, tempo em alto e pausa |
| Relatório para a inspeção | Competição | Medidas, peso, colisões e erros elétricos contra os limites da prova. Imprime ou salva em PDF |
| Selecionar várias peças, alinhar e distribuir | Os dois | Shift+clique, na Montagem e no CAD |
| Missão "Do desenho à pista" | Estudo | Base no CAD, peças na Montagem e volta na Arena com o próprio robô |
| Aba EV3 e SPIKE | Os dois | Portas, motores e sensores de cada hub, nas mesmas pistas da Arena |
| Peças do EV3 e do SPIKE em tamanho real | Os dois | Hubs, motores, sensores, rodas e cabos redesenhados a partir de fotos, com as medidas dos catálogos |
| Montagem ajustável | Os dois | Rodas, motor médio ou grande, distância entre rodas, posição e altura dos sensores de cor. O programa acompanha |
| Peso, medidas e centro de massa | Competição | Somados peça por peça e usados na física. Dá para escrever o peso medido na balança |
| Motor do braço | Os dois | Terceiro motor, em Python (`run_until_stalled`, `stalled`) e em blocos |
| Programar em blocos ou Python | Os dois | Comandos da biblioteca Pybricks. Os blocos geram o Python, que pode ser lido e baixado em `.py` |
| Rodar uma linha por vez | Estudo | Marca a linha, mostra as variáveis e para o robô entre uma linha e outra |
| Visão computacional | Os dois | Câmera simulada: foto, limiar, linha encontrada e manchas de cor, com ajuste de altura, inclinação e abertura |
| Três missões de EV3 e SPIKE e um ensaio da prova | Os dois | Movimentos, seguidor de linha, câmera, e três voltas seguidas na pista de resgate |
| Abas Treino e Eventos LACOR | Os dois | A tela inicial separa aulas de preparo para prova |

### Segurança da 5F

- O Python do aluno roda em um interpretador próprio. Ele não usa `eval`, não enxerga a página, a rede nem os arquivos, e tem limite de tamanho, de profundidade, de listas e de tempo por quadro. Um laço infinito não trava a tela.
- O que é digitado nos blocos vira texto entre aspas ou nome de variável, nunca outro comando.
- Um projeto recebido de outra pessoa é conferido ao abrir: portas, câmera e pista fora do esperado são recusadas ou corrigidas, e nenhum programa começa sozinho.
- Se uma tela falhar, aparece um aviso com botão de recarregar em vez de uma página vazia.

### Limites conhecidos da 5F

- O Python cobre o que se usa em aula de robótica (funções, listas, dicionários, laços), sem classes, `try` nem bibliotecas externas.
- A montagem do EV3 e do SPIKE tem ajustes, mas não é livre: não dá para colocar uma viga ou um sensor em qualquer lugar.
- O braço se move e percebe quando encosta, mas ainda não pega nem empurra objetos, e o peso dele não muda o equilíbrio ao descer.
- São estimados: o peso de vigas, pinos, eixos e cabos, o do braço e o da câmera, as correntes dos motores do EV3, a melhor altura do sensor de cor do EV3 e a perda de luz fora da altura certa. Vale pesar o robô pronto e escrever o valor no painel.
- O catálogo dá 180 g para o bloco EV3 sem dizer se inclui bateria. A bateria foi somada à parte, então o peso do EV3 pode estar até 131 g acima do real.
- `lacor.vision` só existe no simulador: o SPIKE e o EV3 não têm câmera de fábrica. Na vida real, a mesma lógica precisa de uma câmera externa.
- Cores, motores e atrito são aproximações. Os valores de ganho e velocidade precisam de ajuste no robô real.
- LEGO, SPIKE e MINDSTORMS são marcas do Grupo LEGO, que não patrocina nem apoia o projeto. Vale revisar o uso dos nomes antes de vender.
- As abas Treino e Eventos LACOR organizam o conteúdo no navegador de cada pessoa. Acesso separado por instituição, turma ou evento precisa de contas e servidor.

### De onde vêm as medidas do EV3 e do SPIKE

As fotos serviram só de referência: os modelos 3D são próprios e não levam logotipo.

| Peça | Medidas (mm) | Peso (g) | Motor |
| --- | --- | --- | --- |
| Hub SPIKE, sem bateria | 56 × 32 × 88 | 63 | |
| Bateria do SPIKE | 54 × 21,5 × 74 | 86,7 | |
| Motor médio SPIKE | 37 × 24 × 79 | 49,5 | 185 rpm, 18 N·cm |
| Motor grande SPIKE | 36 × 40 × 73 | 71 | 175 rpm, 25 N·cm |
| Cor, distância e força SPIKE | 24 × 24 × 35, 55 × 24 × 33, 25 × 24 × 45 | 12,9, 34,4 e 18,8 | |
| Rodas SPIKE | 56 × 14 e 88 × 14 | 14,3 e 27,2 | |
| Bloco EV3 | 72 × 51 × 111 | 180 | |
| Bateria do EV3 | 69 × 29 × 89 | 131,3 | |
| Motor médio EV3 | 72 × 31,5 × 24 | 38,3 | 250 rpm, 12 N·cm |
| Motor grande EV3 | 40 × 59 × 111 | 80,7 | 170 rpm, 42 N·cm |
| Cor, ultrassom, toque e giroscópio EV3 | 24 × 31 × 40, 58 × 32 × 48, 24 × 31 × 44, 24 × 31 × 40 | 13,7, 24, 14,9 e 12,6 | |
| Rodas EV3 | 43,2 × 22, 56 × 28 e 68,8 × 36 | 17,5, 23 e 39 | |

Fontes: fichas técnicas do SPIKE Prime (education.lego.com, Technical Specifications), catálogo BrickLink (peças 54696c01, 54675c01, 67704c01, 37308c01, 37316c01, 37312c01, 39367pb01, 49295pb01, 95646c01, 95656, 95658, 99455, 95650, 95652, 95648, 99380, 41897, 56908, 92911 e 99948) e, para os motores do EV3, um livro da Packt sobre o kit.

## 3. O que falta para ser um bom sistema

Ordenado pelo que mais muda o uso em cada grupo.

### Para quem estuda

| Sugestão | Por quê | Onda |
| --- | --- | :---: |
| `String`, `char`, operadores de bits e `HEX` | Completa os exemplos de display e comunicação | 5G |
| Garra que pega objetos e montagem livre no EV3 e no SPIKE | Provas de resgate pedem pegar e soltar objetos | 5G |
| Turmas, entrega de atividade e correção pelo professor | Depende de contas | 6 |

### Para quem compete

| Sugestão | Por quê | Onda |
| --- | --- | :---: |
| Usar a câmera também no robô com Arduino | Hoje a visão computacional só existe na aba EV3 e SPIKE | 5G |
| Equipe no mesmo projeto e ranking | Depende de contas | 6 |

### Para os dois

| Sugestão | Por quê | Onda |
| --- | --- | :---: |
| Cadastrar as peças do armário da LACOR | O formulário está pronto; falta a lista da liga | 5G |
| Link de visualização somente leitura | Professor e equipe abrem sem conta; também divulga o produto | 6 |
| Cobrar por nuvem, turmas e colaboração, não por peça básica | Os selos Free/Pro hoje não bloqueiam nada, e bloquear peça afasta o aluno | 6–7 |

## 4. Ordem recomendada

1. **6:** contas, nuvem, turmas e equipes. É o que falta para separar de verdade LACOR, instituições e eventos.
2. **5G:** garra que pega objetos e montagem livre no EV3 e no SPIKE, câmera no robô com Arduino, `String` e operadores de bits.

## 5. Decisões que dependem da LACOR

- `docs/publication/LACOR_AUTHORIZATION_CHECKLIST.md` está em 0 de 6 e diz que não pode haver publicação antes disso, mas o repositório está público. Recomenda-se torná-lo privado até resolver.
- Titularidade do código e uso da marca precisam estar por escrito antes de vender assinatura.
