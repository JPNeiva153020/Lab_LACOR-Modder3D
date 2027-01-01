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
   - **Modo Visual (CSG):** clicar, mover, girar e esticar direto no 3D; Caixa, Cilindro, Esfera, Rampa (Sumô), Unir/Cortar/Interseção, **Fatiar real (`splitByPlane` + explosão)** e **Encaixe Automático de Eletrônica** (recorte + furos reais do MG995 e furação M3 assimétrica do Arduino Uno R3 com overlay 3D para conferência de folga).
   - **Modo Code-CAD (JS/TS em Sandbox):** API fluente (`cad.box(...).add(...).cut(...).slice(...)`), sliders automáticos via `param()`, conversão **Visual → Código**, execução isolada sem rede nem armazenamento e timeout de segurança.
   - **Propriedades Físicas & STL:** 7 materiais (PLA, PETG, ABS, Acrílico, MDF, Alumínio, Aço), cálculo real de **casca + infill**, **Centro de Massa 3D (CoM)** combinado com eletrônica e **Exportar STL binário (*watertight*)**.

4. **Montagem 3D e Arena física (`Rapier3D`):** gabaritos de competição, centro de massa, colisões e quatro cenários de teste. No seguidor de linha dá para desenhar a própria pista, com falhas, cruzamento, obstáculo, marca verde e rampa, comparar voltas por versão do código e baixar a telemetria em CSV. No sumô, o adversário pode ser outro robô, com placar, ou outra pessoa, no duelo por código de sala. O celular pode virar o controle, lendo um código na tela, e há campeonato contra a casa e torneio entre pessoas.
5. **Projetos:** tela inicial com modelos, vários projetos salvos no navegador (IndexedDB), desfazer/refazer de 100 níveis e um único arquivo `.lacorproj.json` v2 para Eletrônica, CAD, Montagem e Arena. Arquivos v1 são convertidos ao abrir. Com a conta por convite (Onda 6A), os projetos também ficam na nuvem, com turmas, entregas corrigidas pelo professor, equipe no mesmo projeto e link só para ver (Onda 6B), instituições, autorização do responsável, lixeira e versões anteriores (Onda 6C); sem conta, limpar os dados do site apaga tudo: exporte os importantes.
6. **Missões guiadas:** desafios com dicas, do primeiro LED ao robô desenhado, montado e levado à pista pelo aluno. Cada passo é conferido no circuito, no ERC, no CAD, na simulação ou na pista. A tela inicial separa **Treino** e **Eventos LACOR**.
7. **Peças da equipe:** cadastro por formulário, sem programar, com conferência de tensão, contagem do armário e lista para exportar e importar.
8. **Robôs EV3 e SPIKE e visão computacional:** peças com medida, peso e motor dos catálogos, montagem ajustável (rodas, motores, sensores, braço, garra, cores e peças soltas em qualquer lugar), nas mesmas pistas e na Sala de Resgate, programados em blocos ou Python (comandos da biblioteca Pybricks), linha por linha se quiser, e com uma câmera simulada que mostra a foto, o limiar e a linha encontrada, também no robô com Arduino. LEGO, SPIKE e MINDSTORMS são marcas do Grupo LEGO, que não patrocina nem apoia este projeto.
9. **Manual de montagem:** o robô EV3 ou SPIKE e o circuito da bancada viram um passo a passo em 3D, com lista de peças, dicas, conferência final e versão para imprimir.
10. **Assistentes:** seis assistentes (montagem, programação, eletrônica, estratégia, equipe e dúvidas) olham o projeto, oferecem as perguntas certas e respondem em pistas. Funcionam sem conta, sem chave e sem mandar nada para fora. Quem quiser pode levar a pergunta para o Claude, o ChatGPT ou o Gemini, copiando e colando ou com chave de API. Nenhum deles muda o projeto.
11. **Sem internet:** depois da primeira visita ao site publicado, tudo abre e simula sem rede.

---

> **Só para convidados.** Com a nuvem configurada no build, o site abre numa tela de entrada, e só passa quem tem convite (Administração, Convidar uma pessoa). Sem nuvem, como no desenvolvimento, não há essa tela. O controle de sumô no celular abre sem conta, porque só envia a alavanca para o duelo do código.

> **Só abre no endereço do laboratório.** O build publicado confere o endereço e, fora da lista `HOMES` de `apps/web/vite.config.ts`, mostra um aviso no lugar do sistema. Domínio novo entra nessa lista antes de publicar. `node scripts/check-mark.mjs <site ou pasta>` procura a marca invisível que prova a origem de uma cópia.

## Execução Local (Node.js 22+)

```bash
# 1. Instalar dependências
npm install

# 2. Subir o ambiente web local (http://localhost:5173)
npm run dev
# Com contas de mentira, para testar a nuvem (http://localhost:5174)
npm run dev:nuvem

# 3. Rodar suíte completa (Unitários + Integração + Golden Projects + SecOps)
npm test

# 4. Auditar licenças (Zero GPL/AGPL em runtime)
npm run check:licenses

# 5. Typecheck nos 7 workspaces e build de produção
npm run typecheck
npm run build
```

**Atalhos gerais:** `[Ctrl+K]` buscar peças e comandos · `[Ctrl+Z]` desfazer · `[Ctrl+Y]` refazer.  
**Atalhos na Bancada Eletrônica:** `[V]` alternar `2D ↔ 3D` · `[S]` Selecionar/Arrastar · `[W]` Fiar (clique vazio cria dobra, clique direito desfaz, `ESC` cancela) · `[F]` Enquadrar.

---

## Arquitetura do Monorepo (7 Workspaces)

```text
apps/
  web/                # React 19 + Tailwind v4 + Zustand + Three.js + CodeMirror 6 + Web Workers
packages/
  schema/             # Contratos Zod (.lacorproj.json v1/v2 e migração, Manifestos, Wires c/ waypoints, ERC)
  catalog/            # 22 componentes, circuitos prontos e peças cadastradas
  circuit-core/       # Union-Find, acoplamento automático de protoboard e Motor ERC (8 regras)
  sim-kernel/         # avr8js ATmega328P @ 16 MHz, compilador de C++ do Arduino, ADC, PWM, USART0 e Servo
  cad-kernel/         # Manifold-3D WASM (Apache-2.0) zero-leak, sandbox Code-CAD, massa/CoM e export STL
  physics-arena/      # Rapier3D: robô, pistas, dohyo, rampa e arena FTC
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
| [Masterplan](docs/masterplan/00-INDICE-E-VISAO-EXECUTIVA.md) | Plano completo por ondas. O andamento está em [11 — Status das Ondas 4 e 5](docs/masterplan/11-STATUS-ONDA-4-E-MELHORIAS-SUGERIDAS.md). |
