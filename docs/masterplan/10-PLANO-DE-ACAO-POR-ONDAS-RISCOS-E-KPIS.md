# 10 — Plano de Ação por Ondas (Ondas 4–9), Riscos e KPIs

Este capítulo transforma toda a especificação em um **plano executável, sequenciado por dependências reais**, partindo exatamente da base já entregue (`main` @ `697b885`: Ondas 1, 2 e 3 concluídas) até o Produto Final V2.0.

---

## 1. Visão Geral das Ondas de Execução

| Onda | Versão Alvo | Foco Principal | Duração Estimada *(indicativa)* | Dependência |
| --- | :---: | --- | :---: | --- |
| **Onda 4** | `v0.5` | **Fundação Pro:** Segurança npm (`zod`/`vitest`), `.lacorproj.json` v2, Design System `@lacor/ui`, Undo/Redo global e seleção direta 3D | 3–4 semanas | Base `697b885` |
| **Onda 5** | `v0.7` | **Salto de Realismo 3D:** Pipeline `.glb` PBR, `validate-assets.mjs`, 50+ peças, trena 3D (`M`), chicotes Dupont/JST/XT60 | 4–5 semanas | Onda 4 |
| **Onda 6** | `v0.9` *(Beta)* | **Backend & Compilação Real:** `apps/api` (Fastify + Postgres/SQLite + R2), Auth + 2FA, **Passe Semestral LACOR**, `worker-compile` (`arduino-cli`) | 5–6 semanas | Onda 4 |
| **Onda 7** | **`V1.0` Oficial** | **Produto Completo:** 80+ peças, ERC v2 (22 regras), **Braço Robótico FK/IK**, OBR Resgate, **Component Forge**, **Arena Studio Builder**, `BillingAdapter` | 6–8 semanas | Ondas 5 e 6 |
| **Onda 8** | `V1.5` | **Aéreo, Combate & ESP32:** Drones 6-DOF (PID atitude/vento), Combate `150 g`/`454 g` (energia rotacional/fratura), `worker-qemu` ESP32 | 5–6 semanas | Onda 7 |
| **Onda 9** | `V2.0` | **Escala & Ecossistema:** 150+ peças, `ngspice-wasm` (Multímetro/Osciloscópio), `MicroPython WASM`, Tauri v2 opcional, hooks de Turmas | 6+ semanas | Onda 8 |

---

## 2. Detalhamento Executivo de Cada Onda

### Onda 4 — Fundação Pro & Higiene Técnica (`v0.5`)

- **Bloco 4A — Higiene de Segurança & Arquivo Único:**
  - Upgrade controlado de `zod` (`3.24.2 → 4.x`) e `vitest` (`3.2.7 → 5.x`) zerando os alertas críticos/altos do Dependabot.
  - Implementação do schema unificado **`.lacorproj.json` v2** + `migrateV1ToV2()` + persistência em `IndexedDB` (múltiplos projetos locais, renomear, duplicar, thumbnail).
- **Bloco 4B — Design System `@lacor/ui` (Eixo A):**
  - Tokens neutros (Regra `90/8/2`), fontes auto-hospedadas `Inter` + `JetBrains Mono` (`tabular-nums`), TopBar minimalista `44 px`, painéis retráteis (`[Tab]`), tema claro/escuro e `Command Palette (Ctrl+K)`.
  - **Hub de Projetos (`Home`)** substituindo abertura abrupta em cena carregada.
- **Bloco 4C — Manipulação Direta & Undo/Redo:**
  - Command Stack unificado (`100` níveis) em Eletrônica, CAD e Montagem.
  - Raycasting de clique direto 3D no CAD e na Montagem + ViewCube no canto + reordenação *drag-and-drop* na árvore CSG.
- **Critério de Saída (DoD):** zero vulnerabilidades `High/Critical` em runtime, Scorecard Visual `>= 85/100` em `1440×900` e `1280×720`, CI verde e 100% dos Golden Projects migrando `v1 → v2`.

### Onda 5 — Pipeline `.glb` PBR & Expansão para 50+ Peças (`v0.7`)

- **Entregas:**
  - Pipeline automatizado de conversão/compressão (Meshopt + KTX2/WebP) + script `scripts/validate-assets.mjs` no CI.
  - Primeiros 20 assets `.glb` PBR prioritários (Uno R3, Nano, ESP32 DevKit, Heltec V3, Protoboard, SHT31, HC-SR04, OLED, L298N, TB6612FNG, MG995, SG90, N20, FA-130, TT, LiPo 2S/3S, rodas Slick/Off-Road/Mecanum, hélices).
  - Terminais físicos Dupont / JST-XH / XT60 nas curvas de fios + `ContactShadows` + HDRI calibrado.
  - **Trena / Paquímetro 3D (`M`)** e checagem de comprimento mínimo de chicote (`ERC_HARNESS_TOO_SHORT`).
  - Catálogo ampliado de `21 → 50+` peças com mecânica básica (perfis, espaçadores M3, rolamentos, parafusos).
- **Critério de Saída (DoD):** `<= 65k tris` e `<= 96 MB` VRAM em cena completa; `>= 45 FPS` medidos em notebook modesto; `0` falhas em `validate-assets.mjs`.

### Onda 6 — Backend, Contas, Passe LACOR & Compilação Real (`v0.9` Beta)

- **Entregas:**
  - `apps/api` (Fastify + Drizzle + `StorageAdapter` SQLite/Postgres + `BlobAdapter` FS/R2) com todas as rotas do Capítulo 03.
  - Auth segura (`Argon2id`, cookies `HttpOnly`, rotação de refresh, `2FA TOTP` para Admin, anti-IDOR e `audit_logs`).
  - **Painel Admin do Passe Semestral LACOR:** emissão em lote por e-mail pessoal, resgate único, limite de 2 sessões simultâneas, renovação e revogação instantânea.
  - `apps/worker-compile` + fila BullMQ/Redis subindo containers efêmeros `arduino-cli` (`--network=none`, `--read-only`, `256 MB`, `15 s`).
  - Sincronização nuvem do `.lacorproj.json` v2 + botão **Gravar via Web Serial USB** para Arduino.
- **Critério de Saída (DoD):** suite de segurança anti-IDOR e sandbox escape `arduino-cli` passando; teste real de ponta a ponta compilando sketch com `Servo.h` e `Wire.h` e rodando no `avr8js`.

### Onda 7 — Lançamento **`V1.0` Oficial**

- **Entregas:**
  - Catálogo em **80+ peças** + **ERC v2 completo (22 regras)** + **Blockly → C++** integrado ao compilador real.
  - **Braço Robótico Multi-DOF (FK/IK interativo)** com torque real de servo, garra com atrito e envelope de trabalho 3D.
  - **OBR Resgate** (curvas `90°`, *gaps*, marcadores verdes, obstáculos, vítimas) + **MNR/IoT** (câmera fria + nós virtuais `Heltec` + `SHT31` + `GPS`).
  - **Editor de Componentes Customizados (`Component Forge` v1)** e **Editor de Arenas (`Arena Studio Builder` v1)**.
  - `BillingAdapter` agnóstico com webhooks idempotentes (preços configuráveis posteriormente) + controles LGPD (exportação `.zip` / exclusão).
  - Conclusão da revisão jurídica (Lei 9.609/1998, `LACOR_AUTHORIZATION_CHECKLIST.md`, Termos de Uso e Política de Privacidade).
- **Critério de Saída (DoD):** Beta testado com equipe real da LACOR (mínimo 1 ciclo de treinamento completo); backup/restore testado; Scorecard Visual `>= 90/100`; zero bloqueios jurídicos abertos.

### Onda 8 — Drones 6-DOF, Combate Leve e ESP32 Real (`V1.5`)

- **Entregas:**
  - **Simulador de Mini-Drones 6-DOF:** empuxo quadrático, torque reativo `CW/CCW`, efeito solo, vento, queda LiPo e PID de atitude em cascata.
  - **Arena de Combate Leve (`150 g` / `454 g`):** arena fechada em policarbonato, energia rotacional de armas ($E = \frac{1}{2}I\omega^2$), *spin-up*, impacto e fratura por material.
  - `apps/worker-qemu` com **QEMU Espressif** para emulação real de `ESP32` / `Heltec V3` via WebSocket (inclusive comunicação LoRa virtual).
- **Critério de Saída (DoD):** física estável a `240 Hz` sem `NaN`/explosão de contatos; isolamento de rede validado no runner QEMU.

### Onda 9 — Ecossistema `V2.0`

- **Entregas:**
  - Catálogo expandido para **150+ peças** (sensores avançados, BMS, encoders magnéticos, polias GT2).
  - **`ngspice-wasm` (*lazy load*)** com Multímetro Virtual e Osciloscópio de 2 canais.
  - **`MicroPython WASM`** com REPL integrado.
  - Empacotamento desktop opcional (**Tauri v2**, ~15 MB) para escolas/laboratórios offline.
  - Hooks de **Turmas / Desafios Compartilhados** e **Copiloto IA Socrático** via `AIProxy` seguro no backend (sempre opcional e com chaves no servidor).

---

## 3. Matriz de Riscos e Mitigações

| Risco | Prob. | Impacto | Mitigação Preventiva | Plano de Contingência |
| --- | :---: | :---: | --- | --- |
| **1. Queda de FPS em notebooks modestos com PBR + física** | Alta | Alto | Budgets rígidos de LOD/VRAM, `InstancedMesh`, render *on-demand* e modo *Economia de Bateria/GPU* | Desativação automática de sombras de alta resolução e `transmission` em GPUs lentas |
| **2. Custo de VPS / RAM com muitos compiladores simultâneos** | Média | Alto | `avr8js` no cliente resolve o comum; fila BullMQ com concorrência limitada e containers de `256 MB` com timeout `15 s` | Autoscale vertical planejado ou worker secundário sob demanda |
| **3. Escape de sandbox (`arduino-cli` / Code-CAD / UGC)** | Baixa | Crítico | Docker `non-root` + `--network=none` + `--read-only`; AST guard + Worker sem DOM; testes automáticos de escape no CI | Bloqueio imediato do runner e quarentena do job/script ofensivo |
| **4. Vazamento de memória WASM (`manifold` / `Rapier`)** | Média | Alto | `.delete()` / `.free()` determinístico + teste automatizado de `50` rebuilds no CI | Recriação programada do Web Worker caso heap exceda limite |
| **5. Bloqueio jurídico / marca LACOR antes de monetizar** | Média | Alto | Concluir `LACOR_AUTHORIZATION_CHECKLIST.md` e revisão jurídica brasileira (Lei 9.609/1998) antes de lançar comercialmente | Opção de marca comercial desvinculada da identidade institucional se necessário |
| **6. Perda de confiança na precisão da física/eletrônica** | Média | Alto | Avisos claros de que simulação ≠ certificação física; validação comparada contra bancada real com a equipe da LACOR | Ajuste calibrado de constantes (atrito, $R_{\text{int}}$, torque) com dados reais medidos |
| **7. *Scope creep* travando o lançamento da V1.0** | Alta | Alto | Divisão rígida em ondas (`V1.0` fecha sem esperar `ngspice`/Combate/QEMU que ficam em `V1.5`/`V2.0`) | Priorização MoSCoW estrita (`Must` primeiro, `Should/Could` adiáveis) |

---

## 4. Indicadores de Sucesso (KPIs Técnicos e de Produto)

*(Nenhum KPI envolve preços ou metas financeiras inventadas — foco em qualidade, engenharia e adoção.)*

| Categoria | Indicador (KPI) | Meta V1.0 |
| --- | --- | :---: |
| **Desempenho** | FPS p50 em cena padrão (`8 GB RAM`, GPU integrada) | `>= 45 FPS` |
| **Desempenho** | Tempo de compilação `arduino-cli` (p95) | `<= 12 s` |
| **Qualidade Visual** | Pontuação no Scorecard Visual (Capítulo 09) | `>= 90 / 100` |
| **Confiabilidade** | Taxa de *crash* / `NaN` / vazamento WASM em sessão de 30 min | `0%` |
| **Segurança** | Vulnerabilidades `Critical`/`High` em deps **runtime** | `0` |
| **Segurança** | Violações de licença GPL/LGPL/AGPL no bundle cliente | `0` |
| **Engajamento Didático** | % de alunos da LACOR concluindo circuito + CAD + Arena no 1º treinamento | `>= 80%` |
| **Qualidade de Ensino** | Redução qualitativa de erros de ligação em bancada física (pesquisa pós-aula) | Medida em relatório semestral |

---

## 5. Próxima Ação Recomendada Imediata (`Onda 4A`)

Para começar a executar este Masterplan de forma segura e com alto retorno imediato, o próximo sprint recomendado é a **Onda 4A**:

1. Resolver os **PRs do Dependabot** (`zod` → `4.x` e `vitest` → `5.x`) em branch própria garantindo 100% dos testes e `typecheck` verdes.
2. Criar o contrato unificado **`.lacorproj.json` v2** + `migrateV1ToV2()` + persistência em `IndexedDB` (múltiplos projetos locais).
3. Iniciar a extração do **`@lacor/ui`** (tokens neutros `90/8/2`, fontes `Inter` + `JetBrains Mono`, TopBar minimalista `44 px`) para eliminar de vez a aparência de protótipo logo na primeira tela.
