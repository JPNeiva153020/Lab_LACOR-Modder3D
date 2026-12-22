# Masterplan de Engenharia e Produto — Lab LACOR Modder3D (Do Protótipo ao Produto Final)

**Versão do documento:** 1.0 (Especificação Canônica Completa)  
**Data de referência:** 20/12/2026  
**Baseline técnica verificada:** Branch `main`, commit `697b885` (`JPNeiva153020/Lab_LACOR-Modder3D`)  
**Status da plataforma:** Protótipo Funcional **v0.1 + Ondas 1–3 concluídas** → Transição planejada para **Beta → V1.0 Comercial → V2.0 Escala**  
**Política de licenciamento:** Proprietário (*All Rights Reserved*) — Política estrita **Zero GPL/LGPL/AGPL** no bundle cliente  
**Política comercial deste documento:** Arquitetura de planos, licenças, convites e assinaturas **sem definição de preços** (valores permanecem *a definir* pela gestão)

---

## 1. Visão Executiva e Propósito Estratégico

O **Lab LACOR Modder3D** nasce para resolver uma lacuna estrutural no ensino e nas competições de robótica: hoje, equipes universitárias, escolas e competidores precisam alternar entre quatro ferramentas desconectadas — um simulador de circuitos 2D sem CAD nem física, um modelador 3D sem eletrônica nem pinagem, uma IDE de firmware sem acoplamento mecânico e uma arena de robótica onde os robôs são "caixas pretas" sem bateria, ponte H, resistência de material ou centro de massa real.

O objetivo deste Masterplan é transformar o protótipo funcional já existente em um **produto completo, confiável, visualmente indistinguível de uma ferramenta profissional de engenharia** (nível Onshape / Fusion / KiCad / Linear), capaz de operar em computadores modestos de laboratório (`4–8 GB RAM`, GPU integrada) e atender simultaneamente:

1. **Liga Acadêmica de Computação e Robótica (LACOR):** treinamentos práticos, projetos de extensão, validação pré-bancada de hardware e competições nacionais, com acesso via **Passe Semestral LACOR** vinculado a e-mail pessoal (sem dependência de sistemas universitários).
2. **Modalidades Competitivas Oficiais:**
   - **Terrestres e IoT:** Seguidor de Linha Pro, Mini-Sumô / Sumô, OBR Resgate, MNR / Cadeia de Frio (IoT/LoRa/I²C) e Arena FTC Modular.
   - **Manipuladores e Cinemática:** Braços robóticos multi-junta (`PROJETO_BRACO_LACOR`), controle de servos, garras e cinemática direta/inversa (FK/IK).
   - **Sistemas Aéreos (VANTs):** Mini-Drones educacionais com dinâmica 6-DOF, PID de atitude, empuxo/peso (TWR) e queda de tensão de bateria.
   - **Combate Leve:** Fairyweight (`150 g`) e Antweight (`454 g`), com cálculo de energia cinética rotacional, impacto estrutural, escoamento e fratura de materiais.
3. **Liberdade Criativa Real (User-Generated Content — UGC):** os usuários não ficam restritos a presets prontos; eles podem **criar seus próprios componentes** (`.glb`, pinos, manifestos e comportamento em sandbox) e **projetar suas próprias pistas, obstáculos e arenas**.

> **Princípio inegociável de segurança e engenharia:** nenhuma simulação digital substitui testes físicos, medição com instrumentos reais (multímetro, osciloscópio, fonte simétrica) ou homologação física em hardware. A plataforma reduz erros destrutivos, acelera a aprendizagem e antecipa falhas antes da energização e da fabricação.

---

## 2. Linha de Base Verificada (Protótipo Atual — Commit `697b885`)

Toda decisão deste plano parte exclusivamente de fatos verificados no repositório em **20/12/2026**, separando o que já funciona do que ainda precisa ser construído:

| Dimensão | Estado Real Verificado (`main` @ `697b885`) | Evidência / Limitação Atual |
| --- | --- | --- |
| **Monorepo** | **7 workspaces** npm (`apps/web` + 6 pacotes `packages/*`) | Build Vite limpo (~6,6 s); `typecheck` 0 erros nos 7 workspaces |
| **Testes Automatizados** | **7 suítes, 55/55 testes passando** (`vitest`) | Cobre catálogo, ERC, `avr8js`, `manifold-3d`, `assembly`, `physics-arena` e Golden Projects |
| **CI/CD no GitHub** | GitHub Actions (`CI`) **verde** em `ubuntu-latest` | Runs `50689179637` (`success`, 36 s) e `50690368321` (`success`, 40 s) |
| **Segurança Remota** | Secret Scanning, Push Protection, Dependabot e PVR habilitados | Branch `main` protegida contra *force-push* e exclusão; Actions em modo `read` |
| **Licenças & DLP** | **32 deps runtime** (28 MIT, 3 Apache-2.0, 1 ISC); **285 no lockfile** | Zero GPL/LGPL/AGPL em runtime e dev; SBOM CycloneDX 1.5 gerado; `0` segredos no histórico |
| **Vulnerabilidades npm** | **7 alertas Dependabot** (PRs abertos para `zod` e `vitest`) | `zod@3.24.2` High (runtime) e `vitest@3.2.7`/`tinypool` (dev-only) — **prioridade da Onda 4A** |
| **Catálogo de Hardware** | **21 componentes detalhados** procedurais (TS) | Faltam peças mecânicas padronizadas, mais MCUs, pontes H modernas e malhas `.glb` PBR |
| **Bancada Eletrônica** | Dual `2D ↔ 3D`, protoboard 400 pts, ERC, Multi-MCU | `avrAssembler` cobre apenas subset Arduino C++; falta compilação real `arduino-cli` e ESP32 |
| **CAD 3D & Montagem** | `manifold-3d` WASM, Code-CAD, DFM, DXF/SVG, STL, BOM, Assembly 3D | Ainda sem Undo/Redo unificado, medição/trena 3D e seleção por clique direto em malha no CAD |
| **ECAD ↔ MCAD** | Reposicionamento 3D livre com `TransformControls` (`G`/`R`) | Preserva pinos/fios da Bancada Eletrônica e compila Montagem → `Rapier3D` |
| **Backend & Contas** | **Não implementado** (100% cliente/localStorage) | Faltam API, banco, login, convites semestrais LACOR, entitlements e `.lacorproj.json` v2 |
| **Identidade & UI** | Interface escura funcional com aparência de protótipo | Falta Design System único, onboarding, gerenciador de projetos e assets `.glb` fotorrealistas |
| **Governança Jurídica** | `LICENSE` declara cotitularidade `João Pedro Neiva & LACOR` | Pendente formalização dos 6 itens de `LACOR_AUTHORIZATION_CHECKLIST.md` |

---

## 3. Os Quatro Eixos Estratégicos de Evolução

A transformação de protótipo em produto final é organizada em quatro eixos interdependentes que avançam de forma sincronizada ao longo das Ondas 4 a 9:

| Eixo | Nome Estratégico | Dor Atual que Resolve | Resultado Esperado no Produto Final |
| --- | --- | --- | --- |
| **Eixo A** | **Design System, UX Pro & Manipulação Direta** | Visual com excesso de cores/bordas ("cara de IA"), dependência de inputs numéricos e falta de Undo/Redo global | Interface industrial coesa, ≥82% de canvas, paleta neutra com cor de destaque única, clique direto 3D, Undo/Redo unificado, Command Palette e trena 3D |
| **Eixo B** | **Salto de Realismo 3D PBR & Pipeline `.glb`** | Componentes compostos por primitivas básicas lisas sem textura real de FR4, estanho, alumínio ou borracha | Biblioteca modular `.glb` com LODs, Meshopt/KTX2, PBR calibrado, HDRI de estúdio, sombras de contato e conectores físicos Dupont/JST/XT60 |
| **Eixo C** | **Backend, Compilação Real, Persistência & Governança** | Ausência de servidor, subset limitado de C++, autosave frágil, falta de login/convites e dependências antigas | Arquivo único `.lacorproj.json` v2, API Fastify + PostgreSQL + R2, compilação real Docker (`arduino-cli`/`QEMU`), `ngspice-wasm`, Passe LACOR e `BillingAdapter` |
| **Eixo D** | **Física Multi-Modalidade, Catálogo Expandido & UGC** | Cobertura limitada a cenários terrestres básicos e 21 peças fixas | 80→150+ peças, 4 modalidades completas (Terrestre/OBR/MNR/FTC, Braços FK/IK, Drones 6-DOF, Combate 150g/454g), Editor de Peças Customizadas e Editor de Arenas |

---

## 4. Visão da Trajetória de Releases (`v0.1 → V2.0`)

```mermaid
flowchart LR
    V01["v0.1 (Atual - 697b885)\nPrototipo + Ondas 1-3"] --> W4["Onda 4 (v0.5 - Fundacao Pro)\nDesign System, Undo/Redo, .lacorproj v2, Deps"]
    W4 --> W5["Onda 5 (v0.7 - Realismo 3D)\nPipeline GLB PBR, 50+ Pecas, Trena 3D"]
    W5 --> W6["Onda 6 (v0.9 - Beta Integrado)\nBackend API, Auth, Passe LACOR, arduino-cli"]
    W6 --> W7["Onda 7 (V1.0 - Produto Oficial)\n80+ Pecas, Braco FK/IK, OBR, UGC v1, BillingAdapter"]
    W7 --> W8["Onda 8 (V1.5 - Aereo e Combate)\nDrones 6-DOF, Combate 150g/454g, QEMU ESP32"]
    W8 --> W9["Onda 9 (V2.0 - Escala Ecossistema)\n150+ Pecas, ngspice-wasm, Multi-Tenant, Turmas"]
```

---

## 5. Princípios de Engenharia Não Negociáveis

1. **Fonte Única de Verdade Elétrica vs. Liberdade Mecânica 3D:** a aba *Eletrônica* controla pinos, polaridade, netlist e firmware; as abas *CAD 3D* e *Montagem 3D* controlam livremente posição e orientação tridimensional (`X/Y/Z`, `RX/RY/RZ`) sem jamais alterar uma conexão elétrica.
2. **Zero GPL/LGPL/AGPL no Cliente:** ferramentas copyleft essenciais (`arduino-cli`, `QEMU Espressif`) executam exclusivamente em containers Docker efêmeros isolados via API, nunca embutidas ou linkadas ao bundle entregue ao navegador.
3. **Desempenho em Hardware Modesto Primeiro:** todo novo efeito 3D, textura ou worker deve respeitar o orçamento para notebooks de `4–8 GB RAM` com GPU integrada (render *on-demand* com `0%` GPU em repouso, Web Workers isolados e zero vazamento WASM/WebGL).
4. **Segurança no Backend por Padrão:** chaves de IA, validações de plano/entitlement, limites de cota e isolamento multi-tenant pertencem exclusivamente ao servidor — jamais à confiança no cliente.
5. **Verificação Objetiva antes de Declarar Conclusão:** nenhuma funcionalidade entra na `main` sem passar pelos gates automatizados de código, física, licença, DLP e **auditoria visual perceptual documentada** (Capítulo 09).
6. **Transparência de Estado:** funcionalidades demonstráveis, funcionalidades planejadas e hipóteses técnicas ainda não validadas devem ser sempre diferenciadas explicitamente.

---

## 6. Guia de Navegação do Masterplan

| Capítulo | Arquivo | Foco Técnico |
| --- | --- | --- |
| **00** | `00-INDICE-E-VISAO-EXECUTIVA.md` | Visão executiva, linha de base verificada (`697b885`), eixos estratégicos e princípios |
| **01** | `01-ESCOPO-PRODUTO-E-JORNADA-ECAD-MCAD.md` | Matriz de escopo (`v0.1 → V2.0`), contrato ECAD↔MCAD, formato `.lacorproj.json` v2 e fluxos UGC |
| **02** | `02-DESIGN-SYSTEM-UX-PRO-E-REALISMO-3D.md` | Eixos A e B: Design System industrial, UX de precisão e pipeline `.glb` PBR realista |
| **03** | `03-STACK-IDEAL-E-ARQUITETURA-COMPLETA.md` | Stack final, diagramas de arquitetura, monorepo alvo, APIs e topologia híbrida custo-eficiente |
| **04** | `04-BACKEND-AUTH-CONVITES-LICENCAS-E-ASSINATURAS.md` | Modelo de dados ER, RBAC, Passe Semestral LACOR, `BillingAdapter` (sem preços), LGPD e PI |
| **05** | `05-EXPANSAO-CATALOGO-ELETRONICA-E-FIRMWARE.md` | Expansão 21→80→150+ peças, ERC v2, `arduino-cli`, `QEMU`, `MicroPython`, `ngspice` e Editor UGC |
| **06** | `06-MOTOR-FISICA-COMPETICOES-E-DIDATICA.md` | Física `Rapier3D` v2 para as 4 modalidades (Terrestre/OBR/MNR/FTC, Braços, Drones, Combate) e Editor de Arenas |
| **07** | `07-HISTORIAS-DE-USUARIO-E-CASOS-DE-USO.md` | 6 personas, 24 Histórias de Usuário com critérios Gherkin e 10 Casos de Uso completos |
| **08** | `08-REQUISITOS-FUNCIONAIS-E-NAO-FUNCIONAIS.md` | 65 Requisitos Funcionais (`RF-001..065`) e 36 Não Funcionais (`RNF-001..036`) com SLAs |
| **09** | `09-PROTOCOLO-CONFERENCIA-VISUAL-E-QUALIDADE-IA.md` | Protocolo completo de inspeção visual, scorecard de 100 pontos, anti-padrões e harness para IAs |
| **10** | `10-PLANO-DE-ACAO-POR-ONDAS-RISCOS-E-KPIS.md` | Roadmap executável (Ondas 4–9), matriz de riscos, KPIs e critérios de início da Onda 4A |
| **11** | `11-STATUS-ONDA-4-E-MELHORIAS-SUGERIDAS.md` | O que da Onda 4 está feito, o que falta e melhorias sugeridas |

---

## 7. Como Gerar a Edição Consolidada e Exportar PDF / DOCX

O arquivo consolidado único `docs/masterplan/MASTERPLAN-PRODUTO-FINAL-COMPLETO.md` é gerado automaticamente pelo script determinístico `scripts/build-masterplan.mjs`:

```bash
# Regerar o documento consolidado e validar o volume mínimo
npm run build:masterplan

# Exemplo opcional de conversão para PDF ou DOCX (requer Pandoc instalado localmente)
pandoc docs/masterplan/MASTERPLAN-PRODUTO-FINAL-COMPLETO.md -o masterplan-lacor.docx --toc
pandoc docs/masterplan/MASTERPLAN-PRODUTO-FINAL-COMPLETO.md -o masterplan-lacor.pdf --toc --pdf-engine=xelatex
```

*(A conversão externa para PDF/DOCX é opcional; os arquivos Markdown + Mermaid são a fonte canônica versionada no Git.)*
