# Auditoria de Segurança, Histórico Git e DLP — Lab LACOR Modder3D

**Data:** 20/12/2026  
**Branch:** `chore/publication-hardening-audit` (base `main` @ `e42cdef`)  
**Ferramentas executadas:** `scripts/check-dlp.mjs`, `scripts/check-licenses.mjs v2.0.0`, `npm audit`, inspeção Git completa.  
*(Observação: `gh`, `gitleaks` e `trufflehog` não estão instalados neste ambiente Windows; a varredura local foi executada via script auditável próprio e as configurações remotas do GitHub exigem conferência manual na interface web.)*

---

## 1. Inventário do Histórico Git e Superfície de Exposição

- **Remote:** `origin` → `https://github.com/JPNeiva153020/Lab_LACOR-Modder3D.git`
- **Visibilidade esperada:** Privado (**não foi possível confirmar via `gh` CLI** neste ambiente — conferir manualmente em *Settings → General → Danger Zone*).
- **Branches:** `main` (única branch remota), agora com branch local isolada `chore/publication-hardening-audit`.
- **Tags / Releases:** `0` tags.
- **Workflows GitHub Actions (`.github/`):** inexistentes (`0` arquivos).
- **Git LFS / Submódulos:** inexistentes.
- **Commits examinados:** `18` commits integrais (`6492702` → `e42cdef`).

---

## 2. Resultado da Varredura DLP e Segredos (Working Tree + Histórico Completo)

Nenhum valor sensível é impresso nos logs ou neste relatório.

| Categoria | Working Tree (`95` arquivos) | Histórico Completo (`18` commits) | Status |
| --- | :---: | :---: | --- |
| Tokens / Chaves / Senhas (`ghp_`, `github_pat_`, `sk-`, `AIza`, `AKIA`, `BEGIN ... KEY`, atribuições hardcoded) | `0` | `0` | **PASS** |
| Caminhos pessoais locais (caminhos de perfil de usuário Windows/macOS/Linux) | `0` | `0` | **PASS** |
| E-mails não-placeholder no conteúdo dos arquivos | `0` | — | **PASS** |
| E-mails em metadados de commit Git | — | `1` único (informacional, privado) | **OK (privado)** |
| Source maps (`.map`) em `apps/web/dist/` | `0` | — | **PASS** |
| Arquivos `.env`, bancos locais, dumps ou chaves rastreados | `0` | `0` | **PASS** |

*Observação:* as únicas URLs externas detectadas no código/testes são strings de teste unitário bloqueadas (`https://evil.test`, `https://exfil.test`), namespace SVG padrão (`http://www.w3.org/2000/svg`) e `http://localhost:5173` no `README.md` privado.

---

## 3. Resultado de `npm audit` (Vulnerabilidades Conhecidas)

Execução real em 20/12/2026 (`npm audit --json` retornou `exit code 1` com **4 advisories** — **nenhum corrigido automaticamente aqui** para preservar o Protótipo v0.1 sem upgrades major não testados):

| Pacote | Severidade | Escopo | Advisory / CWE | Correção Disponível | Plano Recomendado |
| --- | :---: | :---: | --- | --- | --- |
| `zod` (`3.24.2`) | **High** (CVSS 7.5) | **Produção (runtime)** | `GHSA-mrhx-c7xc-m3w5` (`CWE-770`, consumo excessivo de memória em coleções restritas gigantes) | `zod@4.6.7` (major) | Planejar upgrade controlado em branch separada pós-v0.1 e revalidar contratos `@lacor/schema` |
| `tinypool` | **Critical** | **Dev-only** (via `vitest`) | `GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr` (`CWE-1321` / `CWE-94`, RCE via pollution em opções de worker) | `vitest@5.1.2` (major) | Atualizar `vitest` em branch separada de manutenção |
| `vitest` (`3.2.7`) | **Critical** | **Dev-only** | Cadeia de `tinypool` e `@vitest/mocker` + `GHSA-82fw-gwwq-j7x9` | `vitest@5.1.2` (major) | Atualizar `vitest` em branch separada |
| `@vitest/mocker` | **Moderate** | **Dev-only** (via `vitest`) | `GHSA-82fw-gwwq-j7x9` (`CWE-22`), `GHSA-qxg6-89mg-rqv8` (`CWE-94`) | `vitest@5.1.2` (major) | Resolvido junto com o upgrade de `vitest` |

> **Impacto real no protótipo v0.1:** os 3 advisories de `vitest`/`tinypool`/`@vitest/mocker` **não entram no bundle cliente** (`dev-only`). O advisory de `zod` é **runtime** e merece prioridade quando houver entrada de projetos externos/backend SaaS (além de limites de tamanho de payload).

---

## 4. Hardening Aplicado Neste Repositório Privado

- `.gitignore` endurecido com `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.dump`, `*.heapdump`, `*.cpuprofile`, `*.js.map`, `*.css.map` e `public-staging/`.
- `"license": "UNLICENSED"` explicitado nos 7 workspaces junto de `"private": true` para prevenir publicação acidental no npm.
- Novo gate automatizado `scripts/check-dlp.mjs` (`npm run check:dlp` e modo `--staging <dir>`).
- Nenhum mecanismo de segurança funcional do aplicativo foi alterado.

---

## 5. Engenharia Reversa (Realidade Web-First)

Como o aplicativo entrega JavaScript, CSS e WASM (`manifold-BjgfFrW-.wasm`, `vendor-rapier`) ao navegador, esses artefatos **sempre podem ser inspecionados**. Para futuras versões SaaS:
- Chaves de API de IA devem residir **exclusivamente no backend**.
- Permissões, planos e regras comerciais devem ser validados **no backend**.
- Validações de segurança críticas não devem depender apenas do cliente.

---

## 6. Estado Remoto Verificado no GitHub (`gh` CLI v2.108.0)

Em **20/12/2026**, o usuário tornou `JPNeiva153020/Lab_LACOR-Modder3D` **público** e solicitou aplicação dos ajustes via `gh` CLI (já instalado em `C:\Program Files\GitHub CLI\gh.exe`, agora adicionado ao `PATH` do usuário). Configurações efetivas confirmadas via `gh api`:

- [x] **Visibilidade:** `public` (`private: false`, decisão explícita do usuário).
- [x] **Branch Protection (`main`):** `allow_force_pushes: false`, `allow_deletions: false`, `enforce_admins: false`.
- [x] **Secret Scanning:** `enabled`.
- [x] **Secret Scanning Push Protection:** `enabled`.
- [x] **Dependabot Vulnerability Alerts:** `enabled` (`HTTP 204`).
- [x] **Dependabot Security Updates:** `enabled`.
- [x] **Private Vulnerability Reporting:** `enabled` (`SECURITY.md` criado na raiz).
- [x] **GitHub Actions Default Permissions:** `read` (`can_approve_pull_request_reviews: false`) + workflow `.github/workflows/ci.yml` com `permissions: contents: read`.
- [ ] **Opcional futuro:** ativar *CodeQL* / *secret scanning non-provider patterns* / exigir PR + CI verde para merge quando houver mais colaboradores.
