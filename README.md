# Lab LACOR Modder3D

> **Status:** Planejamento técnico e arquitetura consolidados (pré-Protótipo Funcional v0.1).  
> **Licença:** Proprietário — *All Rights Reserved* (veja [LICENSE](./LICENSE)).

Plataforma **Web-First** (Local-First via Docker → Nuvem SaaS) desenvolvida para a **LACOR (Liga Acadêmica de Computação e Robótica)** e operação comercial independente, unificando quatro frentes em um único ambiente de engenharia:

1. **Bancada Eletrônica Dual (`2D ↔ 3D`):** montagem de circuitos com câmera 3D multi-ângulo e vista 2D ortográfica técnica, catálogo IoT moderno com medidas reais (mm), massa (g) e **Motor ERC Preventivo** (curtos, conflitos 5V ↔ 3,3V, corrente e pinos reservados).
2. **Estúdio CAD 3D Dual (`Manifold-3D`):** modelador visual completo (primitivas, fatiar, conectar, cortar, densidades/infill) + **Code-CAD em JS/TS simplificado** com seletores semânticos, cálculo automático de volume/massa/centro de massa, encaixe real de componentes eletrônicos e exportação STL/3MF.
3. **Programação Híbrida & Firmware Real:** programação em blocos (Google Blockly com geradores proprietários) + código real (C++/Arduino e MicroPython), simulação `avr8js` no navegador, compilação em sandbox (`arduino-cli`) e gravação USB via Web Serial (`esptool-js` / `avrgirl-arduino`).
4. **Arena & Física Realista de Competições (V1.1/V2 — Pro):** motor `Rapier3D` acoplado ao firmware real para seguidor de linha, sumô (empurrar caixas com peso real), subida de rampas, movimentação *tank* (*skid-steering*), iluminação ambiente, atrito/derrapagem e descalibração de sensores.

---

## Documentação Canônica (`docs/`)

| Documento | Conteúdo |
| --- | --- |
| [01 — Visão de Produto e Negócios](docs/01-visao-produto-e-negocios.md) | Contexto real da LACOR, análise competitiva Clean-Room e modelo de negócios (Admin, Passe Semestral LACOR, Free, Pro). |
| [02 — Arquitetura e Segurança](docs/02-arquitetura-e-seguranca.md) | Stack ponta a ponta, monorepo modular, política Zero GPL/AGPL no cliente, parecer sobre Sculta e segurança em 7 camadas. |
| [03 — Núcleo Eletrônico e Catálogo V1](docs/03-nucleo-eletronico-e-catalogo-v1.md) | Estudo interno Wokwi/Velxio/Tinkercad, contratos JSON unificados e os 20 componentes prioritários da V1 (Grupo E todo Free). |
| [04 — Modelador 3D Dual e Física](docs/04-modelador-3d-dual-e-fisica.md) | Diretriz visual sem cara de IA genérica, alternância 2D ↔ 3D, pipeline de assets `.glb`, Code-CAD + massa/CoM e ponte `Rapier3D`. |
| [05 — Estratégia de QA e Protótipo v0.1](docs/05-estrategia-qa-e-escopo-prototipo-v01.md) | Pirâmide de 5 camadas de testes/retestes (Vitest + Playwright + Golden Projects) e escopo do Protótipo Funcional v0.1. |

---

## Arquitetura Planejada do Monorepo

```text
apps/
  web/                # Frontend React 19 + Three.js + CodeMirror 6 + Blockly
  api/                # Backend Fastify + Drizzle + Auth/Entitlements + Sandbox
packages/
  schema/             # Contratos Zod (.lacorproj.json, Manifestos, ERC, Física)
  catalog/            # Catálogo declarativo de componentes (JSON + .glb + comportamentos)
  circuit-core/       # Union-Find de malhas elétricas, protoboard e Motor ERC
  sim-kernel/         # Web Worker: avr8js, protocolos I2C/SPI/UART/PWM, ngspice lazy
  cad-kernel/         # Web Worker: Manifold-3D, Code-CAD JS/TS, massa e export STL
  physics-kernel/     # V1.1/V2: Rapier3D, arenas, sensores virtuais e tração
```

## Próxima Etapa
Construção do **Protótipo Funcional v0.1** (nativo em Node 22 / `npm run dev`, sem dependência de Docker) para demonstração ao vivo à equipe da LACOR.
