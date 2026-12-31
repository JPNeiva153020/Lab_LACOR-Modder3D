# 11 — Status das Ondas 4 e 5 e Melhorias Sugeridas

**Atualizado em:** 25/12/2026 · Ondas 4, 5, 6A e 6B já estão na `main`; a 6C (responsável, instituições, lixeira, duelo e tutorial) está na branch `feat/onda-6c-responsaveis-instituicoes`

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
| Tema claro | Feito | Onda 5G, com cor de destaque |
| Painéis retráteis com `[Tab]` | Parcial | Há botões na Eletrônica. `Tab` conflita com a navegação por teclado; escolher outra tecla |
| Desfazer/refazer com 100 níveis | Feito | Eletrônica, CAD e Montagem. Texto do firmware usa o histórico do próprio editor |
| Clique direto 3D no CAD e na Montagem, ViewCube, reordenar árvore CSG | Feito | Onda 5E |
| Scorecard visual `>= 85/100` | Não medido | Conferência manual em 1440×900 e 1280×720, sem nota formal |

### Limites conhecidos

- O STL importado vai dentro do JSON, então o teto de importação é 64 MB, e não os 10 MB do capítulo 01.
- Chassi do CAD e montagem enviados à Arena não são restaurados ao reabrir; é preciso enviá-los de novo.
- Sem conta, os projetos ficam só no navegador. Limpar os dados do site apaga tudo; exportar é a cópia de segurança. A conta da Onda 6A resolve isso.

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
- O peso é a soma das peças que o modelo usa. Reforços a mais não entram: vale pesar o robô pronto e escrever o valor no painel.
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

### 5G — Sala de Resgate, assistente de IA, cores e peças novas

| Item | Quem usa | Observação |
| --- | --- | --- |
| Garra que pega e solta | Os dois | Motor próprio, dedos paralelos de 86 mm e braço. A vítima é segurada, erguida e solta na física |
| Sala de Resgate | Competição | Pista com entrada, saída, triângulos e três vítimas, nas medidas do manual da OBR 2026. Conta entregas e mostra o multiplicador |
| Sortear vítimas | Competição | Muda as posições a cada rodada, para o programa não decorar o lugar |
| Câmera acha vítimas | Os dois | `camera.ball()` em Python e blocos, com posição, tamanho e se é viva ou morta |
| Assistente de IA | Os dois | Claude, ChatGPT ou Gemini leem a aba aberta, orientam e sugerem programa, código, montagem ou circuito. Só muda o projeto quando a pessoa escolhe usar, e dá para desfazer |
| Aparência | Os dois | Tema claro, escuro ou do computador, cinco cores de destaque, lado e largura do editor |
| Cores do robô | Os dois | Estrutura, detalhes e rodas, em cores do catálogo. Vão no arquivo do projeto |
| Quatro peças de bancada | Estudo | Luz KY-018, presença HC-SR501, obstáculo FC-51 e joystick KY-023, com controles no simulador |
| Peso viga por viga | Competição | Vigas, pinos, eixos e cabos pesam o que diz o catálogo. A tela avisa quando o robô pode tombar |

### Segurança da 5G

- A chave de IA fica só na memória da página. Não vai para o disco, para o projeto, para o endereço nem para mensagens de erro, e some ao fechar.
- A página só pode falar com `api.anthropic.com`, `api.openai.com` e `generativelanguage.googleapis.com`. Qualquer outro endereço é bloqueado pelo navegador.
- "O que é enviado" mostra o texto exato antes do envio. O nome do projeto não vai. Os nomes dados às peças no CAD e na montagem vão.
- A resposta da IA é tratada como texto de um estranho: não vira página, link nem imagem. Programa, código e circuito só ganham botão depois de passar no compilador e nas mesmas regras de quem monta à mão.
- A IA não tem comando nenhum sobre o projeto. Ordens escondidas em um projeto recebido podem, no máximo, piorar o conselho.

### Limites conhecidos da 5G

- Assinaturas do Claude, do ChatGPT e do Gemini não podem ser ligadas a outros sites. O uso direto pede chave de API, cobrada à parte. Sem chave, há o modo copiar e colar.
- A resposta com chave válida foi testada com respostas simuladas; no serviço real só foi conferida a recusa de chaves falsas.
- O Claude Opus 5.6, modelo inicial do Claude, exige que a conta guarde os dados por 30 dias. Se ele recusar um pedido por engano, a própria API tenta em outro modelo.
- Chave no navegador serve para uso individual. Para turmas, a chamada precisa passar por um servidor com limite por aluno (onda 6).
- O programa pronto de resgate entrega as três vítimas no lugar certo em 46 de 60 sorteios. Melhorar isso é o desafio da missão.
- A garra fechada atravessa uma vítima que não esteja entre os dedos, e os triângulos não têm a borda física.
- O robô desequilibrado gera aviso, mas não tomba na simulação.
- `camera.ball()` imita um detector treinado. Na câmera real é preciso treinar ou ajustar um.
- Continuam estimados: engrenagens da garra (12 g), peso do HC-SR501, correntes dos motores do EV3, perda de luz fora da altura ideal e a curva do sensor de luz.
- O sensor infravermelho do EV3 e a matriz de luz do SPIKE ficaram de fora por falta de medida e peso confiáveis.

Fontes: manual da OBR 2026 (sala, vítimas e multiplicadores), catálogo BrickLink (vigas, pinos, eixos e cabos), fichas do HC-SR501, do KY-018 e do KY-023 (joy-it) e medidas do FC-51 publicadas por quem testou o módulo.

### 5H — Montagem livre, câmera no Arduino e linguagem mais completa

| Item | Quem usa | Observação |
| --- | --- | --- |
| Montagem livre no EV3 e no SPIKE | Os dois | Vigas, eixo, placa, contrapeso e esfera em qualquer lugar; hub, sensores e esfera de trás saem do lugar. Arrasta na tela ou digita a medida, com passo de 8, 4 ou 1 mm, giro, cor, cópia, desfazer e refazer |
| A montagem muda o robô de verdade | Competição | Peso, centro de massa, tamanho e batida contam cada peça. O sensor de cor lê onde foi parar, e uma peça na frente do sensor de distância é medida por ele |
| Avisos de montagem | Estudo | Peça dentro de outra, solta, no chão, tapando o sensor ou robô que tomba. Avisa, mas não impede |
| Câmera no robô com Arduino | Os dois | Módulo com processador próprio que manda pela Serial `L-12 A5 G999 V999`: desvio da linha, ângulo, distância da falha e do verde. A Arena mostra a foto e o limiar |
| Modelo "Seguidor com câmera" | Competição | Circuito, programa e pista prontos |
| Mandar texto ao Arduino | Estudo | Campo no monitor serial, para programas com `Serial.read()` |
| `String`, `char`, bits e bases | Estudo | `& \| ^ ~ << >>`, `HEX`, `BIN`, `bitRead`, `strcmp`, `Serial.readStringUntil` e parecidos |

### Limites conhecidos da 5H

- Na montagem livre, a conferência usa a caixa em volta de cada peça. Ela não confere se os furos batem nem se os pinos aguentam.
- Motores, rodas, braço e garra continuam ajustados por medida. O sensor de distância e o de toque só andam para a frente e para cima, porque a simulação os lê no centro do robô.
- Uma peça solta não pega nem empurra a vítima com a própria forma: a física usa a caixa do robô inteiro.
- O peso da placa de 5 × 11 (8 g) é estimado. O contrapeso de 50 g é uma peça genérica, não do catálogo.
- Textos do Arduino vão até 63 letras, em memória fixa; o que passar é cortado. Não há `struct`, classes próprias, `sprintf` nem `replace`.
- A câmera só enxerga na pista de seguir linha da Arena. Na bancada, imite-a mandando texto pelo monitor serial.
- No Arduino Uno real, solte o fio do pino D0 para gravar o programa. O módulo de câmera precisa ser programado para mandar as mesmas mensagens.

### 6A — Contas por convite e projetos na nuvem

A hospedagem planejada mudou de servidor próprio (capítulos 03 e 04) para Supabase em São Paulo com o site na Cloudflare. O passo a passo está em `docs/nuvem/CONFIGURAR-SUPABASE.md`.

| Item | Onde |
| --- | --- |
| Entrada por código no e-mail, sem senha, só para convidados | `supabase/migrations`, `apps/web/src/cloud` |
| Projetos sincronizados, com trabalho sem internet e cópia quando mudam em dois aparelhos | `apps/web/src/cloud/syncEngine.ts` |
| Baixar os dados e apagar a conta | `apps/web/src/components/AccountDialog.tsx` |
| Nuvem de ensaio neste computador, com a migração de verdade | `npm run dev:nuvem` |

Regra da sincronização: nada do que a pessoa fez some sem ela pedir. Se um projeto muda nos dois lados, o deste aparelho vira uma cópia. Sem `VITE_CLOUD_URL` no build, nada de conta aparece e o sistema funciona como antes.

### Limites conhecidos da 6A

- Ainda não foi testada em um projeto Supabase de verdade: os testes usam a mesma migração em um Postgres embutido e o cliente oficial.
- A idade é declarada pela pessoa. Quem tem até 16 anos usa sem conta até existir o vínculo com o responsável (6C).
- O texto do que a conta guarda precisa de revisão jurídica antes de abrir para o público.
- Em computador dividido, quem não clicar em Sair deixa os projetos guardados no navegador. Eles somem da tela, mas não estão criptografados.
- Não há histórico de versões nem lixeira: excluir um projeto da conta é definitivo.
- Cada conta guarda até 200 projetos, 5 MB por projeto e 50 MB no total.

### 6B — Turmas, atividades, equipes e link só para ver

| Item | Quem usa | Observação |
| --- | --- | --- |
| Turmas com código | Estudo | Só convite de professor cria turma. O professor troca o código, tira alunos e exclui a turma |
| Atividade com prazo e projeto de partida | Estudo | Cada aluno começa com a própria cópia |
| Entrega e correção | Estudo | O professor abre a entrega, comenta e devolve ou aprova. A entrega é uma foto do projeto naquele momento; aprovada, não muda mais |
| Equipe no mesmo projeto | Competição | Até 10 colegas entram por código. Mudanças em abas diferentes se juntam sozinhas |
| Link só para ver | Os dois | Abre sem conta. Dá para simular e guardar uma cópia |

Regra da junção: cada parte do projeto (circuito, CAD, montagem, pista, EV3/SPIKE e dados gerais) é comparada com a última versão em comum. Se só um lado mudou a parte, ela entra. Se os dois mudaram a mesma, quem gravou depois fica com uma cópia.

### Limites conhecidos da 6B

- Como a 6A, ainda não foi testada em um projeto Supabase de verdade.
- A equipe não edita ao vivo: a novidade chega em até 15 segundos, e não aparece quem está com o projeto aberto.
- Durante uma simulação ou com a Arena aberta, a mudança do colega espera.
- Duas pessoas na mesma aba ao mesmo tempo geram uma cópia, que precisa ser unida à mão.
- Tirar alguém da equipe ou desligar o link não apaga cópias que a pessoa já guardou.
- Quem passa o projeto do outro como seu não é detectado: o professor vê nome e data da entrega, não a autoria.
- No celular, a tela de turmas funciona; os estúdios de edição continuam feitos para tela de computador.
- Limites: 30 turmas por professor, 100 alunos por turma, 60 atividades por turma, 50 MB de entregas por aluno e 50 MB de projetos de partida por professor.

### 6C — Responsável, instituições, lixeira, duelo e tutorial

| Item | Quem usa | Observação |
| --- | --- | --- |
| Conta de menor de 17 anos | Estudo | A instituição informa o e-mail do responsável. A conta só funciona depois que ele entra e autoriza; ele pode pausar, baixar os dados ou apagar |
| Instituições | Estudo | Quem cuida dela inclui pessoas colando uma lista de e-mails, tira quem saiu e passa turmas de um professor para outro |
| Lixeira e versões anteriores | Os dois | 30 dias na lixeira; até 20 versões por projeto. Abrir uma versão não mexe no projeto atual |
| Duelo de sumô entre duas pessoas | Competição | Por código de sala, com conta, ou no mesmo computador, sem conta. Melhor de três rodadas de 20 segundos |
| Tutorial | Os dois | 15 passos que mostram onde fica cada coisa. Dá para pular e rever; nada é salvo |
| Aviso de direitos e cabeçalhos de segurança | Todos | O build marca cada arquivo e gera `_headers` para a hospedagem |

Como o duelo funciona: cada navegador roda a mesma luta, com a mesma largada sorteada, a partir do programa já compilado dos dois robôs. O ponto só vale se os dois computadores chegarem ao mesmo resultado. O código e o circuito não são enviados.

O teste `tests/todos-os-modelos.test.ts` abre, salva e reabre todos os modelos, compila todos os programas prontos, gera todas as peças de CAD e coloca cada item do catálogo na bancada.

### Limites conhecidos da 6C

- Ainda não foi testada em um projeto Supabase de verdade. Sala, regras de acesso e telas foram testadas na nuvem de ensaio.
- O sistema não manda e-mail: a instituição avisa alunos e responsáveis que já podem entrar.
- O sistema não comprova que o e-mail do responsável é mesmo do responsável. Quem confere é a instituição.
- O texto de privacidade ainda precisa de revisão jurídica, principalmente a parte de menores.
- No duelo, os dois robôs têm o mesmo corpo. Mudam o programa, a ligação, o motor, a bateria e o peso.
- Um competidor com conhecimento técnico consegue extrair do navegador o programa compilado do adversário. Para prova oficial, a luta precisa rodar no servidor.
- Em computador lento, a luta passa devagar, mas o resultado é o mesmo.

## 3. O que falta para ser um bom sistema

Ordenado pelo que mais muda o uso em cada grupo.

### Para quem estuda

| Sugestão | Por quê | Onda |
| --- | --- | :---: |
| IA para a turma com limite por aluno | Hoje cada pessoa precisa da própria chave | 6D |

### Para quem compete

| Sugestão | Por quê | Onda |
| --- | --- | :---: |
| Ranking entre equipes | Contas, equipes e duelo já existem; falta definir as regras com a LACOR | 7 |

### Para os dois

| Sugestão | Por quê | Onda |
| --- | --- | :---: |
| Cadastrar as peças do armário da LACOR | O formulário está pronto; falta a lista da liga | Quando a lista chegar |
| Cobrar por nuvem, turmas e colaboração, não por peça básica | Os selos Free/Pro hoje não bloqueiam nada, e bloquear peça afasta o aluno | 6–7 |

## 4. Ordem recomendada

1. **Hospedagem de teste:** criar o Supabase e a Cloudflare e seguir a conferência de `docs/nuvem/CONFIGURAR-SUPABASE.md`. Nada da 6A à 6C deve ser aberto ao público antes disso.
2. **6D:** IA com limite por aluno e Passe LACOR.
3. **Peças do armário da LACOR:** cadastrar assim que a liga mandar a lista.

## 5. Decisões que dependem da LACOR

- `docs/publication/LACOR_AUTHORIZATION_CHECKLIST.md` está em 0 de 6 e diz que não pode haver publicação antes disso, mas o repositório está público. Recomenda-se torná-lo privado até resolver.
- Titularidade do código e uso da marca precisam estar por escrito antes de vender assinatura.

## Caixa de peças da montagem livre

A separação por kit (SPIKE, EV3, compra à parte) veio dos cartazes oficiais de peças da LEGO Education, lidos em 31/12/2026:

- [SPIKE Prime 45678 e expansão 45680](https://assets.education.lego.com/v3/assets/blt293eea581807678a/blt28cad37f1f002fd3/5f8801b982eaa522ca601c89/le_spike_prime_element_overview.pdf)
- [EV3 Education 45544](https://assets.education.lego.com/v3/assets/blt293eea581807678a/blt2245ffdcf12b6bf6/5f880486f4c5ce0e93db15c7/36x24in_poster_03_core_set.pdf)

As medidas saem do módulo de 8 mm. Peso sem ficha nem catálogo leva `estimated: true` e aparece com ≈ na tela.
