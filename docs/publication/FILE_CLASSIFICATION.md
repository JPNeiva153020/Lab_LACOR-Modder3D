# Classificação de Arquivos — Lab LACOR Modder3D

**Data da auditoria:** 20/12/2026  
**Branch de auditoria:** `chore/publication-hardening-audit` (base `main` @ `e42cdef`)  
**Total de arquivos rastreados no Git (`git ls-files`):** `95` arquivos (+ `1` novo script `scripts/check-dlp.mjs` + diretório `docs/publication/` adicionados nesta branch).

> **Regra padrão (Deny-by-Default):** nenhum arquivo do monorepo privado é copiado diretamente para a vitrine pública. Qualquer conteúdo público em `public-staging/Lab_LACOR-Modder3D-Public/` foi redigido de forma independente, sanitizada e sem código-fonte proprietário.

---

## 1. Resumo da Matriz

| Classificação | Quantidade (base 95 rastreados) | Destino |
| --- | :---: | --- |
| **Privado** | 92 | Permanecem exclusivamente em `JPNeiva153020/Lab_LACOR-Modder3D` |
| **Revisão Obrigatória** | 3 (`LICENSE`, `README.md`, `apps/web/index.html`) | Permanecem privados até revisão de titularidade/marca/aviso |
| **Público (direto do monorepo)** | **0** | Nenhum arquivo original foi copiado para a vitrine |

---

## 2. Inventário Completo por Caminho (`95` Arquivos Rastreados)

### 2.1 Raiz e Configurações de Build

| Caminho | Classificação | Justificativa |
| --- | --- | --- |
| `.gitignore` | Privado | Configuração interna de exclusão do monorepo |
| `LICENSE` | **Revisão Obrigatória** (mantido Privado) | Declara `Copyright (c) 2026 João Pedro Neiva & LACOR. All Rights Reserved.` e proíbe `public display`. **Não modificado.** |
| `README.md` | **Revisão Obrigatória** (mantido Privado) | Descreve arquitetura interna dos 7 workspaces, regras ERC, referências a concorrentes e `Sculta` |
| `package.json` | Privado | Configuração de workspaces privados (`private: true`, `license: "UNLICENSED"`) |
| `package-lock.json` | Privado | Grafo completo de dependências do monorepo proprietário |
| `tsconfig.base.json` | Privado | Configuração interna de compilação TypeScript |
| `vitest.config.ts` | Privado | Configuração interna de testes |

### 2.2 Documentação Canônica Interna (`docs/`)

| Caminho | Classificação | Justificativa |
| --- | --- | --- |
| `docs/01-visao-produto-e-negocios.md` | Privado | Estratégia comercial, planos Free/Pro, Passe Semestral LACOR e análise competitiva |
| `docs/02-arquitetura-e-seguranca.md` | Privado | Arquitetura em 7 camadas de segurança, backend futuro, `Sculta` e contratos internos |
| `docs/03-nucleo-eletronico-e-catalogo-v1.md` | Privado | Análise clean-room de concorrentes, contratos JSON internos e catálogo V1 |
| `docs/04-modelador-3d-dual-e-fisica.md` | Privado | Equações/estratégia interna do motor CAD dual, pipeline `.glb` e ponte `Rapier3D` |
| `docs/05-estrategia-qa-e-escopo-prototipo-v01.md` | Privado | Estratégia interna de QA, Golden Projects e critérios de bloqueio |

### 2.3 Aplicação Web (`apps/web/` — 31 arquivos)

Todos classificados como **Privado**:

- `apps/web/package.json`, `apps/web/tsconfig.json`, `apps/web/vite.config.ts` — manifestos/build internos.
- `apps/web/index.html` — **Revisão Obrigatória** (mantido Privado): título contém marca `Lab LACOR Modder3D` e favicon SVG inline autoral.
- `apps/web/src/App.tsx`, `apps/web/src/main.tsx`, `apps/web/src/styles/index.css`.
- `apps/web/src/cad/cadWorker.ts`, `apps/web/src/cad/cadWorkerClient.ts`.
- `apps/web/src/components/ArenaStudio.tsx`
- `apps/web/src/components/AssemblyStudio.tsx`
- `apps/web/src/components/BlocklyEditor.tsx`
- `apps/web/src/components/CadStudio.tsx`
- `apps/web/src/components/CadViewport.tsx`
- `apps/web/src/components/CatalogSidebar.tsx`
- `apps/web/src/components/FirmwareDrawer.tsx`
- `apps/web/src/components/RightInspector.tsx`
- `apps/web/src/components/StatusBar.tsx`
- `apps/web/src/components/TopBar.tsx`
- `apps/web/src/components/WorkbenchViewport.tsx`
- `apps/web/src/scene/componentBuilders.ts`
- `apps/web/src/scene/disposeUtils.ts`
- `apps/web/src/scene/gridShader.ts`
- `apps/web/src/scene/robotArenaBuilder.ts`
- `apps/web/src/scene/silkscreen.ts`
- `apps/web/src/scene/wireBuilder.ts`
- `apps/web/src/sim/audioEngine.ts`
- `apps/web/src/sim/simController.ts`
- `apps/web/src/store/useAssemblyStore.ts`
- `apps/web/src/store/useCadStore.ts`
- `apps/web/src/store/useLabStore.ts`

### 2.4 Motor CAD (`packages/cad-kernel/` — 17 arquivos)

Todos classificados como **Privado** (motor Code-CAD, Manifold-3D, DFM, laser DXF/SVG, STL, BOM e montagem):

- `packages/cad-kernel/package.json`, `packages/cad-kernel/tsconfig.json`
- `packages/cad-kernel/src/assemblyAnalyzer.ts`, `assemblyPresets.ts`, `bomExporter.ts`, `cadPresets.ts`, `codeCadSandbox.ts`, `dfmAnalyzer.ts`, `index.ts`, `laserExporter.ts`, `manifoldEngine.ts`, `materials.ts`, `stlExporter.ts`, `stlImporter.ts`, `types.ts`
- `packages/cad-kernel/src/__tests__/assembly.test.ts`, `cad-kernel.test.ts`

### 2.5 Catálogo (`packages/catalog/` — 6 arquivos)

Todos classificados como **Privado** (manifestos, pinouts e presets detalhados):

- `packages/catalog/package.json`, `packages/catalog/tsconfig.json`
- `packages/catalog/src/components.ts`, `index.ts`, `presets.ts`, `resistorColors.ts`
- `packages/catalog/src/__tests__/catalog.test.ts` *(incluído na contagem total: 7 arquivos com `package.json`/`tsconfig.json` — verificado via `git ls-files`)*

### 2.6 Núcleo Eletrônico & ERC (`packages/circuit-core/` — 7 arquivos)

Todos classificados como **Privado** (Union-Find, netlist e regras preventivas ERC):

- `packages/circuit-core/package.json`, `packages/circuit-core/tsconfig.json`
- `packages/circuit-core/src/erc.ts`, `index.ts`, `netlist.ts`, `unionFind.ts`
- `packages/circuit-core/src/__tests__/circuit-core.test.ts`

### 2.7 Física 3D & Arenas (`packages/physics-arena/` — 7 arquivos)

Todos classificados como **Privado** (integração `Rapier3D`, eletromecânica e pistas):

- `packages/physics-arena/package.json`, `packages/physics-arena/tsconfig.json`
- `packages/physics-arena/src/arenaWorld.ts`, `electromechanics.ts`, `index.ts`, `lineTrack.ts`, `types.ts`
- `packages/physics-arena/src/__tests__/physics-arena.test.ts`

### 2.8 Contratos de Dados (`packages/schema/` — 3 arquivos)

Todos classificados como **Privado**:

- `packages/schema/package.json`, `packages/schema/tsconfig.json`, `packages/schema/src/index.ts`

### 2.9 Simulação AVR (`packages/sim-kernel/` — 8 arquivos)

Todos classificados como **Privado** (assembler, runner `avr8js`, Intel HEX e presets de firmware):

- `packages/sim-kernel/package.json`, `packages/sim-kernel/tsconfig.json`
- `packages/sim-kernel/src/avrAssembler.ts`, `avrRunner.ts`, `firmwarePresets.ts`, `index.ts`, `intelHex.ts`
- `packages/sim-kernel/src/__tests__/sim-kernel.test.ts`

### 2.10 Scripts e Testes Globais (`scripts/` e `tests/` — 2 arquivos base + auditoria)

Todos classificados como **Privado**:

- `scripts/check-licenses.mjs` — auditoria interna de licenças e SBOM
- `scripts/check-dlp.mjs` *(adicionado nesta branch)* — auditoria interna DLP e validação de staging
- `tests/golden-projects.test.ts` — suíte Golden Projects e SecOps

---

## 3. Materiais Fora do Git (Quarentena Local)

- **Capturas de tela em `scratch/` (49 PNGs no diretório de artefatos da conversa):** classificadas como **Revisão Obrigatória / Quarentena**. Não foram copiadas para a staging pública porque exibem a marca `Lab LACOR Modder3D`, nomes de placas/fabricantes de terceiros (`Arduino`, `Heltec`, `RoboCore`) e interface do protótipo sem autorização escrita de `public display`.
- **Artefatos de build (`apps/web/dist/`):** classificados como **Privado / Ignorados pelo Git**. Não devem ser publicados na vitrine como forma de ocultar código (WASM/JS entregues ao navegador são inspecionáveis).
