# Plano de Vitrine Pública Híbrida — Lab LACOR Modder3D

**Data:** 20/12/2026  
**Estado de publicação:** **BLOQUEADO (NO-GO)** — aguardando confirmação formal de titularidade e autorização escrita da LACOR.

---

## 1. Arquitetura de Dois Repositórios

| Camada | Repositório | Visibilidade | Histórico Git | Conteúdo |
| --- | --- | --- | --- | --- |
| **Origem (Desenvolvimento)** | `JPNeiva153020/Lab_LACOR-Modder3D` | **Privado (permanente)** | Integral (18+ commits) | Monorepo completo, motores CAD/ERC/AVR/Física, testes, docs internos e `LICENSE` |
| **Vitrine (Portfólio)** | `JPNeiva153020/Lab_LACOR-Modder3D-Public` *(não criado ainda)* | **Público (somente após aprovação)** | **Independente (zero histórico importado)** | Documentação de produto, diagramas conceituais, roadmap público, avisos legais e mídia revisada |

> **Proibido:** `git push --mirror`, `fork`, `subtree`, cópia de branches/tags ou mudança de visibilidade do repositório privado original.

---

## 2. O Que Pode Entrar na Vitrine (Após Desbloqueio)

- `README.md` público — visão de produto, capacidades e aviso de que **não substitui testes físicos nem homologação real de hardware**.
- `COPYRIGHT.md` — aviso de direitos reservados sobre os materiais demonstrativos, sem conceder licença open source geral e reconhecendo os Termos do GitHub (visualização e fork).
- `SECURITY.md` público simples — canal de reporte responsável privado (sem arquitetura interna).
- `THIRD_PARTY_NOTICES.md` — atribuição de bibliotecas open source citadas e ressalva de marcas de terceiros.
- `docs/OVERVIEW.md` — arquitetura conceitual em nível de usuário (Mermaid de alto nível, sem APIs/JSON/algoritmos).
- `docs/ROADMAP.md` — marcos técnicos e educacionais autorizados (sem estratégia comercial ou preços).
- `docs/DEMO.md` — guia de demonstração e critérios de mídia sanitizada.
- `examples/` — roteiros educacionais 100% sintéticos (zero código-fonte de produção).
- `media/` — screenshots/vídeos **somente após revisão quadro a quadro** e autorização de marca.

---

## 3. O Que Nunca Deve Entrar na Vitrine

- Qualquer arquivo de `apps/web/**`, `packages/**`, `scripts/**`, `tests/**`.
- `package.json`, `package-lock.json`, `tsconfig.base.json`, `vitest.config.ts`.
- Documentos estratégicos `docs/01-*` a `docs/05-*`, preços, planos Free/Pro, Passe Semestral ou análise de concorrentes.
- Código-fonte fora de `PUBLIC_CODE_ALLOWLIST.md` (atualmente **vazia**).
- Binários de build (`dist/`, `*.wasm`, `*.map`), modelos 3D internos ou assets sem titularidade confirmada.
- Caminhos pessoais, e-mails pessoais, abas de navegador, URLs privadas ou logs.

---

## 4. Diretriz de Sanitização de Mídia (Quarentena Atual)

As capturas existentes no ambiente de QA permanecem **em quarentena** e não foram inseridas em `public-staging/Lab_LACOR-Modder3D-Public/media/` até que:

1. Haja autorização escrita para exibição pública da marca/nome `LACOR`.
2. Sejam revisadas referências visuais a marcas de fabricantes de hardware (`Arduino`, `Heltec`, `RoboCore`).
3. Cada frame/imagem seja inspecionado sem barra do SO, abas, URLs locais (`localhost`), caminhos ou notificações.
4. Metadados EXIF/XMP/PNG sejam removidos antes da cópia final.

---

## 5. Aviso sobre Termos do GitHub

Ao tornar um repositório público no GitHub, os próprios Termos de Serviço da plataforma permitem que terceiros **visualizem e façam fork** do conteúdo publicado, mesmo sem licença open source. Por isso:
- A vitrine **não** contém código proprietário de produção.
- O arquivo `COPYRIGHT.md` reserva os direitos materiais fora das permissões da plataforma, sem prometer bloquear forks no GitHub.
