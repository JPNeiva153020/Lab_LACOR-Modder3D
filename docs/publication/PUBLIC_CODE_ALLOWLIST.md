# Allowlist de Código-Fonte Público — Lab LACOR Modder3D

**Data:** 20/12/2026  
**Regra padrão:** **DENY ALL (Lista Vazia).** Nenhum código-fonte de produção está autorizado para publicação nesta etapa.

> **Lembrete obrigatório (Termos do GitHub):** qualquer arquivo de código publicado em repositório público poderá ser visualizado e forkado por terceiros pela própria plataforma GitHub. Não existe licença que impeça o direito de fork previsto nos Termos do GitHub.

---

## 1. Componentes Aprovados para Publicação (`0` Itens)

| Caminho | Versão / Commit | Titularidade Confirmada | Dependências / Licenças | Risco de IP | Aprovação Escrita |
| --- | --- | --- | --- | --- | --- |
| *(vazio — nenhum código aprovado)* | — | — | — | — | — |

---

## 2. Critérios Obrigatórios para Futura Inclusão

Um componente só pode ser movido para a tabela aprovada se cumprir **todos** os requisitos abaixo:
1. Caminho, escopo e versão exatos especificados.
2. Titularidade e autorização escrita de **todos** os titulares confirmados.
3. Todas as dependências e suas licenças auditadas (`MIT`/`Apache-2.0`/`ISC` apenas).
4. Total independência dos motores proprietários (`cad-kernel`, `circuit-core`, `sim-kernel`, `physics-arena`, `catalog`, `schema`, `apps/web`).
5. Risco nulo de revelar regras de negócio, contratos internos, ERC ou arquitetura de segurança.
6. Testes provando ausência de APIs, algoritmos diferenciadores ou segredos internos.
7. Escolha consciente da licença específica para aquele componente (ex.: `MIT` ou `Apache-2.0` apenas se o titular aceitar cópia, modificação e redistribuição).

---

## 3. Candidatos Futuros para Avaliação (Informativo — NÃO Aprovados)

| Candidato | Tipo | Status | Motivo / Observação |
| --- | --- | --- | --- |
| Roteiro didático sintético de bancada (Markdown, sem código TS) | Documentação | Presente em `staging/examples/` | Não expõe código de produção nem contratos JSON |
| Utilitário isolado de tabela de cores de resistor *(reimplementação standalone)* | Código hipotético | **Não aprovado** | Teria que ser revisado e autorizado isoladamente se um dia desejado |
| Exemplos sintéticos de circuitos didáticos (diagramas conceituais) | Diagrama / Mídia | **Não aprovado** | Aguarda autorização de marca e revisão visual |

**Permanentemente fora de escopo público:** `apps/web/**`, `packages/cad-kernel/**`, `packages/catalog/**`, `packages/circuit-core/**`, `packages/physics-arena/**`, `packages/schema/**`, `packages/sim-kernel/**`, `scripts/**`, `tests/**`.
