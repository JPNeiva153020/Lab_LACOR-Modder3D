# 03 — Stack Ideal e Arquitetura Completa (Local → Nuvem Híbrida)

Este capítulo especifica a arquitetura técnica alvo aprovada para o produto final, baseada em **topologia híbrida custo-eficiente** (Frontend em Edge/CDN + Backend API e Runners Docker isolados em VPS dedicada + PostgreSQL + Object Storage R2/S3), preservando execução **100% local sem internet** para uso em laboratórios da LACOR.

---

## 1. Stack Tecnológica Validada (Zero GPL/LGPL/AGPL no Cliente)

| Camada | Tecnologia Alvo | Licença SPDX | Justificativa Técnica e Custo | Alternativa Descartada & Motivo |
| --- | --- | --- | --- | --- |
| **Frontend Shell** | React 19 + TypeScript (Strict) + Vite 6 | MIT / Apache-2.0 | Ecossistema maduro, chunks *lazy*, HMR rápido | Next.js SSR completo (desnecessário para app WebGL SPA local-first) |
| **UI & Design System** | Tailwind CSS v4 + `@lacor/ui` (Radix Primitives) | MIT | Acessibilidade WAI-ARIA pronta sem peso visual de kits genéricos | MUI/Bootstrap (aparência genérica e bundle pesado) |
| **Estado & Histórico** | Zustand 5 + Immer (Command/Undo Stack) | MIT | Mutações isoladas fora da árvore React durante 60 FPS | Redux Toolkit (boilerplate excessivo para cenas 3D) |
| **Renderização 2D/3D** | Three.js (WebGL2, *on-demand*) + Meshopt/KTX2 | MIT | Controle fino de shaders, `InstancedMesh`, `TransformControls` e VRAM | Babylon.js (bundle base significativamente maior) |
| **Editores de Código** | CodeMirror 6 + Google Blockly | MIT / Apache-2.0 | Muito mais leve em RAM que Monaco em PCs de 4–8 GB | Monaco Editor (~5× mais consumo de memória) |
| **CAD 3D Paramétrico** | `manifold-3d` (WASM em Web Worker) | Apache-2.0 | Booleans *watertight* determinísticos, volume/área/slice nativos | OpenSCAD embutido (GPL-2.0+, inviável no produto proprietário) |
| **Física 3D** | `@dimforge/rapier3d-compat` (WASM/SIMD) | Apache-2.0 | Motor em Rust levíssimo, *CCD*, juntas e contatos estáveis | Ammo.js/Bullet (maior peso e ergonomia TS inferior) |
| **Emulação MCU Cliente** | `avr8js` + `MicroPython WASM` | MIT / MIT | Roda 100% no navegador com zero custo de servidor | Compilar/emular AVR simples na nuvem (latência e custo desnecessários) |
| **Analógica / SPICE** | `ngspice-wasm` (*lazy load* em Worker) | BSD-3-Clause | Divisores, RC, transistores e osciloscópio sob demanda | Resolver tudo no backend (alto custo de CPU por aluno) |
| **Gravação USB Real** | Web Serial API + `esptool-js` + `avrgirl-arduino` | Apache-2.0 / MIT | Upload direto do navegador (Chrome/Edge) para Arduino/ESP32 | Agente desktop obrigatório no início |
| **Validação de Schemas** | **Zod v4** *(upgrade planejado na Onda 4A)* | MIT | Corrige advisory `GHSA-mrhx-c7xc-m3w5` e melhora velocidade | Duplicar DTOs entre front e back |
| **Backend API** | Node.js 22 LTS + **Fastify** + Drizzle ORM | MIT / Apache-2.0 | Baixíssimo overhead de RAM em VPS, tipagem ponta a ponta | NestJS (mais complexo e pesado para o porte inicial) |
| **Banco de Dados** | **PostgreSQL 16** (nuvem) / **SQLite** (local lab) | PostgreSQL / PD | Troca transparente via `StorageAdapter` + Drizzle | MongoDB (modelo relacional é ideal para usuários, passes e projetos) |
| **Fila & Cache** | Redis + **BullMQ** (nuvem) / Fila em memória (local) | BSD / MIT | Controla concorrência de compilação `arduino-cli` e `QEMU` | Processar compilação dentro do processo HTTP (trava API) |
| **Object Storage** | **Cloudflare R2** (compatível S3) / FS local | Proprietário (serviço) | Zero taxa de *egress* para assets `.glb`, projetos e thumbnails | Guardar `.glb` e `.stl` como BLOB no PostgreSQL |
| **Runners Isolados (GPL)** | **`arduino-cli`** (Docker) + **`QEMU Espressif`** (V2) | GPLv3 / GPLv2 *(isolados)* | Executados como processos/containers efêmeros externos via fila | Linkar código GPL no app comercial (violação de licença) |
| **Edge/CDN Frontend** | Cloudflare Pages ou Vercel (SPA estática) | Serviço | Custo mínimo, cache global dos `.glb`/WASM e HTTPS automático | Servir estáticos pesados direto da VPS de compilação |
| **Desktop Opcional (V2)** | Tauri v2 (se labs pedirem instalador offline) | MIT / Apache-2.0 | Empacota a mesma SPA em ~15 MB | Electron (~150 MB+ de RAM base por janela) |

---

## 2. Diagrama 1 — Arquitetura no Navegador (Multi-Worker Isolado)

```mermaid
flowchart TB
    subgraph UI["Main Thread (React 19 + @lacor/ui + Three.js WebGL2)"]
        Shell["Shell / TopBar / Command Palette"]
        EcadView["Viewport Eletronica 2D/3D"]
        CadView["Viewport CAD 3D + Gizmos"]
        AsmView["Viewport Montagem 3D"]
        ArenaView["Viewport Arena 3D"]
    end

    subgraph State["Camada de Estado Unificada (@lacor/project-store)"]
        Store["Zustand + Undo/Redo Command Stack (.lacorproj v2)"]
    end

    subgraph Workers["Web Workers Isolados (Zero Freeze na UI)"]
        WCad["CAD Worker (manifold-3d WASM + Code-CAD Sandbox)"]
        WSim["Sim Worker (avr8js / MicroPython / UGC Behavior)"]
        WPhys["Physics Worker (Rapier3D 120-240 Hz)"]
        WSpice["SPICE Worker (ngspice-wasm lazy load)"]
    end

    Shell --> Store
    EcadView <--> Store
    CadView <--> Store
    AsmView <--> Store
    ArenaView <--> Store

    Store <-->|"Float32Array Zero-Copy"| WCad
    Store <-->|"Pin Events / Serial"| WSim
    Store <-->|"Transforms / Telemetry"| WPhys
    Store <-.->|"Analog Sweep"| WSpice
```

---

## 3. Diagrama 2 — Topologia Híbrida (Modo Local ↔ Nuvem Custo-Eficiente)

```mermaid
flowchart LR
    User["Navegador (Chrome / Edge / Firefox)"]

    subgraph Edge["Camada Edge / CDN"]
        CDN["SPA Estatica + WASM + GLB Cache\n(Cloudflare Pages / Vercel)"]
    end

    subgraph VPS["VPS Dedicada (Docker Compose / Swarm)"]
        Proxy["Reverse Proxy TLS (Caddy / Nginx)\nCSP + HSTS + Rate Limit"]
        API["@lacor/api (Fastify + Drizzle)\nAuth, Projetos, Passes, BillingAdapter"]
        Redis["Redis (BullMQ + Sessoes)"]
        PG["PostgreSQL 16\n(ou SQLite no Modo Local Lab)"]
        Compile["worker-compile\n(Containers efemeros arduino-cli\n--network=none --read-only)"]
        QEMU["worker-qemu (V2)\n(QEMU ESP32-S3 via WebSocket)"]
    end

    subgraph Storage["Object Storage (R2 / S3)"]
        R2["Assets .glb, Projetos, Thumbnails,\nSTL/DXF e Artefatos .hex"]
    end

    User -->|"HTTPS (estaticos)"| CDN
    User <-->|"HTTPS / WSS (API)"| Proxy
    Proxy --> API
    API --> PG
    API --> Redis
    API <-->|"Signed URLs"| R2
    Redis --> Compile
    Redis -.-> QEMU
    Compile -->|"Artefato .hex"| R2
    User <-.->|"Web Serial USB"| HW["Hardware Real (Arduino/ESP32)"]
```

### Modo Local Offline (Custo Zero para Laboratório da LACOR)

A mesma interface de adaptadores (`StorageAdapter`, `BlobAdapter`, `JobRunner`, `AuthAdapter`, `BillingAdapter`) permite rodar `docker compose -f docker-compose.local.yml up` ou `npm run dev` em um único PC do laboratório sem exigir nuvem, PostgreSQL externo ou internet.

---

## 4. Diagrama 3 — Sequência Segura de Compilação C++ (`arduino-cli`)

```mermaid
sequenceDiagram
    participant U as "Usuario (Navegador)"
    participant API as "Fastify API (@lacor/api)"
    participant Q as "Fila BullMQ (Redis)"
    participant D as "Container Efemero (arduino-cli)"
    participant S3 as "Object Storage (R2)"
    participant W as "Sim Worker (avr8js)"

    U->>API: "POST /v1/compile (codigo, boardId, libsWhitelist)"
    API->>API: "Valida JWT, Entitlement, Rate-Limit e Bloqueia #include ilegal"
    API->>Q: "Enfileira compileJob (timeout 15s, max 256MB RAM)"
    API-->>U: "202 Accepted { jobId }"
    Q->>D: "Sobe container non-root --network=none --read-only"
    D->>D: "Compila sketch com bibliotecas da whitelist"
    alt "Sucesso"
        D->>S3: "Salva firmware.hex + hash SHA-256"
        D-->>Q: "Status OK + tamanho flash/RAM"
        Q-->>API: "Notifica via WebSocket"
        API-->>U: "Signed URL curta para .hex + metricas"
        U->>W: "Carrega .hex real no avr8js (ou Web Serial USB)"
    else "Erro de compilacao / timeout"
        D-->>Q: "Log sanitizado (sem caminhos do host)"
        API-->>U: "Diagnostico linha/coluna para o editor CodeMirror"
    end
```

---

## 5. Estrutura Alvo do Monorepo (Evolução dos 7 Workspaces Atuais)

```text
apps/
  web/                # SPA React 19 + Viewports 2D/3D + Web Workers (existente)
  api/                # Fastify REST/WS, Auth, Entitlements, Projetos, Passes, Billing (V1)
  worker-compile/     # Consumidor BullMQ que dispara containers efemeros arduino-cli (V1)
  worker-qemu/        # Runner isolado QEMU ESP32/Heltec V3 via WebSocket (V1.5/V2)
packages/
  schema/             # Contratos Zod v4 (.lacorproj v2, Manifestos, Arenas, API DTOs) (existente)
  ui/                 # Design System @lacor/ui (tokens, Radix primitives, ViewCube, Command) (Onda 4)
  catalog/            # 21 -> 80 -> 150+ pecas, manifestos e validadores de ancoras .glb (existente)
  circuit-core/       # Union-Find, netlist, ERC v2 (22 regras) e length-check de fios (existente)
  sim-kernel/         # avr8js, MicroPython bridge, ngspice adapter e UGC sandbox (existente)
  cad-kernel/         # manifold-3d, Code-CAD sandbox, DFM, STL/DXF/SVG/BOM e Assembly (existente)
  physics-arena/      # Rapier3D v2 (terrestre, braco FK/IK, drone 6-DOF, combate) (existente)
scripts/
  check-licenses.mjs  # Gate Zero GPL/LGPL/AGPL + SBOM CycloneDX (existente)
  check-dlp.mjs       # Gate DLP/segredos/caminhos (existente)
  validate-assets.mjs # Gate de triangulos, VRAM e ancoras .glb contra manifestos (Onda 5)
  build-masterplan.mjs # Consolidador deste Masterplan (existente)
```

---

## 6. Contratos Principais da API REST & WebSocket (`apps/api`)

| Grupo | Endpoint | Método | Permissão | Finalidade |
| --- | --- | :---: | --- | --- |
| **Auth** | `/v1/auth/register`, `/login`, `/refresh`, `/logout`, `/2fa/verify` | POST | Público / Autenticado | Sessões seguras (`HttpOnly` cookie + rotação de refresh) |
| **Projetos** | `/v1/projects`, `/v1/projects/:id`, `/v1/projects/:id/versions` | GET/POST/PUT/DELETE | Dono (`owner_id`) | CRUD versionado `.lacorproj.json` v2 com checagem anti-IDOR |
| **Assets** | `/v1/assets/upload-url`, `/v1/assets/:hash` | POST / GET | Autenticado / Escopo | Upload/download direto R2 via URL pré-assinada (`SHA-256`) |
| **Compilação** | `/v1/compile`, `/v1/compile/:jobId` | POST / GET + WS | Entitlement válido | Job assíncrono isolado `arduino-cli` (`avr`/`esp32`) |
| **Convites LACOR** | `/v1/admin/invites`, `/v1/invites/redeem`, `/v1/admin/invites/:id/revoke` | POST / GET | Admin / Usuário | Emissão em lote, resgate por e-mail pessoal e revogação |
| **Entitlements** | `/v1/me/entitlements` | GET | Autenticado | Lista autoritativa de recursos liberados pelo servidor |
| **Billing** | `/v1/billing/checkout`, `/v1/billing/portal`, `/v1/billing/webhook` | POST | Autenticado / Assinado | Integração agnóstica `BillingAdapter` (idempotente) |
| **UGC** | `/v1/custom-components`, `/v1/custom-arenas` | CRUD | Dono / Escopo | Persistência de peças e arenas criadas pelo usuário |
| **Telemetria/Ops** | `/v1/health`, `/v1/ready`, `/v1/metrics` | GET | Interno / Monitor | Sondas de disponibilidade, fila e latência |

---

## 7. Observabilidade, Resiliência e Estratégia de Backup

- **Logs Estruturados (`pino`):** JSON com `requestId`, `userId` anonimizado, latência e código de erro — **jamais** registra senhas, cookies, código-fonte completo do usuário ou chaves de API.
- **Métricas & Alertas:** Prometheus/OpenTelemetry (`compile_job_duration_ms`, `compile_queue_depth`, `api_p95_ms`, `r2_error_rate`, `worker_oom_kills`).
- **Backups Automáticos:** `pg_dump` diário criptografado em bucket separado (retenção 30 dias) + versionamento de objetos no R2 + **teste mensal automatizado de restauração**.
- **Degradação Graciosa:** se o runner Docker `arduino-cli` estiver em manutenção ou sem internet, o usuário continua usando o simulador cliente `avr8js` (com aviso explícito na UI), CAD 3D, Montagem 3D e Arena 3D sem perda de trabalho.
