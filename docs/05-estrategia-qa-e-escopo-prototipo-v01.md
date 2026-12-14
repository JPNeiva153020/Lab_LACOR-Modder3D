# 05 — Estratégia de QA, Retestes Contínuos e Escopo do Protótipo Funcional v0.1

**Última atualização:** 14/12/2026

## 1. Pirâmide de Qualidade, Testes e Retestes (5 Camadas)

Build passar não comprova funcionamento nem fidelidade visual. O projeto adota 5 camadas automatizadas de validação e regressão contínua:

| Camada | Escopo Validado | Ferramenta | Exemplos de Critérios de Aceite |
| --- | --- | --- | --- |
| **1. Unitários de Núcleo** | `Union-Find` de protoboard, regras do **Motor ERC**, cálculo de **volume/infill/massa/CoM**, parser/sandbox Code-CAD. | **Vitest** | `Uno:5V → SHT31:SDA` (com SHT31 em `3,3V`) emite `ERC_LOGIC_LEVEL_MISMATCH`. Cubo PLA `10×10×10 mm` sólido resulta em `1,24 g ± 0,01 g`. |
| **2. Integração de Motores** | `avr8js` headless + periféricos e `manifold-3d` (incluindo teste de **zero vazamento de memória WASM** após 50 reconstruções). | **Vitest (Node/Worker)** | `.hex` real do Blink alterna `PORTB5 (D13)` na cadência esperada; peça fatiada com `splitByPlane` gera STL *watertight* (0 arestas abertas). |
| **3. QA Visual & Interação Real** | Render WebGL, troca `2D ↔ 3D`, conectar fios, sliders do CAD, FPS/RAM e **zero erros de console/WebGL**. | **Playwright** | Captura screenshots automáticos em **2D ortográfico**, **3D isométrico** e **close-up de pinagem**, checando escala, sobreposição e responsividade. |
| **4. Regressão (Golden Projects)** | Suite fixa de circuitos e peças de referência reexecutada a cada nova feature. | **Vitest + Playwright (CI)** | *Blink c/ resistor*, *LED s/ resistor → ERC*, *Uno + SHT31 3,3V → alerta ERC*, *Suporte MG995 fatiado*. Qualquer quebra de comportamento ou massa bloqueia merge. |
| **5. Gate de Segurança & Licenças** | Auditoria **Zero GPL/AGPL** no cliente + testes de escape de sandbox. | **Script CI + `npm audit`** | Falha o build se entrar dependência GPL/AGPL no bundle web ou se script Code-CAD conseguir acessar `fetch`/`window` ou exceder timeout. |

---

## 2. Escopo Aprovado do Protótipo Funcional v0.1 (Apresentação LACOR)

Roda **100% nativo com Node.js 22+ (`npm run dev`) — zero dependência de Docker** — para demonstração ao vivo à equipe da LACOR:

1. **Bancada Eletrônica Dual `2D ↔ 3D`:**
   - Alternância suave **Plano 2D (Ortográfico) ↔ 3D Multi-Ângulo (Perspectiva)** com grade milimétrica real e visual de ferramenta CAD/EDA de precisão.
   - **7 componentes minuciosos e dinâmicos** (serigrafia legível, pinos metálicos `2,54 mm`, medidas reais e massa):
     - Arduino Uno R3 (LEDs `ON`/`L` vivos)
     - Heltec WiFi LoRa 32 V3 (pinout 3,3V + OLED)
     - Protoboard 400 pontos
     - LED 5 mm dinâmico (brilho real + indicador de queima sem resistor)
     - Resistor com faixas de cor dinâmicas conforme valor em Ohms
     - Sensor SHT31 (I²C 3,3V)
     - Servo MG995 com eixo/horn articulado
   - Fiação interativa (arco 3D / ortogonal 2D) com tooltip elétrico em hover nos pinos.
2. **Motor ERC Preventivo ao Vivo:**
   - Detecta curto `VCC-GND`, LED sem resistor e **conflito 5V (Uno) ↔ 3,3V (SHT31 / Heltec V3)** com destaque visual direto na cena e painel de diagnóstico.
3. **Simulador Real Arduino (`avr8js`, MIT):**
   - Execução real do ATmega328P em Web Worker com presets demonstráveis (Blink no LED externo, Sweep do Servo MG995, leitura Serial) + editor CodeMirror 6 + Serial Monitor ao vivo.
4. **Estúdio CAD 3D Dual (`Manifold-3D`, Apache-2.0):**
   - **Modo Visual** (caixa, cilindro, cortar, **fatiar**, material PLA/Acrílico/Alumínio + `% infill`) + **Modo Code-CAD JS/TS** com sliders `param()`.
   - **Acoplamento de componente eletrônico** (ex.: recorte + furos reais do Servo MG995 ou Arduino Uno), leitura ao vivo de **Volume, Massa Real (g) e Centro de Massa** + **Exportar STL** funcional.
5. **QA Real Antes da Entrega:**
   - Suite Vitest passando + verificação visual no navegador via Playwright (screenshots 2D, 3D e close-up) com zero erros de console.

---

## 3. Status de Entrega — Protótipo Funcional v0.1 (Concluído em 14/12/2026)

| Camada QA | Evidência Verificada no Repositório | Status |
| --- | --- | --- |
| **1. Unitários de Núcleo** | `@lacor/catalog` (4), `@lacor/circuit-core` (8), `@lacor/cad-kernel` (7) | PASS |
| **2. Integração de Motores** | `avr8js` real (`fw-blink-serial`, `fw-servo-sweep`) + 50 reconstruções `manifold-3d` WASM zero-leak | PASS |
| **3. QA Visual & Interação Real** | Playwright headless em 1440×900 (3D PBR, 2D escuro/claro, protoboard $O(1)$, CAD Dual + STL), `0` console/page errors | PASS |
| **4. Regressão (Golden Projects)** | `tests/golden-projects.test.ts` cobrindo Blink Seguro, LED burn, MNR 2026, MG995/Uno/Sumô CAD + STL | PASS |
| **5. Segurança & Licenças** | `npm run check:licenses` (`30` deps runtime: `MIT`, `ISC`, `Apache-2.0`, zero GPL/AGPL) + 14 vetores de escape Code-CAD bloqueados | PASS |
