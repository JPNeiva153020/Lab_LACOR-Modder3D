# 08 — Requisitos Funcionais (`RF`) e Não Funcionais (`RNF`)

Este capítulo consolida o catálogo verificável de **65 Requisitos Funcionais (`RF-001` a `RF-065`)** e **36 Requisitos Não Funcionais (`RNF-001` a `RNF-036`)**, com prioridade **MoSCoW** (`M` = Must, `S` = Should, `C` = Could), release alvo e método objetivo de verificação.

---

## 1. Requisitos Funcionais (`RF-001` a `RF-065`)

### 1.1 Plataforma, Design System, Projetos e Persistência

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-001` | Alternar entre os 4 estúdios (`Eletrônica`, `CAD 3D`, `Montagem 3D`, `Arena 3D`) preservando estado em memória sem perda | M | `v0.1` | Playwright E2E |
| `RF-002` | Salvar, abrir, duplicar e exportar projeto completo em arquivo único `.lacorproj.json` v2 | M | `Beta` | Vitest + E2E |
| `RF-003` | Migrar automaticamente projetos `v1.0` e `.assembly.json` para `v2.0` sem perda de dados | M | `Beta` | Golden Test |
| `RF-004` | Oferecer pilha unificada de **Undo/Redo** (`Ctrl+Z` / `Ctrl+Y`, 100 níveis) em Eletrônica, CAD e Montagem | M | `Beta` | Unit + E2E |
| `RF-005` | Disponibilizar **Hub de Projetos (`Home`)** com busca, tags, miniaturas e templates oficiais por modalidade | M | `V1.0` | Playwright |
| `RF-006` | Disponibilizar **Command Palette (`Ctrl+K`)** e atalhos de teclado configuráveis | S | `V1.0` | Playwright |
| `RF-007` | Suportar temas **Escuro Industrial** e **Claro Laboratório** mantendo contraste WCAG AA | S | `V1.0` | Audit a11y |
| `RF-008` | Permitir recolher e redimensionar painéis laterais persistindo preferências do usuário | M | `V1.0` | Playwright |
| `RF-009` | Disponibilizar ViewCube / botões rápidos de vista (`Frontal`, `Topo`, `Direita`, `Iso`, `Ajustar [F]`) | M | `V1.0` | Playwright |
| `RF-010` | Versionar projetos em nuvem com histórico de snapshots e restauração segura | S | `V1.0` | API + E2E |

### 1.2 Bancada Eletrônica Dual & Motor ERC

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-011` | Alternar instantaneamente entre vista `2D Ortográfica` (escura/clara) e `3D Perspectiva` sobre as mesmas coordenadas em mm | M | `v0.1` | Playwright |
| `RF-012` | Suportar protoboards `170`, `400` e `830` pontos com destaque $O(1)$ de coluna/trilho e *net* completa | M | `V1.0` | Unit + E2E |
| `RF-013` | Acoplar eletricamente componentes inseridos diretamente sobre os furos da protoboard | M | `v0.1` | Golden Test |
| `RF-014` | Editar fios interativamente em 2D/3D com *waypoints*, cores, snap e pré-aviso ERC pré-clique | M | `v0.1` | Playwright |
| `RF-015` | Executar **ERC v2** (22 regras elétricas, térmicas, lógica, I²C, UART e comprimento de chicote) | M | `V1.0` | Unit Suite |
| `RF-016` | Exportar **Checklist Pré-Energização** em Markdown/PDF baseado nos alertas ERC ativos | M | `v0.1` | Unit + E2E |
| `RF-017` | Exibir tooltips didáticos concisos ao passar o mouse em pinos e componentes (sem poluir o viewport) | M | `v0.1` | Playwright |
| `RF-018` | Buscar e filtrar catálogo por nome, categoria, tensão, protocolo e tag de modalidade | M | `v0.1` | E2E |
| `RF-019` | Suportar **Multi-MCU** com código e serial monitor independentes por controlador na mesma bancada | M | `v0.1` | Unit + E2E |
| `RF-020` | Fornecer **Multímetro Virtual** (tensão, resistência, continuidade, corrente) e **Osciloscópio** via `ngspice-wasm` | S | `V2.0` | Unit + E2E |

### 1.3 Firmware, Blocos e Hardware Real

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-021` | Executar `.hex` AVR real a 16 MHz no navegador via `avr8js` (GPIO, PWM, ADC, USART0, Timer1, I²C, SPI) | M | `v0.1` | Integration |
| `RF-022` | Importar arquivo `.hex` externo compilado fora da plataforma | M | `v0.1` | Unit |
| `RF-023` | Compilar sketches Arduino C++ completos com whitelist de bibliotecas em container Docker isolado `arduino-cli` | M | `V1.0` | API + SecTest |
| `RF-024` | Destacar erros de compilação (linha/coluna exatas) diretamente no editor CodeMirror 6 | M | `V1.0` | E2E |
| `RF-025` | Editar lógica em **Blockly** com geração em tempo real de código C++ compilável | M | `V1.0` | Unit + E2E |
| `RF-026` | Gravar firmware compilado diretamente em placas físicas Arduino/ESP32 via **Web Serial API** | S | `V1.0` | Teste HW |
| `RF-027` | Emular **ESP32 / Heltec V3** via `QEMU Espressif` isolado (incluindo OLED e pacote LoRa virtual) | S | `V1.5` | Integration |
| `RF-028` | Executar scripts **MicroPython WASM** no navegador com REPL interativo | C | `V2.0` | Integration |

### 1.4 Estúdio CAD 3D Dual, Fabricação e Realismo `.glb`

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-029` | Modelar sólidos *watertight* via CSG visual (caixa, cilindro, esfera, rampa, *roundedBox*, *hull*, sketch 2D) | M | `v0.1` | Unit WASM |
| `RF-030` | Suportar operações booleanas (`add`, `subtract`, `intersect`), espelhamento, padrões linear/circular e corte por plano (`splitByPlane`) | M | `v0.1` | Unit WASM |
| `RF-031` | Oferecer modo **Code-CAD (JS/TS)** em sandbox isolado com sliders automáticos `param()` e conversão `Visual → Código` | M | `v0.1` | SecTest + Unit |
| `RF-032` | Calcular volume, área superficial, massa por casca + infill, tempo/custo estimado e **Centro de Massa 3D** | M | `v0.1` | Unit Math |
| `RF-033` | Analisar **DFM** para impressão 3D (overhangs `> 45°` destacados em 3D) | M | `v0.1` | Playwright |
| `RF-034` | Importar `.STL` binário/ASCII e exportar `.STL` *watertight* | M | `v0.1` | Unit |
| `RF-035` | Exportar corte a laser **`.DXF` e `.SVG`** com compensação de *kerf* e *nesting* automático em chapas | M | `v0.1` | Unit |
| `RF-036` | Exportar **BOM consolidada** unindo peça CAD + lista de materiais eletrônicos | M | `v0.1` | Unit |
| `RF-037` | Renderizar componentes com pipeline **`.glb` PBR** (LOD0/LOD1) mantendo âncoras validadas contra manifesto | M | `V1.0` | `validate-assets` |
| `RF-038` | Permitir **seleção direta por clique 3D**, reordenação *drag-and-drop* na árvore e **Trena 3D (`M`)** | M | `V1.0` | Playwright |

### 1.5 ECAD ↔ MCAD e Montagem 3D

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-039` | Importar a Bancada Eletrônica no CAD 3D e Montagem 3D com **`Pinos/Fios travados`** | M | `v0.1` | Playwright |
| `RF-040` | Reposicionar e rotacionar livremente peças da bancada em 3D via gizmo (`G`/`R`) ou inputs **sem alterar *netlist*** | M | `v0.1` | Playwright |
| `RF-041` | Renderizar chicotes curvos contínuos e alertar comprimento mínimo de jumper (`ERC_HARNESS_TOO_SHORT`) | M | `V1.0` | Unit + E2E |
| `RF-042` | Acoplar peças com juntas (`fixed`, `revolute_motor`, `revolute_servo`, `prismatic`, `thruster_prop`) e limites angulares | M | `V1.0` | Unit + E2E |
| `RF-043` | Verificar **Gabaritos Oficiais** (Mini-Sumô, Seguidor Pro, OBR, Drone 250 mm, Fairy/Antweight) | M | `V1.0` | Unit |
| `RF-044` | Detectar **colisões estáticas** entre peças não acopladas e calcular **CoM composto + TWR/balanço CW-CCW** | M | `v0.1` | Unit |
| `RF-045` | Gerar vista explodida animada e exportar `.assembly.json` | S | `V1.0` | E2E |

### 1.6 Física Multi-Modalidade & Liberdade Criativa (UGC)

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-046` | Compilar qualquer Montagem 3D para `Rapier3D` em 1 clique com massa, CoM e colisores compostos | M | `V1.0` | Unit + E2E |
| `RF-047` | Simular **Seguidor de Linha** e **OBR Resgate** (IR óptico com altura/luz/ruído, curvas 90°, *gaps*, marcadores verdes, vítimas) | M | `V1.0` | Physics Test |
| `RF-048` | Simular **Mini-Sumô/Sumô** (tração, rampa/transferência de peso, *voltage sag* LiPo, oponente programável) | M | `V1.0` | Physics Test |
| `RF-049` | Simular **MNR / IoT** (câmera fria programável, nós `Heltec` + `SHT31` + `GPS`, telemetria LoRa virtual) | M | `V1.0` | Integration |
| `RF-050` | Simular **Arena FTC Modular** (Mecanum holonômico, elementos dinâmicos, lançador, placar) | M | `v0.1` | Physics Test |
| `RF-051` | Simular **Braços Robóticos 2–6 DOF** (FK/IK interativo, torque real de servo, garra com atrito e envelope 3D) | M | `V1.0` | Physics Test |
| `RF-052` | Simular **Mini-Drones 6-DOF** (empuxo $k_T\omega^2$, torque reativo, efeito solo, vento, PID de atitude) | M | `V1.5` | Physics Test |
| `RF-053` | Simular **Combate Leve `150 g` / `454 g`** (energia rotacional, *spin-up*, impacto e fratura por material) | M | `V1.5` | Physics Test |
| `RF-054` | Fornecer **Editor de Componentes Customizados (`Component Forge`)** (`.glb`, pinos, furos, behavior sandbox) | M | `V1.0` | SecTest + E2E |
| `RF-055` | Fornecer **Editor de Arenas e Pistas (`Arena Studio Builder`)** (Bézier, obstáculos, gatilhos, `.lacorarena.json`) | M | `V1.0` | Unit + E2E |
| `RF-056` | Gravar replay curto (`20 Hz`) e exportar telemetria completa em **CSV** | S | `V1.0` | Unit + E2E |

### 1.7 Contas, Convites LACOR, Licenças, Assinaturas e Admin

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-057` | Permitir cadastro/login com e-mail pessoal, verificação de e-mail e recuperação de senha segura | M | `V1.0` | API + E2E |
| `RF-058` | Exigir **2FA TOTP** obrigatório para contas com papel `admin` | M | `V1.0` | API Test |
| `RF-059` | Permitir ao Admin emitir, exportar e revogar **Convites Semestrais LACOR** em lote | M | `V1.0` | API + E2E |
| `RF-060` | Limitar o `Passe Semestral LACOR` a **2 sessões simultâneas** com expiração automática semestral | M | `V1.0` | API Test |
| `RF-061` | Aplicar matriz de **entitlements** exclusivamente no servidor (`free`, `lacor_member`, `pro`, `school`, `admin`) | M | `V1.0` | SecTest |
| `RF-062` | Integrar `BillingAdapter` agnóstico com webhooks idempotentes e *grace period* não destrutivo | M | `V1.0` | Contract Test |
| `RF-063` | Manter **Grupo E** (OLED, LEDs, Buzzer, Passivos) 100% liberado no plano `free` | M | `V1.0` | API Test |
| `RF-064` | Permitir exportação completa dos dados do usuário (`.zip`) e exclusão de conta conforme LGPD | M | `V1.0` | API + E2E |
| `RF-065` | Registrar **Audit Log** imutável de ações administrativas, convites e eventos de segurança | M | `V1.0` | API Test |

---

## 2. Requisitos Não Funcionais (`RNF-001` a `RNF-036`)

### 2.1 Desempenho e Hardware Modesto

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-001` | Frame rate em cena típica (15 peças + chassi) em notebook `8 GB RAM` / GPU integrada | **`>= 45 FPS`** (`60 FPS` em GPU dedicada) |
| `RNF-002` | Consumo de GPU com viewport ocioso (render *on-demand*) | **`0%` após ~4 frames** sem interação ou animação |
| `RNF-003` | Tempo de carregamento inicial da SPA (bundle base + cache Edge) | **`<= 2,5 s`** (LCP em banda larga / 4G bom) |
| `RNF-004` | Avaliação CSG `manifold-3d` de peça típica (`<= 30` features) em Web Worker | **`<= 250 ms` p95** (zero freeze na UI) |
| `RNF-005` | Consumo total de RAM da aba em projeto médio | **`<= 450 MB`** (teto absoluto `<= 800 MB`) |
| `RNF-006` | Passo da física `Rapier3D` em Worker | **`120 Hz` fixo** (terrestre/braço), **`240 Hz`** (drone/combate) |

### 2.2 Segurança e Isolamento

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-007` | Isolamento de `arduino-cli` em container efêmero | `non-root`, `--network=none`, `--read-only`, `256 MB RAM`, `0.5 CPU`, `15 s` timeout |
| `RNF-008` | Isolamento de scripts Code-CAD e Component Forge (UGC) | Web Worker sem DOM/`fetch`/`localStorage` + AST guard + watchdog `3–5 s` |
| `RNF-009` | Criptografia de senhas e tokens em repouso | `Argon2id` (senhas), `SHA-256 + pepper` (convites/refresh), TLS 1.3 em trânsito |
| `RNF-010` | Prevenção IDOR e XSS | `100%` das rotas filtradas por `owner_id`, `CSP` estrito, zero `dangerouslySetInnerHTML` |
| `RNF-011` | Segredos e DLP no repositório/CI | `0` segredos, `0` chaves privadas e `0` source maps `.map` em produção |
| `RNF-012` | Gestão de vulnerabilidades | Zero `Critical`/`High` abertos em dependências **runtime** antes de release V1.0 |

### 2.3 Confiabilidade, Memória e Tolerância Numérica

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-013` | Zero vazamento WASM (`manifold-3d` / `Rapier3D`) | Estabilidade após `>= 50` reconstruções consecutivas em teste automatizado |
| `RNF-014` | Zero vazamento WebGL (`geometries`/`textures`) | Descarte completo verificado via `renderer.info.memory` ao trocar abas |
| `RNF-015` | Tolerância de cálculo de massa no CAD | Erro **`<= ±1%`** em relação à fórmula analítica $m = \rho \cdot V_{\text{ef}}$ |
| `RNF-016` | Tolerância de alinhamento de âncora `.glb` | Desvio **`<= 0,15 mm`** entre nó `pin_*` da malha e manifesto JSON |
| `RNF-017` | Recuperação contra falha do backend / perda de rede | Trabalho local preservado em `IndexedDB` + exportação offline sempre disponível |
| `RNF-018` | Backup e restauração de banco em nuvem | Backup diário criptografado (`RPO <= 24 h`, `RTO <= 2 h`), teste mensal de restore |

### 2.4 Usabilidade, Acessibilidade e Compatibilidade

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-019` | Navegadores suportados | Chrome, Edge e Firefox (2 últimas versões estáveis; Web Serial em Chrome/Edge) |
| `RNF-020` | Resoluções mínimas sem sobreposição de HUD | **`1280×720`** (notebooks de escola) e **`1440×900`** (padrão QA) |
| `RNF-021` | Contraste e acessibilidade básica | `WCAG 2.1 AA` (`>= 4.5:1` em texto UI), navegação por teclado em menus e diálogos |
| `RNF-022` | Piso tipográfico | Nenhum texto interativo abaixo de `12px`; nenhum metadado abaixo de `11px` |
| `RNF-023` | Idioma | Português (Brasil) canônico na V1.0 com estrutura preparada para `i18n` (`en-US` futuro) |
| `RNF-024` | Clareza pedagógica | Todo erro ERC/DFM/Gabarito informa *Causa*, *Risco Físico* e *Como Corrigir* |

### 2.5 Licenciamento, Legal, Escalabilidade e Observabilidade

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-025` | Política de licenças cliente | **Zero** `GPL`/`LGPL`/`AGPL`/`SSPL`/`EUPL` no bundle web (gate CI bloqueante) |
| `RNF-026` | Rastreabilidade SBOM | CycloneDX 1.5 regenerado e validado a cada release |
| `RNF-027` | Privacidade e LGPD | Minimização, exportação `.zip`, exclusão em 30 dias, zero trackers de terceiros |
| `RNF-028` | Propriedade intelectual | Termos revisados por advogado brasileiro (Lei 9.609/1998) e marca LACOR formalizada |
| `RNF-029` | Escala horizontal do compilador | `worker-compile` stateless escalável por adição de réplicas sem downtime da API |
| `RNF-030` | Latência de API REST comum (`GET/PUT` metadados) | **`<= 150 ms` p95** |
| `RNF-031` | Latência de compilação `arduino-cli` em fila normal | **`<= 8 s` mediana / `<= 15 s` timeout máximo** |
| `RNF-032` | Logs e privacidade operacional | JSON estruturado sem senhas, tokens ou código-fonte completo em logs |
| `RNF-033` | Portabilidade Local ↔ Nuvem | Mesmos contratos rodando em SQLite/FS local ou Postgres/R2 via adaptadores |
| `RNF-034` | Cobertura mínima de testes de núcleo | **`>= 80%`** em `circuit-core`, `cad-kernel`, `physics-arena` e `api` auth/entitlements |
| `RNF-035` | Estabilidade de CI | **100% dos PRs** para `main` passam em `licenses`, `dlp`, `test`, `typecheck`, `build` e `validate-assets` |
| `RNF-036` | Rastreabilidade de IA e qualidade | Toda mudança visual exige captura e aprovação no Scorecard do Capítulo 09 |
