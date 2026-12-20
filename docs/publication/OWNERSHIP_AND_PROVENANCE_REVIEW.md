# Revisão de Titularidade e Proveniência — Lab LACOR Modder3D

**Data:** 20/12/2026  
**Status jurídico:** **BLOQUEADO / PENDENTE DE CONFIRMAÇÃO FORMAL**

---

## 1. Evidência Técnica Coletada no Git

- **Repositório:** `https://github.com/JPNeiva153020/Lab_LACOR-Modder3D`
- **Branch principal:** `main` (`e42cdef`)
- **Total de commits:** `18` (`6492702` em 14/12/2026 até `e42cdef` em 16/12/2026)
- **Branches adicionais:** nenhuma (`origin/main` apenas)
- **Tags / Releases:** nenhuma tag registrada
- **Autores nos metadados Git (`git shortlog -sn --all`):**
  - `17` commits: `João Pedro Neiva`
  - `1` commit: `João Pedro Neiva de Souza` (commit inicial `6492702`)
  - **Total de contribuidores externos no Git:** `0`

> Observação: ausência de outros autores no histórico Git **não comprova sozinha** titularidade exclusiva, pois não cobre concepção, especificações, revisões, projetos de referência da liga ou vínculos institucionais.

---

## 2. Conflito Jurídico Atual que Bloqueia a Publicação

O arquivo [LICENSE](../../LICENSE) na raiz do repositório privado declara textualmente:

```text
Copyright (c) 2026 João Pedro Neiva & LACOR. All Rights Reserved.
...
Unauthorized copying, modification, distribution, sublicensing, reverse
engineering, public display, or commercial use of any part of this repository,
via any medium, is strictly prohibited without prior express written permission
from the copyright holders.
```

Dois pontos impedem publicação imediata sem documento formal:
1. A licença atribui cotitularidade a **`João Pedro Neiva & LACOR`** — não foi encontrada autorização escrita da LACOR nem estatuto/instrumento que defina a proporção de direitos ou a autoridade de assinatura.
2. O próprio texto proíbe **`public display`** sem autorização prévia e expressa por escrito dos titulares.

---

## 3. Enquadramento na Legislação Brasileira (Lei nº 9.609/1998)

Esta seção é apenas registro técnico de pontos para análise por advogado brasileiro — **não constitui parecer jurídico**:

- **Art. 2º, §3º:** a proteção ao programa de computador independe de registro; ainda assim, um registro futuro no INPI pode reforçar a evidência de autoria/data após estabilização e definição de titularidade.
- **Art. 4º:** a titularidade depende da natureza do vínculo (emprego, prestação de serviços, bolsa, pesquisa acadêmica ou atividade voluntária em liga estudantil). É necessário verificar estatuto da LACOR, regulamentos da instituição de ensino vinculada (se aplicável), termos de projetos (ex.: MNR 2026, PROJETO_BRACO_LACOR) e acordos entre os participantes.
- **Art. 6º:** prevê hipóteses legais que não configuram ofensa ao direito do titular (como interoperabilidade e exceções legais inderrogáveis). Por isso, a minuta em `PRIVATE-LICENSE-DRAFT.md` preserva essas exceções expressamente.

---

## 4. Proveniência de Materiais e Contexto da LACOR

| Ativo / Bloco | Origem Observada | Situação de Titularidade |
| --- | --- | --- |
| Código-fonte dos 7 workspaces | 18 commits no Git pelo usuário (`João Pedro Neiva`) | **Pendente** verificação de vínculo/cotitularidade com LACOR e eventual instituição |
| Uso do nome e identidade `LACOR` | Referenciado no nome do produto, `LICENSE` e `docs/01` | **BLOQUEADO** — sem autorização escrita da diretoria/representante legal da liga |
| Conceitos inspirados em projetos da liga (`MNR 2026`, `PROJETO_BRACO_LACOR`) | Mencionados em `docs/01` e presets | **Pendente** verificação de contribuições de outros ligantes/equipes |
| Bibliotecas runtime (`MIT`, `Apache-2.0`, `ISC`) | Registro npm (`package-lock.json`) | Titularidade pertence aos respectivos autores open source |
| Imagens/screenshots locais de QA (`scratch/*.png`) | Geradas durante auditoria Playwright do protótipo | Em quarentena até autorização de `public display` e marca |
| Referências a hardware de terceiros (`Arduino`, `Heltec`, `SHT31`, `RoboCore`) | Nomes descritivos técnicos em código/presets | Marcas pertencem aos respectivos fabricantes |

---

## 5. Decisão Recomendada

Não presumir titularidade exclusiva nem autoridade de licenciamento. **Manter o repositório privado e bloquear a criação/publicação de `Lab_LACOR-Modder3D-Public`** até o preenchimento e assinatura de todos os itens de [LACOR_AUTHORIZATION_CHECKLIST.md](./LACOR_AUTHORIZATION_CHECKLIST.md).
