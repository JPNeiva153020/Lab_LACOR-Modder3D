# 07 — Histórias de Usuário e Casos de Uso (Liberdade Criativa Completa)

Este capítulo traduz a visão do produto em **6 Personas**, **24 Histórias de Usuário** organizadas em 8 Épicos (todas com critérios de aceite em formato **Gherkin**: *Dado / Quando / Então*) e **10 Casos de Uso ponta a ponta** demonstrando a liberdade total do usuário para criar, testar e fabricar.

---

## 1. Personas do Produto

| Persona | Perfil Técnico | Objetivo Principal na Plataforma |
| --- | --- | --- |
| **P1 — Lucas (Calouro / Ligante LACOR)** | Iniciante em eletrônica e Arduino; notebook modesto (`8 GB RAM`) | Aprender pinos, resistores, polaridade e programação em blocos/C++ sem queimar placas reais |
| **P2 — Marina (Capitã de Competição)** | Intermediário/avançado; foca em Seguidor Pro, OBR e Mini-Sumô | Iterar CAD + massa + CoM + PID + escolha de motor/bateria antes de imprimir e competir |
| **P3 — Rafael (Projetista de Braço / Mecânica)** | Conhece CAD e servos, sofre com furação e posicionamento de fios | Modelar elos paramétricos, posicionar servos livremente em 3D sem quebrar o circuito e validar torque |
| **P4 — Sofia (Criadora Drone / Combate)** | Entusiasta avançada de VANTs e Antweight `454 g` | Calcular TWR, PID de voo 6-DOF, energia cinética de arma e resistência de materiais antes do teste real |
| **P5 — Prof. Carlos / Diretoria LACOR** | Docente / coordenador técnico; gerencia turmas e equipes | Emitir/revogar Passes Semestrais LACOR (e-mail pessoal), padronizar exercícios e acompanhar progresso |
| **P6 — Diego (Maker Externo Criativo)** | Usuário criador fora da liga (`Free` / futuro `Pro`) | Importar suas próprias peças `.glb`, criar arenas customizadas e exportar arquivos de fabricação |

---

## 2. Histórias de Usuário (24 Stories com Critérios Gherkin)

### Épico 1 — Interface Profissional, Projetos e Manipulação Direta (`Eixo A`)

- **US-01 (P1):** Como iniciante, quero abrir um **Hub de Projetos** com templates claros e salvar um único arquivo `.lacorproj.json` v2 contendo Eletrônica, CAD, Montagem e Arena.
  - *Dado* que editei circuito, chassi CAD e montagem 3D, *Quando* salvo e reabro o `.lacorproj.json` v2, *Então* todas as 4 abas restauram estado idêntico sem perda de poses 3D ou código.
- **US-02 (P2):** Como projetista, quero usar **Undo/Redo (`Ctrl+Z`/`Ctrl+Y`)** unificado em Eletrônica, CAD e Montagem (inclusive ao soltar um gizmo 3D).
  - *Dado* que movi uma peça via gizmo em um único arraste, *Quando* pressiono `Ctrl+Z`, *Então* a peça retorna exatamente à pose anterior ao arraste em um único passo.
- **US-03 (P3):** Como usuário de CAD, quero medir distâncias e ângulos diretamente no 3D com a **Trena (`M`)** e selecionar qualquer sólido clicando sobre ele.
  - *Dado* que ativei a Trena e cliquei nos centros de dois furos M3, *Quando* solto o segundo clique, *Então* a UI exibe distância total e `ΔX/ΔY/ΔZ` em mm com precisão `<= 0,1 mm`.

### Épico 2 — Eletrônica Dual, Catálogo e ERC v2 (`Eixo C/D`)

- **US-04 (P1):** Como calouro, quero receber aviso preventivo imediato ao tentar ligar `5V` em pino de `3,3V` ou LED sem resistor, com explicação clara de como corrigir.
  - *Dado* que conecto `Uno:5V` ao `SHT31:SDA` sem *level shifter*, *Quando* o ERC roda, *Então* exibe alerta `CRITICAL` destacando o fio em vermelho e sugere inserir conversor lógico.
- **US-05 (P2):** Como competidora de MNR/IoT, quero escolher qual placa (`Uno` vs `Heltec V3`) recebe cada código e executar ambas simultaneamente.
  - *Dado* que há dois MCUs na bancada, *Quando* atribuo firmwares distintos a cada um e inicio a simulação, *Então* cada controlador mantém seu próprio código e estado de pinos/serial.
- **US-06 (P1):** Como estudante, quero inspecionar tensões e formas de onda usando **Multímetro e Osciloscópio Virtuais** (`ngspice-wasm`).
  - *Dado* que abro o multímetro sobre um divisor de tensão `5V` com dois resistores de `10 kΩ`, *Quando* meço o nó central, *Então* a leitura converge para `2,50 V ± 0,05 V`.

### Épico 3 — Firmware Real e Gravação em Hardware (`Eixo C`)

- **US-07 (P2):** Como competidora, quero compilar código Arduino C++ completo com bibliotecas reais (`Servo.h`, `Wire.h`) via runner isolado `arduino-cli`.
  - *Dado* que escrevi um sketch usando `Servo.h` válido, *Quando* clico em **Compilar Real**, *Então* recebo o `.hex` compilado (ou erro com linha/coluna exata) em `< 15 s` sem bloquear a UI.
- **US-08 (P6):** Como maker, quero gravar o firmware validado direto no meu Arduino/ESP32 físico via **Web Serial USB** sem instalar IDE local.
  - *Dado* que conectei uma placa compatível via USB no Chrome/Edge, *Quando* aprovo a porta serial e clico em **Gravar na Placa**, *Então* o upload inicia e exibe progresso percentual.
- **US-09 (P1):** Como iniciante, quero montar lógica em **Blockly** e ver o código C++ equivalente sendo gerado em tempo real.
  - *Dado* que arrasto um bloco "Se distância < 20 cm", *Quando* inspeciono a aba C++, *Então* o código compilável correspondente aparece sincronizado.

### Épico 4 — CAD 3D Dual e Realismo PBR (`Eixo A/B`)

- **US-10 (P3):** Como projetista, quero modelar peças com **CSG Visual** e alternar para **Code-CAD** com sliders `param()` automáticos.
  - *Dado* que modelei um suporte no modo Visual, *Quando* clico em **Visual → Código**, *Então* recebo código limpo reproduzindo o mesmo volume com tolerância `<= 0,5%`.
- **US-11 (P2):** Como usuária de impressão 3D e laser, quero inspecionar overhangs (`DFM`), exportar **STL watertight** e **DXF/SVG** com compensação de *kerf* e *nesting*.
  - *Dado* que abro o Drone MDF, *Quando* exporto `DXF`, *Então* recebo chapas otimizadas com compensação de feixe aplicada e resumo de aproveitamento.
- **US-12 (P1):** Como aluno em notebook de `8 GB RAM`, quero visualizar placas **`.glb` PBR realistas** mantendo navegação fluida.
  - *Dado* que abri uma cena com 15 componentes `.glb` LOD1, *Quando* orbito a câmera em `1440×900`, *Então* a taxa mantém `>= 45 FPS` e a GPU cai para `0%` após repouso.

### Épico 5 — Ponte ECAD ↔ MCAD e Montagem Mecânica (`Eixo A/D`)

- **US-13 (P3):** Como projetista de braço robótico, quero importar toda a Bancada Eletrônica para o CAD/Montagem e mover/inclinar cada servo livremente em 3D (`G`/`R`) **sem alterar pinos ou fios**.
  - *Dado* que um servo `MG995` está ligado ao pino `D9` na aba Eletrônica, *Quando* o movo para `Y = 95 mm` e `RX = 90°` no CAD, *Então* a *netlist* permanece idêntica e um chicote visual conecta o servo ao controlador.
- **US-14 (P2):** Como competidora, quero verificar em 1 clique se meu robô passa no **Gabarito Oficial** e sem colisões estáticas.
  - *Dado* que meu Mini-Sumô excede `100 mm` de largura por `2 mm`, *Quando* inspeciono o painel de Gabarito, *Então* a caixa fica vermelha indicando violação exata de largura.
- **US-15 (P3):** Como engenheiro de montagem, quero receber alerta se o chicote padrão for curto demais para a posição 3D real da peça.
  - *Dado* que posicionei o sensor a `240 mm` da placa, *Quando* a checagem de chicote executa, *Então* o sistema informa o comprimento mínimo necessário (`>= 240 mm`).

### Épico 6 — Física Multi-Modalidade (`Eixo D`)

- **US-16 (P2):** Como competidora de OBR/Seguidor, quero testar meu robô com ruído de luz ambiente, altura real do sensor e atrito variável do piso.
  - *Dado* que aumento `ambientLightNoisePct` de `0%` para `35%`, *Quando* rodo a pista, *Então* os canais IR exibem flutuação realista e o PID reage de forma mais instável.
- **US-17 (P3):** Como projetista de braço 4-DOF, quero arrastar o alvo IK no 3D e ver se algum servo atinge sobrecarga de torque ao erguer uma peça.
  - *Dado* que coloquei uma carga de `400 g` na ponta de um braço com `SG90`, *Quando* estendo horizontalmente, *Então* a junta acusa sobrecarga de torque e cede fisicamente.
- **US-18 (P4):** Como criadora de drone, quero simular voo 6-DOF alterando ganhos PID, posição da bateria e sentido `CW/CCW` das hélices.
  - *Dado* que inverto uma hélice `CW → CCW` (resultando em `3 CW / 1 CCW`), *Quando* tento decolar, *Então* o drone apresenta torque de guinada desbalanceado visível na física e alerta na calculadora TWR.
- **US-19 (P4):** Como competidora de combate Antweight `454 g`, quero calcular a energia cinética da arma rotativa e testar o impacto em diferentes materiais de chassi.
  - *Dado* que comparo chassi de `PLA` fino vs `UHMW/Alumínio` contra impacto equivalente, *Quando* executo o teste, *Então* o `PLA` atinge maior índice de estresse/fratura estrutural.

### Épico 7 — Liberdade Criativa UGC (`Eixo D`)

- **US-20 (P6):** Como maker, quero criar um **componente customizado** importando um `.glb`, marcando pinos sobre a malha e salvando no meu catálogo privado.
  - *Dado* que enviei um `.glb` válido com `<= 15.000 tris`, *Quando* posiciono 4 pinos e salvo, *Então* a peça aparece imediatamente na minha barra lateral da aba Eletrônica e pode ser fiada.
- **US-21 (P2):** Como capitã, quero desenhar minha própria **pista/arena customizada** com curvas Bézier, rampas, *gaps* e obstáculos, e salvar em `.lacorarena.json`.
  - *Dado* que criei uma pista fechada com 2 *gaps* e 1 rampa de `20°`, *Quando* clico em **Testar Meu Robô Nesta Arena**, *Então* a física `Rapier3D` carrega a nova pista e contabiliza voltas.

### Épico 8 — Contas, Passe LACOR e Assinaturas (`Eixo C`)

- **US-22 (P5):** Como Admin da LACOR, quero emitir um lote de convites semestrais (`2027.1`) para uso com **e-mail pessoal** e revogar um acesso instantaneamente se necessário.
  - *Dado* que revoguei o entitlement de um usuário, *Quando* ele tenta rodar compilação `Pro`, *Então* a API responde `403` mantendo seus projetos anteriores acessíveis em modo leitura.
- **US-23 (P6):** Como usuário externo `Free`, quero ter acesso completo ao **Grupo E** (OLED, LEDs, Buzzer, Passivos) e conseguir exportar meus projetos mesmo sem assinar.
  - *Dado* que minha conta está no plano `Free`, *Quando* monto um circuito com OLED SSD1306 + Uno + LEDs, *Então* todos os recursos do Grupo E funcionam sem paywall.
- **US-24 (P6):** Como assinante que cancelou a assinatura, quero preservar meus projetos intactos em modo somente leitura.
  - *Dado* que meu período pago expirou após o *grace period*, *Quando* faço login, *Então* nenhum projeto foi apagado e posso baixá-lo em `.lacorproj.json`.

---

## 3. Casos de Uso Ponta a Ponta (`UC-01` a `UC-10`)

### `UC-01` — Diagnóstico e Correção de Circuito MNR 2026 (`5V ↔ 3,3V`)
- **Atores:** Lucas (P1). **Pré-condição:** projeto novo com `Arduino Uno R3`, `Heltec V3` e `SHT31`.
- **Fluxo Principal:** (1) Conecta pinos I²C; (2) ERC detecta `ERC_LOGIC_LEVEL_MISMATCH` (`5V` no `SHT31`/`Heltec`); (3) Usuário insere `Level Shifter 4ch` e corrige fiação; (4) ERC fica verde; (5) Compila firmware e valida leitura no OLED/Serial; (6) Exporta Checklist Pré-Energização.
- **Pós-condição:** circuito validado logicamente e salvo no `.lacorproj.json` v2.

### `UC-02` — Braço Robótico 4-DOF com Reposicionamento Livre sem Perder Conexões
- **Atores:** Rafael (P3). **Pré-condição:** Uno R3 + 4 servos MG995 + fonte externa `6V` testados na aba Eletrônica (ERC OK).
- **Fluxo Principal:** (1) Modela base e 3 elos em CAD 3D; (2) Clica em `Mostrar Bancada` (`🔒 Pinos/Fios travados`); (3) Usa gizmo (`G`/`R`) e trena (`M`) para posicionar cada servo nas juntas 3D reais; (4) Envia para `Montagem 3D`, define 4 juntas `revolute_servo` com limites; (5) Checa comprimento de chicotes; (6) Na `Arena 3D`, testa alvo IK erguendo bloco de `150 g` e verifica se algum servo superaquece.
- **Fluxo Alternativo:** se um `SG90` ceder por falta de torque, usuário troca por `MG995` sem refazer os elos.

### `UC-03` — Chassi Paramétrico em Code-CAD + Pacote de Fabricação Laser/FDM
- **Atores:** Marina (P2). **Pré-condição:** chassi em modo Visual ou Code-CAD.
- **Fluxo Principal:** (1) Ajusta parâmetros `largura`, `espessura`, `entreEixos` via sliders `param()`; (2) Verifica DFM (overhangs) e centro de massa; (3) Exporta `STL watertight` (peças impressas) + `DXF` com *kerf* `0,15 mm` e *nesting* (chapas MDF/acrílico) + `BOM` completa.

### `UC-04` — Criação de Componente Customizado (`Component Forge`)
- **Atores:** Diego (P6). **Pré-condição:** arquivo `.glb` local `< 3 MB`.
- **Fluxo Principal:** (1) Abre `Component Forge`; (2) Faz upload do `.glb` (validador confere triângulos/escala/Y-up); (3) Marca pinos e furos M3 clicando na malha; (4) Anexa script de comportamento em sandbox (opcional); (5) Roda teste automatizado do script; (6) Salva no catálogo privado e usa imediatamente na Bancada.

### `UC-05` — Criação e Teste em Arena OBR Customizada
- **Atores:** Marina (P2). **Pré-condição:** robô seguidor compilado na Montagem 3D.
- **Fluxo Principal:** (1) Abre `Arena Studio Builder`; (2) Desenha traçado Bézier com 2 *gaps* e 3 marcadores verdes; (3) Adiciona rampa de `18°` e obstáculo cilíndrico; (4) Configura iluminação `ambientLightNoisePct = 20%`; (5) Salva `.lacorarena.json` e roda simulação registrando tempo e falhas em CSV.

### `UC-06` — Mini-Sumô 500 g em Malha Fechada (Firmware Real → Física)
- **Atores:** Marina (P2). **Pré-condição:** `asm-sumo-500g-v2` validada no gabarito oficial `100×100 mm · 500 g`.
- **Fluxo Principal:** (1) Compila sketch C++ real via `arduino-cli` Docker; (2) Envia montagem para Arena 3D; (3) Firmware lê `HC-SR04` virtual e aciona ponte H; (4) Compara desempenho com caixa de `450 g` vs `900 g` e analisa queda de tensão da LiPo 2S.

### `UC-07` — Mini-Drone Quadricóptero 6-DOF (Decolagem e Sintonia PID)
- **Atores:** Sofia (P4). **Pré-condição:** `asm-drone-mdf-quad` com `2 CW / 2 CCW` e `TWR >= 1,5`.
- **Fluxo Principal:** (1) Confirma balanço de torque na Montagem 3D; (2) Lança simulação 6-DOF; (3) Aplica rajada de vento lateral; (4) Ajusta ganhos `Kp/Ki/Kd` de atitude até estabilizar *hover*; (5) Testa deslocamento proposital da bateria para entender impacto no CoM.

### `UC-08` — Combate Antweight `454 g` (Energia Rotacional e Seleção de Material)
- **Atores:** Sofia (P4). **Pré-condição:** arma spinner modelada no CAD com inércia real $I$.
- **Fluxo Principal:** (1) Verifica peso no gabarito `454 g`; (2) Simula *spin-up* da arma e lê pico de corrente + energia $E_{\text{rot}}$ (J); (3) Dispara colisão controlada contra alvo teste; (4) Compara índice de estresse entre `PLA`, `PETG`, `UHMW` e `Alumínio 6061`.

### `UC-09` — Gestão Semestral de Convites LACOR (Emissão → Resgate → Revogação)
- **Atores:** Prof. Carlos / Admin (P5) e Lucas (P1).
- **Fluxo Principal:** (1) Admin acessa painel protegido por `2FA`; (2) Gera lote de 25 códigos para `2027.1`; (3) Lucas resgata 1 código usando seu **e-mail pessoal**; (4) Sistema ativa entitlement `lacor_member`; (5) Ao fim do semestre (ou revogação), conta reverte para `Free` mantendo projetos intactos.

### `UC-10` — Migração Segura Local → Nuvem (Continuidade de Laboratório)
- **Atores:** Equipe LACOR (P1/P5).
- **Fluxo Principal:** (1) Aluno trabalha offline no laboratório usando `.lacorproj.json` v2 local; (2) Ao conectar à nuvem, faz upload do arquivo único; (3) API valida schema Zod v4, armazena binários deduplicados por SHA-256 no R2 e cria versão `v1` sincronizada.
