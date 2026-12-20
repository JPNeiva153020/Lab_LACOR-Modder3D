# Auditoria de Licenças de Dependências, Bundle e Assets — Lab LACOR Modder3D

**Data:** 20/12/2026  
**Ferramenta:** `scripts/check-licenses.mjs` v2.0.0 + `npm audit`  
**SBOM CycloneDX 1.5:** [sbom.cdx.json](./sbom.cdx.json) (`285` componentes externos mapeados)

---

## 1. Resumo Executivo

- **Dependências runtime diretas/transitivas nos 7 workspaces:** `32` pacotes — **zero GPL, LGPL, AGPL, SSPL, EUPL ou MPL em runtime**.
  - `MIT`: `28`
  - `Apache-2.0`: `3` (`blockly`, `manifold-3d`, `@dimforge/rapier3d-compat` — verificar contagem completa no lockfile abaixo)
  - `ISC`: `1` (`lucide-react`)
- **Lockfile completo (`package-lock.json`, incluindo nested `packages/*/node_modules/`):** `285` entradas externas (`prod: 73`, `dev: 212`, `optional: 97`, `peer: 38`).
  - `MIT`: `255`
  - `Apache-2.0`: `9`
  - `ISC`: `8`
  - `BSD-3-Clause`: `3`
  - `MIT-0`: `2`
  - `BSD-2-Clause`: `2`
  - `BlueOak-1.0.0`: `2`
  - `0BSD`: `1`
  - `CC-BY-4.0`: `1` (`caniuse-lite@1.0.30001833`, **somente dev/build**)
  - `MPL-2.0`: `1` (`lightningcss@1.33.0`, **somente dev/build**, não embarcado no bundle cliente)
  - `CC0-1.0`: `1` (`mdn-data@2.27.1`)
- **Dupla entrada de `@dimforge/rapier3d-compat` identificada:**
  - `node_modules/@dimforge/rapier3d-compat@0.12.0` (`dev: true`, `Apache-2.0`)
  - `packages/physics-arena/node_modules/@dimforge/rapier3d-compat@0.14.0` (`runtime`, `Apache-2.0`)
- **Resultado do gate:** `PASS` — **Zero GPL/LGPL/AGPL em runtime e devDependencies**.

---

## 2. Lacunas Encontradas na Versão Anterior de `scripts/check-licenses.mjs` e Correções Aplicadas

| Requisito (Seção 6) | Versão Anterior | Versão Atual (v2.0.0) |
| --- | --- | --- |
| Todos os 7 workspaces (runtime) | ✅ Coberto | ✅ Coberto |
| Dependências transitivas de runtime | ✅ Coberto | ✅ Coberto |
| Dependências de desenvolvimento (`devDependencies`) | ❌ Não verificava | ✅ Varredura integral do `package-lock.json` |
| Pacotes opcionais e `peer` | ❌ Não verificava | ✅ Varredura integral + contagem no relatório |
| Nested workspace `node_modules` | ❌ Ignorava | ✅ Corrigido (`lastIndexOf('node_modules/')`) |
| Tratamento de `LGPL` | ⚠️ Removia regex silenciosamente | ✅ Bloqueia `GPL`, `AGPL`, `LGPL`, `SSPL`, `EUPL` em runtime e dev |
| Licenças `UNKNOWN` | ⚠️ Apenas `console.warn` | ✅ Falha rígida (`exit 1`) em runtime/prod |
| Bundle `apps/web/dist/` e source maps | ❌ Não verificava | ✅ Verifica `.wasm`, contagem de chunks e bloqueia `.map` |
| Assets binários/3D/fontes no Git | ❌ Não verificava | ✅ Varredura via `git ls-files` |
| Geração de SBOM | ❌ Ausente | ✅ Flag `--sbom=docs/publication/sbom.cdx.json` (CycloneDX 1.5) |

---

## 3. Auditoria de Dependências com Licenças Não-MIT em Destaque

| Pacote | Versão | Licença SPDX | Escopo | Avaliação |
| --- | --- | --- | --- | --- |
| `manifold-3d` | `4.0.0` | `Apache-2.0` | **Runtime (WASM)** | Permitido para uso proprietário com preservação de aviso Apache-2.0 |
| `@dimforge/rapier3d-compat` | `0.14.0` (prod) / `0.12.0` (dev) | `Apache-2.0` | **Runtime (WASM)** / Dev | Permitido com preservação de aviso Apache-2.0 |
| `blockly` | `13.5.1` | `Apache-2.0` | **Runtime** | Permitido com preservação de aviso Apache-2.0 |
| `lightningcss` | `1.33.0` | `MPL-2.0` | **Dev/Build apenas** | Não entra no bundle cliente; ferramenta de build via Tailwind/Vite. Sem contaminação do código proprietário |
| `caniuse-lite` | `1.0.30001833` | `CC-BY-4.0` | **Dev/Build apenas** | Não entra no bundle cliente |
| `lucide-react` | `0.511.0` | `ISC` | **Runtime** | Permitido com atribuição ISC |
| `avr8js` | `0.21.1` | `MIT` | **Runtime** | Permitido com atribuição MIT |
| `three` | `0.176.0` | `MIT` | **Runtime** | Permitido com atribuição MIT |
| `zod` | `3.24.2` | `MIT` | **Runtime** | Permitido (atenção ao advisory `npm audit` documentado em `SECURITY_AND_DLP_AUDIT.md`) |

---

## 4. Auditoria de Assets, Fontes, Ícones e Modelos 3D

| Tipo | Quantidade no Git | Procedência / Licença |
| --- | :---: | --- |
| Modelos `.glb` / `.gltf` / `.stl` / `.obj` / `.fbx` | `0` | N/A — toda geometria 3D é gerada proceduralmente em TypeScript (`componentBuilders.ts`, `robotArenaBuilder.ts`, `manifoldEngine.ts`) |
| Imagens `.png` / `.jpg` / `.webp` / `.gif` | `0` | N/A — serigrafias de PCB são desenhadas em `<canvas>` procedural (`silkscreen.ts`) |
| Fontes `.woff` / `.woff2` / `.ttf` / `.otf` | `0` | Fontes de sistema do navegador |
| Ícones | Runtime via `lucide-react` (`ISC`) + 1 favicon SVG inline em `apps/web/index.html` | `ISC` / SVG inline autoral |
| WASM no bundle (`apps/web/dist/assets/`) | `1` (`manifold-BjgfFrW-.wasm`, 601,95 KB) | `manifold-3d` (`Apache-2.0`); `rapier3d-compat` inclui WASM embutido em `vendor-rapier` (`Apache-2.0`) |

---

## 5. Revisão Específica sobre `Sculta` (`GPL-3.0`)

- Verificado em todo o código-fonte, `package.json`, `package-lock.json` e histórico Git: **ZERO código, dependência, binário ou asset gerado por `Sculta` existe no repositório**.
- As únicas 3 ocorrências da palavra `Sculta` estão em `README.md`, `docs/02-arquitetura-e-seguranca.md` e `docs/04-modelador-3d-dual-e-fisica.md`, registrando a decisão arquitetural de **não embutir** a ferramenta GPL-3.0 no cliente proprietário.

---

## 6. Marcas e Datasheets de Hardware de Terceiros

Foram detectadas referências textuais a nomes de produtos/fabricantes em `25` arquivos internos (ex.: `Arduino`, `Heltec`, `Espressif`, `Sensirion`, `TowerPro`, `Mabuchi`, `Atmel`, `Microchip`, `LoRa`, `Semtech`, `SSD1306`) e referências a concorrentes em `7` arquivos internos.
- **Diretriz:** nenhum logotipo oficial de fabricante foi copiado. Na vitrine pública, manter apenas citações descritivas compatíveis com aviso explícito de que marcas pertencem aos respectivos titulares, e **remover todas as referências a concorrentes**.
