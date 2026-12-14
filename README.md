# Lab LACOR Modder3D

> **Status:** Protótipo Funcional **v0.1** entregue e validado (100% nativo em Node 22+, sem Docker).  
> **Licença:** Proprietário — *All Rights Reserved* (veja [LICENSE](./LICENSE)). Política estrita **Zero GPL/AGPL** em runtime (`npm run check:licenses`).

Plataforma **Web-First** (Local → Nuvem SaaS) desenvolvida para a **LACOR (Liga Acadêmica de Computação e Robótica)** e operação comercial independente, unificando em uma única ferramenta de engenharia:

1. **Bancada Eletrônica Dual (`2D ↔ 3D`):**
   - Alternância instantânea entre **3D Perspectiva PBR** (iluminação IBL `RoomEnvironment`, sombras suaves, jumpers organizados em chicotes de bancada) e **2D Ortográfico Técnico** (fundo escuro ou **Papel Técnico Claro**, fios com contorno de alto contraste e `waypoints`, badges `220 Ω`, polaridade `+`/`-` e tags `GND/VCC/SIG`).
   - **Protoboard 400 pts interativa ($O(1)$):** hover destaca a coluna/trilho inteiro + toda a `NET` conectada; acoplamento elétrico automático ao posicionar Resistor/LED diretamente sobre os furos; arraste direto (*drag-and-drop*) com snap `2,54 mm`.
   - **Motor ERC Preventivo ao Vivo:** detecta curto `VCC–GND`, conflito direto `5V ↔ 3,3V`, LED sem resistor (com cálculo de corrente), sobrecarga de servo no regulador da MCU, uso indevido de `IOREF` e pinos reservados (`GPIO17/18/41/42` da Heltec V3) — incluindo **pré-aviso ERC pré-clique** no ghost-wire e exportação de **Checklist Pré-Energização (Markdown)**.
2. **Simulador Real ATmega328P (`avr8js`, MIT):**
   - Execução real de firmware Arduino a 16 MHz no navegador com editor **CodeMirror 6 C++**, **Serial Monitor USART0 (9600 bps)** ao vivo, importação de `.hex` externo e animação 60 FPS do LED `L`, LED externo 5 mm e braço articulado do Servo MG995.
3. **Estúdio CAD 3D Dual (`Manifold-3D`, Apache-2.0 em Web Worker):**
   - **Modo Visual (CSG):** Caixa, Cilindro, Esfera, Rampa (Sumô), Unir/Cortar/Interseção, **Fatiar real (`splitByPlane` + explosão)** e **Encaixe Automático de Eletrônica** (recorte + furos reais do MG995 e furação M3 assimétrica do Arduino Uno R3 com overlay 3D para conferência de folga).
   - **Modo Code-CAD (JS/TS em Sandbox):** API fluente (`cad.box(...).add(...).cut(...).slice(...)`), sliders automáticos via `param()`, conversão **Visual → Código**, bloqueio estático de escape e timeout de segurança.
   - **Propriedades Físicas & STL:** 7 materiais (PLA, PETG, ABS, Acrílico, MDF, Alumínio, Aço), cálculo real de **casca + infill**, **Centro de Massa 3D (CoM)** combinado com eletrônica e **Exportar STL binário (*watertight*)**.

---

## Execução Local (Node.js 22+)

```bash
# 1. Instalar dependências
npm install

# 2. Subir o ambiente web local (http://localhost:5173)
npm run dev

# 3. Rodar suíte completa (Unitários + Integração + Golden Projects + SecOps)
npm test

# 4. Auditar licenças (Zero GPL/AGPL em runtime)
npm run check:licenses

# 5. Typecheck nos 6 workspaces e build de produção
npm run typecheck
npm run build
```

**Atalhos na Bancada Eletrônica:** `[V]` alternar `2D ↔ 3D` · `[S]` Selecionar/Arrastar · `[W]` Fiar (clique vazio cria dobra, clique direito desfaz, `ESC` cancela) · `[F]` Enquadrar.

---

## Arquitetura do Monorepo (6 Workspaces)

```text
apps/
  web/                # React 19 + Tailwind v4 + Zustand + Three.js + CodeMirror 6 + Web Workers
packages/
  schema/             # Contratos Zod (.lacorproj.json, Manifestos, Wires c/ waypoints, ERC)
  catalog/            # 7 componentes v0.1 detalhados (Uno, Heltec V3, Protoboard, LED, Resistor, SHT31, MG995) + 3 presets
  circuit-core/       # Union-Find, acoplamento automático de protoboard e Motor ERC (8 regras)
  sim-kernel/         # avr8js ATmega328P @ 16 MHz, assembler de subset Arduino, USART0 e Timer1 Servo
  cad-kernel/         # Manifold-3D WASM (Apache-2.0) zero-leak, sandbox Code-CAD, massa/CoM e export STL
tests/
  golden-projects.test.ts  # Suíte de regressão cross-package (Golden Projects + SecOps)
scripts/
  check-licenses.mjs  # Gate automatizado Zero GPL/AGPL
```

---

## Documentação Canônica (`docs/`)

| Documento | Conteúdo |
| --- | --- |
| [01 — Visão de Produto e Negócios](docs/01-visao-produto-e-negocios.md) | Contexto real da LACOR, análise competitiva Clean-Room e modelo de negócios (Admin, Passe Semestral LACOR, Free, Pro). |
| [02 — Arquitetura e Segurança](docs/02-arquitetura-e-seguranca.md) | Stack ponta a ponta, monorepo modular, política Zero GPL/AGPL no cliente, parecer sobre Sculta e segurança em 7 camadas. |
| [03 — Núcleo Eletrônico e Catálogo V1](docs/03-nucleo-eletronico-e-catalogo-v1.md) | Estudo interno Wokwi/Velxio/Tinkercad, contratos JSON unificados e os 20 componentes prioritários da V1 (Grupo E todo Free). |
| [04 — Modelador 3D Dual e Física](docs/04-modelador-3d-dual-e-fisica.md) | Diretriz visual de engenharia, alternância 2D ↔ 3D, pipeline de assets `.glb`, Code-CAD + massa/CoM e ponte `Rapier3D`. |
| [05 — Estratégia de QA e Protótipo v0.1](docs/05-estrategia-qa-e-escopo-prototipo-v01.md) | Pirâmide de 5 camadas de testes/retestes (Vitest + Playwright + Golden Projects) e status de entrega do Protótipo v0.1. |
