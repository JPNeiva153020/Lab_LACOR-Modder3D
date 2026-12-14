# 02 — Arquitetura Modular, Stack Completa, Licenciamento e Segurança

**Última atualização:** 14/12/2026

## 1. Decisão de Plataforma: Web-First (Local → Nuvem SaaS)

- **Fase inicial (custo R$ 0):** aplicação Web rodando localmente (`npm run dev` no Protótipo v0.1; Docker local no laboratório da LACOR na V1) usando SQLite e armazenamento local.
- **Fase nuvem (quando entrar caixa):** o **mesmo frontend e o mesmo backend** sobem para nuvem (Vercel/Cloudflare Pages + VPS/containers + PostgreSQL + Cloudflare R2/S3) sem reescrita.
- **Desktop opcional no futuro:** por ser Web padrão, pode ser empacotado em **Tauri v2** (MIT/Apache-2.0, ~15 MB) reaproveitando ~95% do código caso escolas/laboratórios peçam versão instalável offline.

---

## 2. Stack Tecnológica Ponta a Ponta (Zero GPL/AGPL no Cliente)

| Camada | Tecnologia | Licença | Justificativa |
| --- | --- | --- | --- |
| **Monorepo & Build** | npm Workspaces (Node 22+) + Vite | MIT | Fronteiras rígidas entre pacotes, builds rápidos e zero dependências globais extras. |
| **Linguagem Principal** | TypeScript (Strict) | Apache-2.0 | Unifica frontend, Web Workers, catálogo, Code-CAD e backend em uma só linguagem. |
| **UI & Estado** | React 19 + Tailwind CSS + Zustand | MIT | Zustand atualiza cena 3D e simulação sem causar re-renders pesados na árvore React. |
| **Renderização 2D/3D** | Three.js (WebGL2) | MIT | Renderização *on-demand*, `InstancedMesh` e alternância suave de câmera Ortográfica (2D) ↔ Perspectiva (3D). |
| **Código & Blocos** | CodeMirror 6 + Google Blockly | MIT / Apache-2.0 | CodeMirror 6 é muito mais leve em RAM que Monaco; geradores C++/MicroPython do Blockly serão escritos em código proprietário próprio. |
| **Emulação MCU** | `avr8js` + MicroPython WASM | MIT / MIT | Roda 100% no navegador (Web Worker), excelente performance em PCs com 4–8 GB de RAM. |
| **Analógica / SPICE** | `ngspice-wasm` *(lazy load)* | BSD-3-Clause | Carregado sob demanda para divisores, transistores, queda de tensão de bateria e osciloscópio. |
| **Motor CAD 3D** | `manifold-3d` (WASM) | Apache-2.0 | Booleans *watertight* em C++/WASM com `volume()`, `surfaceArea()`, `splitByPlane()` e `trimByPlane()` nativos. |
| **Física 3D (V1.1/V2)** | `@dimforge/rapier3d-compat` (WASM/SIMD) | Apache-2.0 | Motor em Rust levíssimo para colisões, juntas rotacionais, rampas, sumô, atrito e *raycast* de sensores. |
| **Gravação USB Real** | Web Serial API + `esptool-js` + `avrgirl-arduino` | Apache-2.0 / MIT | Upload direto pelo navegador (Chrome/Edge) sem instalar IDEs nos PCs do laboratório. |
| **Backend API** | Node.js 22+ + Fastify + Zod + Drizzle ORM | MIT / Apache-2.0 | Leve, tipagem compartilhada com o frontend, troca limpa de SQLite (local) para PostgreSQL (nuvem). |
| **Ferramentas GPL Isoladas (Backend)** | `arduino-cli` (Docker) + `QEMU Espressif` (V2) | GPLv3 / GPLv2 *(processos externos)* | Executados exclusivamente em containers efêmeros isolados via API/WebSocket, sem vínculo de código com o produto proprietário. |

---

## 3. Política de Licenciamento e Parecer sobre `Sculta` (Rust)

- **Código do produto:** 100% proprietário (*All Rights Reserved*).
- **Regra "Zero GPL/AGPL no Cliente":** nenhuma dependência GPL/AGPL pode entrar no bundle cliente ou ser linkada estaticamente ao backend. Um gate automático no CI verifica licenças a cada build.
- **Clean-Room sobre Tinkercad, OpenSCAD e Velxio:** nenhum código, binário ou asset proprietário/GPL/AGPL é copiado; apenas conceitos de engenharia e ergonomia são estudados e reimplementados em sala limpa sobre motores permissivos.
- **Parecer sobre `Sculta` (`wrong-nebula/sculta`, GPL-3.0):**
  - **Não embutir** o executável/WASM do Sculta dentro da plataforma comercial.
  - **Uso legal e recomendado:** utilizar `sculta-mcp` **apenas externamente** na máquina de desenvolvimento como ferramenta interna de autoria para gerar arquivos `.glb`/`.stl` autorais leves para a biblioteca da LACOR (os modelos gerados pertencem aos autores dos scripts). Dentro da plataforma web comercial, adotamos a inspiração *clean-room* de **pipeline + seletores semânticos** sobre `Manifold-3D` (Apache-2.0).

---

## 4. Arquitetura Modular (Fronteiras Rígidas)

```mermaid
flowchart LR
    subgraph Shared["Contratos Únicos (@core)"]
        Schema["@core/schema (Zod: .lacorproj, Manifestos, ERC, Física)"]
        Catalog["@core/catalog (20+ Peças: JSON + .glb + Scripts)"]
    end

    subgraph Workers["Motores no Cliente (Web Workers Isolados)"]
        Circuit["@engine/circuit (Union-Find + ERC + NetlistBuilder)"]
        Sim["@engine/sim (avr8js + I2C/SPI/UART + ngspice lazy)"]
        CAD["@engine/cad (Manifold-3D + Code-CAD JS/TS + Massa)"]
        Phys["@engine/physics (V2: Rapier3D + Arenas + Sumô/Tank)"]
    end

    subgraph Client["apps/web (React 19 + Three.js + CodeMirror + Blockly)"]
        Shell["Shell UI + Dual View 2D/3D + Event Bus"]
    end

    subgraph Server["apps/api (Docker Local -> Nuvem SaaS)"]
        Auth["Auth & Entitlements (Admin / Passe LACOR / Free / Pro)"]
        Store["StorageAdapter (SQLite -> PostgreSQL + R2/S3)"]
        Compiler["Compile Sandbox (arduino-cli efêmero --network=none)"]
        QEMU["QEMU Runner (V2: ESP32 via WebSocket)"]
        AIProxy["AI Proxy (Rate-Limit + Cotas + Validação Schema)"]
    end

    Schema --> Catalog
    Schema --> Circuit
    Schema --> Sim
    Schema --> CAD
    Schema --> Phys
    Catalog --> Shell
    Circuit --> Shell
    Sim --> Shell
    CAD --> Shell
    Phys -.-> Shell
    Shell <-->|"HTTPS / WSS"| Auth
    Auth --> Store
    Auth --> Compiler
    Auth -.-> QEMU
    Auth --> AIProxy
```

---

## 5. Arquitetura de Segurança em 7 Camadas

| Camada | Ameaça Principal | Mitigação Obrigatória |
| --- | --- | --- |
| **1. Sandbox de Compilação C++ (`arduino-cli`)** | RCE, `#include "/etc/passwd"`, bombas de pré-processador, abuso de CPU/RAM ou exfiltração de rede. | Container Docker efêmero por job, usuário `non-root`, `--network=none`, rootfs `read-only` (apenas `/tmp` limitado), `--memory=256m`, `--cpus=0.5`, `--pids-limit=64`, timeout `15s`, whitelist de bibliotecas e bloqueio de `#include` com caminhos absolutos/`..`. |
| **2. Sandbox do Code-CAD (JS/TS do usuário)** | XSS via projeto compartilhado ou travamento do navegador por `while(true)`. | Execução em Web Worker isolado (sem acesso a `window`, `document`, `fetch`, `localStorage` ou cookies) + watchdog de timeout (`3–5s`) que encerra e recria o worker. |
| **3. Identidade, Entitlements e Passe LACOR** | Acesso indevido a recursos Pro, escalonamento de privilégio ou compartilhamento massivo de conta. | Senhas com **Argon2id**, cookies `HttpOnly + Secure + SameSite=Lax`, **2FA obrigatório para Admins**. Toda permissão (`admin`, `lacor_member`, `pro`, `free`) é validada **no backend**. Passe Semestral LACOR com código assinado de uso único, expiração automática no fim do semestre, revogação instantânea e limite de **2 sessões simultâneas**. |
| **4. Isolamento Multi-Tenant (Anti-IDOR)** | Usuário acessar/editar projeto de outro manipulando IDs na API. | Checagem obrigatória de `owner_id` em toda rota + validação estrita de payload `.lacorproj.json` com **Zod** + limites de tamanho. |
| **5. Camada de IA (Custos & Prompt Injection)** | Vazamento de chave de API, drenagem de saldo ou execução indevida. | Chaves ficam **somente no backend (`AIProxy`)**; rate-limit e cota por plano; saída da IA validada por schema JSON (propõe patches que o usuário aprova; nunca executa shell/banco). |
| **6. Blindagem de IP & Licenças** | Contaminação involuntária por dependência GPL/AGPL no produto comercial. | Gate automático de auditoria de licenças no CI + `npm audit` + headers `CSP`/`HSTS`/CSRF. |
| **7. Adaptadores Limpos Local → Nuvem** | Reescrita arriscada ao migrar do laboratório local para produção SaaS. | Interfaces `StorageAdapter`, `AuthAdapter`, `JobRunner` e `BillingAdapter` desacopladas do domínio; log de auditoria administrativo e backups criptografados. |
