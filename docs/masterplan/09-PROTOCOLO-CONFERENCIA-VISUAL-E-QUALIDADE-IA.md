# 09 — Protocolo de Conferência Visual e Qualidade para IAs (Visual QA Harness)

Build passar não prova que a interface é boa, que uma peça não está flutuando, que um fio não atravessa uma placa ou que a física funciona em movimento contínuo. Este capítulo estabelece o **protocolo objetivo e reproduzível** para que agentes de IA (e revisores humanos) verifiquem **visual, geometrica, física e mecanicamente** o **Lab LACOR Modder3D** com rigor máximo.

---

## 1. Pirâmide de Verificação em 6 Camadas

```mermaid
flowchart TB
    L6["Camada 6: Seguranca, DLP, Licencas e SBOM\n(check-licenses, check-dlp, npm audit, sandbox escape)"]
    L5["Camada 5: Auditoria Visual Perceptual + Video\n(Playwright 6 angulos + Scorecard 100 pts + MP4)"]
    L4["Camada 4: Invariantes Fisicos e Telemetria\n(Massa, CoM, Torque, TWR, Energia, PID, Fratura)"]
    L3["Camada 3: Golden Projects Ponta a Ponta\n(Eletronica -> CAD -> Montagem -> Arena)"]
    L2["Camada 2: Integracao WASM e Zero-Leak\n(avr8js, manifold-3d 50x, Rapier3D, GLB anchors)"]
    L1["Camada 1: Unitarios de Nucleo\n(Union-Find, ERC, Math, Schemas Zod, Compilador)"]

    L1 --> L2 --> L3 --> L4 --> L5 --> L6
```

**Regra de evidência distinta:** nunca misture evidências — `build` verde não comprova `runtime`; `unit test` não comprova `render WebGL`; uma foto estática não comprova `movimento contínuo`; logs de áudio não comprovam `audibilidade`.

---

## 2. Contrato de Hooks de Inspeção Determinística (`__LACOR_*_DEBUG__`)

Para que scripts Playwright capturem estados exatos sem depender de *timers* frágeis ou cliques aleatórios em coordenadas de tela, cada estúdio expõe uma interface de diagnóstico *somente em desenvolvimento/teste*:

| Estúdio | Hook Global | Operações Determinísticas Obrigatórias |
| --- | --- | --- |
| **Eletrônica** | `window.__LACOR_DEBUG__` | `loadPreset`, `setViewMode('2d'\|'3d')`, `setTheme2d`, `setCamera(pos, target)`, `startSim`, `getErcAlerts`, `getPerfStats` |
| **CAD 3D** | `window.__LACOR_CAD_DEBUG__` | `loadPreset`, `setCadMode`, `setSliceEnabled`, `setSyncWorkbench`, `setWorkbenchPartPose`, `setParam`, `setCameraPreset`, `getState` |
| **Montagem 3D** | `window.__LACOR_ASSEMBLY_DEBUG__` | `selectPreset`, `setSpinPreview`, `setOverlay`, `setCamera(pos, target)`, `getAnalysis` |
| **Arena 3D** | `window.__LACOR_ARENA_DEBUG__` | `setScenario`, `loadCompiledAssembly`, `setConfig`, `stepFrames(n)`, `setCameraMode`, `fireBall`, `getTelemetry`, `getPerfStats` |

*(No build final de produção `import.meta.env.PROD`, os hooks de debug são mantidos enxutos ou desativados via feature flag de QA para não expor estado interno desnecessário.)*

---

## 3. As 6 Classes Obrigatórias de Captura Visual (Playwright)

Toda entrega que altere renderização 3D, layout, componentes ou física **deve** capturar e inspecionar visualmente (via leitura direta da imagem, nunca apenas "arquivo gerado") as classes pertinentes:

| # | Classe de Captura | Enquadramento / Resolução | O Que a IA Deve Procurar Ativamente |
| :---: | --- | --- | --- |
| **1** | **3/4 Isométrica Geral** | `1440×900` (e `1280×720` em mudanças de UI) | Proporções reais, sombras de contato, hierarquia de cores, área útil do canvas `>= 82%`, zero sobreposição de HUD |
| **2** | **Ortográfica Top-Down (2D)** | Vista travada `90°` (`dark` e `light`) | Clareza de trilhas/protoboard, contraste dos fios, badges legíveis, polaridade `+`/`-`, zero rótulo cortado |
| **3** | **Macro Close-Up de Conexão / Junta** | Distância curta sobre pinos, Dupont, eixo de motor ou suporte em L | **Zero peça flutuando**, pino entrando no furo correto, eixo centralizado no hub da hélice, fios saindo verticalmente sem atravessar PCB |
| **4** | **Corte / Vista Explodida / DFM** | `splitByPlane` ativo ou overlay DFM | Paredes fechadas (*watertight*), espessura real coerente, overhangs vermelhos apenas nas faces `> 45°` |
| **5** | **Inspeção de Gabarito & CoM** | Wireframe oficial visível cobrindo toda a peça | Toda a caixa do gabarito enquadrada sem corte, esfera CoM + prumo dentro da base de apoio |
| **6** | **Sequência Multi-Frame / Vídeo MP4** | `>= 3` frames em tempos `t0, t1, t2` ou `.mp4` `1280×720 @ 30fps` | Comprova movimento contínuo real (rodas girando, LED piscando, servo varrendo, robô seguindo linha, drone estabilizando, colisão empurrando caixa) |

---

## 4. Scorecard Objetivo de Qualidade Visual (100 Pontos)

Uma entrega visual **só é aprovada** com pontuação **`>= 85/100`** e **zero violação nos 10 Gates Bloqueantes**:

| Critério | Peso | Como Medir Objetivamente |
| --- | :---: | --- |
| 1. **Apoio Físico e Alinhamento Geométrico** (zero peça flutuando ou *clipping* indevido) | **20** | Inspeção Macro Close-Up + `collisions === 0` em presets oficiais |
| 2. **Legibilidade de UI, Tipografia e Zero Sobreposição de HUD** | **15** | Conferência em `1440×900` e `1280×720`; nenhum texto `< 11px` ou truncado sobre outro controle |
| 3. **Disciplina do Design System (Regra 90/8/2)** | **15** | Neutros dominam, 1 única cor primária, semânticas apenas em alertas reais |
| 4. **Realismo de Materiais PBR e Iluminação de Estúdio** | **15** | Separação de silhueta (*rim light*), brilho metálico vs. fosco coerente, sombras suaves no chão |
| 5. **Fidelidade de Fiação, Pinos e Serigrafia** | **10** | Cores distintas, curvas suaves sem atravessar sólidos, serigrafia nítida em close-up |
| 6. **Precisão de Física / Telemetria / Gabarito** | **10** | Valores visuais no painel batem com o cálculo analítico e com o estado da cena |
| 7. **Orçamento de Performance e Memória** | **10** | `renderer.info` dentro do budget (`<= 65k tris`, `<= 96 MB` VRAM, `<= 150 draw calls`) |
| 8. **Limpeza de Console e Runtime** | **5** | **`0` `console.error`**, **`0` `pageerror`**, **`0` WebGL warnings graves** |

### 10 Gates Bloqueantes Automáticos (Qualquer Falha = Reprovação Imediata)

1. `consoleErrors.length > 0` ou `pageErrors.length > 0`
2. Qualquer peça flutuando no ar (ex.: sensor fora do deck sem suporte) em close-up
3. Qualquer eixo de motor/roda desalinhado do hub da hélice/pneu
4. Qualquer texto de HUD sobrepondo botões ou bordas da janela em `1440×900` ou `1280×720`
5. Qualquer `NaN` / `Infinity` em telemetria, massa, CoM ou posição
6. Qualquer `collisions.length > 0` em preset oficial de montagem
7. Qualquer falha nos testes de `zero-leak` WASM (50 rebuilds) ou `renderer.info.memory`
8. Qualquer asset `.glb` excedendo `15.000 tris` ou com âncora `pin_*` desviada `> 0,15 mm`
9. Qualquer violação de `npm run check:licenses` ou `npm run check:dlp`
10. Qualquer falha na CI do GitHub Actions na branch `main`

---

## 5. Checklist Anti-"UI Genérica de IA"

Antes de aprovar qualquer tela nova ou refatorada, a IA deve responder honestamente **NÃO** a todas as perguntas abaixo (se qualquer resposta for **SIM**, refatorar antes de encerrar):

- [ ] Há mais de uma cor forte competindo por atenção em botões que não são alerta de erro/aprovação?
- [ ] Existem três ou mais níveis de borda aninhada (*card dentro de card dentro de seção*)?
- [ ] O título do topo exibe nome de biblioteca ou texto promocional desnecessário em vez do nome do projeto e ação principal?
- [ ] Algum valor numérico (massa, corrente, posição) "treme" de largura ao atualizar em tempo real por falta de `tabular-nums`?
- [ ] Algum componente 3D parece apenas um cubo liso colorido sem chanfro, terminal ou textura de material?
- [ ] O canvas 3D ficou menor que `65%` da largura da tela por excesso de barra lateral fixa?
- [ ] Um usuário iniciante abriria essa tela sem entender onde clicar primeiro?

---

## 6. Validação Automática de Assets `.glb` (`scripts/validate-assets.mjs` — Onda 5)

Todo novo arquivo `.glb` adicionado ao catálogo será verificado automaticamente no CI antes do merge:

1. **Formato e tamanho:** glTF 2.0 binário válido, `<= 260 KB` (placas) / `<= 90 KB` (sensores) / `<= 25 KB` (passivos).
2. **Orçamento geométrico:** contagem de triângulos dentro dos limites da tabela do Capítulo 02.
3. **Orientação canônica:** `minY` próximo de `0,0 mm ± 0,2 mm` e dimensões batendo com `manifest.physical.dimensionsMm` (`± 1,0 mm`).
4. **Integridade de âncoras:** cada `pin.id` declarado no manifesto JSON existe como nó `pin_<id>` no `.glb` com erro posicional `<= 0,15 mm`.
5. **Provenance:** presença obrigatória de entrada correspondente no `assets/PROVENANCE.json` informando origem, autor e licença.

---

## 7. Disciplina de Segurança e Evidência nas Auditorias de IA

1. **Vetores de Escape de Sandbox (Executados no CI):** suíte de testes tentando acessar `window`, `document`, `fetch`, `WebSocket`, `globalThis.process`, `eval`, `Function`, `constructor.constructor` e loops infinitos (`while(true)`) no Code-CAD e no sandbox UGC.
2. **Segurança Docker `arduino-cli`:** testes de integração tentando `#include "/etc/passwd"`, `#include "../secret.h"`, exfiltração de rede e alocação excessiva de RAM — todos devem falhar de forma contida.
3. **Regra das Duas Tentativas:** se o mesmo teste ou erro visual falhar **duas vezes consecutivas**, a IA deve **parar de repetir comandos equivalentes**, investigar a causa raiz real nos logs/geometria/estado e corrigir estruturalmente.
4. **Relatório Honesto:** todo resumo final cita o comando executado, exit code, métricas medidas, links para as capturas inspecionadas e **limitações conhecidas restantes** — jamais afirmação genérica de "100% perfeito".
