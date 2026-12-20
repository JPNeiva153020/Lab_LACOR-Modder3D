# Lab LACOR Modder3D — Masterplan Completo do Protótipo ao Produto Final (Edição Consolidada)

> **Documento consolidado automaticamente** por `scripts/build-masterplan.mjs` a partir dos 11 capítulos modulares em `docs/masterplan/`.  
> **Baseline verificada:** `main` @ `697b885` · **Política:** Proprietário (*All Rights Reserved*), Zero GPL/LGPL/AGPL no cliente · **Assinaturas:** arquitetura sem valores/preços definidos.  
> **Métricas reais desta edição:** **19,696 palavras** · **1,612 linhas** · **369 linhas de tabela** · **7 diagramas Mermaid** · **~80 páginas A4 estimadas** (com tabelas e diagramas renderizados).

## Sumário Consolidado

1. **Masterplan de Engenharia e Produto — Lab LACOR Modder3D (Do Protótipo ao Produto Final)** — `00-INDICE-E-VISAO-EXECUTIVA.md` *(1,678 palavras, 121 linhas)*
2. **01 — Escopo do Produto Final, Contrato ECAD ↔ MCAD e Liberdade Criativa (UGC)** — `01-ESCOPO-PRODUTO-E-JORNADA-ECAD-MCAD.md` *(1,963 palavras, 172 linhas)*
3. **02 — Design System Profissional (Eixo A) e Realismo 3D PBR (Eixo B)** — `02-DESIGN-SYSTEM-UX-PRO-E-REALISMO-3D.md` *(1,724 palavras, 114 linhas)*
4. **03 — Stack Ideal e Arquitetura Completa (Local → Nuvem Híbrida)** — `03-STACK-IDEAL-E-ARQUITETURA-COMPLETA.md` *(1,653 palavras, 187 linhas)*
5. **04 — Backend, Autenticação, Convites LACOR, Licenças, Assinaturas e Governança** — `04-BACKEND-AUTH-CONVITES-LICENCAS-E-ASSINATURAS.md` *(1,775 palavras, 257 linhas)*
6. **05 — Expansão do Catálogo, Motor ERC v2, Firmware Real e Editor UGC** — `05-EXPANSAO-CATALOGO-ELETRONICA-E-FIRMWARE.md` *(1,472 palavras, 113 linhas)*
7. **06 — Motor de Física Multi-Modalidade, Competições e Editor de Arenas** — `06-MOTOR-FISICA-COMPETICOES-E-DIDATICA.md` *(1,279 palavras, 100 linhas)*
8. **07 — Histórias de Usuário e Casos de Uso (Liberdade Criativa Completa)** — `07-HISTORIAS-DE-USUARIO-E-CASOS-DE-USO.md` *(2,417 palavras, 138 linhas)*
9. **08 — Requisitos Funcionais (`RF`) e Não Funcionais (`RNF`)** — `08-REQUISITOS-FUNCIONAIS-E-NAO-FUNCIONAIS.md` *(2,690 palavras, 172 linhas)*
10. **09 — Protocolo de Conferência Visual e Qualidade para IAs (Visual QA Harness)** — `09-PROTOCOLO-CONFERENCIA-VISUAL-E-QUALIDADE-IA.md` *(1,419 palavras, 116 linhas)*
11. **10 — Plano de Ação por Ondas (Ondas 4–9), Riscos e KPIs** — `10-PLANO-DE-ACAO-POR-ONDAS-RISCOS-E-KPIS.md` *(1,626 palavras, 122 linhas)*

---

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

---

# 01 — Escopo do Produto Final, Contrato ECAD ↔ MCAD e Liberdade Criativa (UGC)

Este capítulo define com precisão o que entra em cada fase do produto, o contrato técnico entre os quatro estúdios da plataforma, o formato unificado de arquivo `.lacorproj.json` v2 e a arquitetura de liberdade criativa para componentes e arenas personalizados.

---

## 1. Matriz de Escopo por Versão (`v0.1 → V2.0`)

Para evitar crescimento desordenado (*scope creep*), toda funcionalidade é alocada a uma versão concreta e possui fronteira explícita de exclusão:

| Domínio | v0.1 Atual (`697b885`) | V1.0 Oficial (Produto Utilizável) | V2.0 Escala (Ecossistema Completo) | Fora de Escopo (Não Prometer) |
| --- | --- | --- | --- | --- |
| **Bancada Eletrônica** | 2D/3D, protoboard 400 pts, ERC 10 regras, multi-MCU básico | 80+ peças, `.glb` PBR, ERC v2 (22 regras), Undo/Redo global, multímetro virtual | 150+ peças, osciloscópio `ngspice-wasm`, simulação de ruído térmico/EMI simplificado | Autorouter profissional de PCB 6+ camadas (papel do KiCad/Altium) |
| **Firmware & Linguagens** | Subset Arduino C++ em `avr8js` + Blockly inicial | Compilação real `arduino-cli` (Docker) + bibliotecas oficiais + Blockly→C++ limpo | `QEMU` ESP32/Heltec V3 + `MicroPython WASM` + depuração passo a passo (*breakpoints*) | Emulação de SoCs Linux pesados (ex.: Raspberry Pi 4/5 completo) |
| **CAD 3D Dual** | `manifold-3d` CSG, Code-CAD, Sketch 2D, STL import/export, DXF/SVG, DFM | Gizmos completos em sólidos, seleção direta 3D, trena/paquímetro 3D, árvore reordenável, `chamfer`/`fillet` 3D robusto | Histórico paramétrico com *constraints* 2D avançadas, export STEP/3MF e bibliotecas comunitárias | Modelagem orgânica de escultura artística (papel do Blender) |
| **ECAD ↔ MCAD** | Posição 3D livre da bancada no CAD com gizmo (`G`/`R`) e arcos de chicote | Encapsulamento automático por placa, gestão de chicotes com comprimento real e checagem de interferência cabo-peça | Simulação de dobra/alcance máximo de cabo em juntas móveis de braço robótico | Roteamento mecânico de cabos por elementos finitos (FEA) |
| **Montagem 3D** | `fixed`, `revolute_motor`, `revolute_servo`, `thruster_prop`, CoM, Gabarito, TWR | Juntas prismáticas, engrenagens acopladas, limites angulares, vista explodida animada e árvore hierárquica de submontagens | Detecção contínua de colisão em varredura articular e verificação automática de montagem para aula | Análise estrutural FEA/CFD certificada para engenharia industrial |
| **Física & Competições** | Seguidor de Linha, Rampa, Mini-Sumô, FTC Modular + compilador `Assembly → Rapier3D` | OBR Resgate, MNR/IoT (LoRa/I²C), Braços Robóticos FK/IK, Mini-Sumô/Sumô 1–3 kg, Editor de Arenas v1 | Drones 6-DOF completos (PID atitude/vento) e Combate Leve (Fairyweight 150g / Antweight 454g) | Certificação aeroespacial, balística real ou certificação de segurança industrial |
| **UGC (Liberdade Total)** | Edição apenas via código JS no Code-CAD e importação STL | **Editor de Componentes Customizados v1** + **Editor de Arenas e Pistas v1** | Marketplace moderado interno da liga/comunidade + pacotes exportáveis assinados | Execução arbitrária de binários nativos não sandboxes no servidor |
| **Backend & Contas** | Local (`localStorage` + exportação isolada) | API Fastify, PostgreSQL, R2/S3, login, **Passe Semestral LACOR**, `BillingAdapter` (sem preço) | Multi-tenant institucional, turmas/avaliação opcional, SSO futuro e telemetria agregada | Venda de dados pessoais ou dependência de e-mail universitário obrigatório |

---

## 2. O Contrato Arquitetural ECAD ↔ MCAD (Liberdade Mecânica com Rigor Elétrico)

Um dos maiores diferenciais definidos para o produto é permitir ao usuário **prototipar livremente a forma física de um robô ou braço articulado sem quebrar a lógica elétrica que já foi testada na bancada**.

### 2.1 Separação de Responsabilidades entre Estúdios

| Propriedade | Estúdio Eletrônica (ECAD) | Estúdio CAD 3D (MCAD) | Estúdio Montagem 3D (Assembly) | Estúdio Arena 3D (Física) |
| --- | :---: | :---: | :---: | :---: |
| Pinos, polaridade, tensão e *netlist* | **Dono (leitura/escrita)** | Somente leitura | Somente leitura | Somente leitura |
| Código-fonte / blocos por controlador | **Dono (leitura/escrita)** | Somente leitura | Somente leitura | Executa em tempo real |
| Regras ERC e corrente | **Dono (avaliação)** | Exibe badges de alerta | Exibe badges de alerta | Injeta falhas/sag |
| Posição 2D lógica de bancada `(X, Z)` | **Dono** | Não modifica | Não modifica | Não modifica |
| Posição e rotação 3D física `(X,Y,Z,RX,RY,RZ)` | Não modifica | **Dono (pose livre)** | **Dono (juntas/mates)** | Lida pelo compilador físico |
| Sólidos CSG / Code-CAD / Materiais | Não edita | **Dono** | Instancia sólidos | Usa massa/CoM/colisor |
| Cenário, atrito, iluminação e pontuação | Não edita | Não edita | Gabarito dimensional | **Dono** |

### 2.2 Regras Inegociáveis do Contrato

1. **Imutabilidade Elétrica Downstream:** mover um servo MG995 em `CAD 3D` de `Y = 3,5 mm` para `Y = 85 mm` e rotacioná-lo `RX = 90°` **nunca** remove fios, **nunca** troca pinos (`SIG`, `VCC`, `GND`) e **nunca** invalida a *netlist* da aba *Eletrônica*.
2. **Continuidade Visual e Comprimento de Chicote:** ao reposicionar peças eletrônicas no 3D, a plataforma renderiza automaticamente chicotes curvos entre pares conectados. Na V1.0, o sistema calcula o **comprimento mínimo estimado de fio (mm)** e emite alerta educativo se o jumper padrão (ex.: `100 mm` ou `200 mm`) for curto demais para alcançar o pino na posição mecânica real.
3. **Atualização Bidirecional Segura:** se o usuário voltar à aba *Eletrônica* e **adicionar** um novo sensor ou **excluir** um LED, o mapa `workbenchPartPoses` adiciona automaticamente apenas a pose inicial do novo componente e limpa a pose do componente excluído, **preservando intactas as posições 3D já ajustadas de todas as outras peças**.
4. **Rastreabilidade de Folgas e Furação:** cada peça eletrônica carrega `mountHolesMm` e `keepoutBoxMm` no manifesto; no CAD 3D, o usuário pode gerar recortes de parafuso/janela USB com folga configurável (`0,2 mm` FDM preciso, `0,3 mm` padrão, `0,5 mm` MDF/laser).

---

## 3. Formato Unificado de Projeto (`.lacorproj.json` v2)

No protótipo v0.1, o estado ainda é dividido entre `useLabStore`, `useCadStore` e `useAssemblyStore`. No produto final, um **único documento validado por Zod** (schema versionado com migração automática) encapsula todo o projeto, viabilizando salvamento em nuvem, histórico de versões, duplicação, exportação offline e envio para competições.

```json
{
  "schemaVersion": "2.0",
  "projectId": "prj_01JEXAMPLE000000000000",
  "metadata": {
    "name": "Braco LACOR 4-DOF v2",
    "description": "Manipulador articulado com garra e controlador dedicado",
    "category": "robotic_arm",
    "tags": ["braco", "servo", "cinematica", "lacor"],
    "authorId": "usr_01JEXAMPLE",
    "createdAt": "2026-12-20T20:00:00Z",
    "updatedAt": "2026-12-20T20:30:00Z",
    "appVersion": "1.0.0"
  },
  "electronics": {
    "parts": [],
    "wires": [],
    "ercOverrides": [],
    "firmwaresByMcuId": {}
  },
  "cad": {
    "documents": [
      {
        "id": "cad_base",
        "name": "Base Giratoria",
        "mode": "visual",
        "materialId": "petg",
        "wallMm": 2.4,
        "infillPct": 30,
        "features": [],
        "codeSource": "",
        "paramOverrides": {}
      }
    ],
    "activeDocumentId": "cad_base",
    "workbenchPoses3D": {
      "s1": {
        "positionMm": [0, 62, -14],
        "rotationDeg": [90, 0, 0],
        "linkedCadDocId": "cad_base"
      }
    }
  },
  "assembly": {
    "activeAssemblyId": "asm_main",
    "gaugeId": "none",
    "subAssemblies": [],
    "parts": [],
    "mates": []
  },
  "arena": {
    "activeArenaId": "arena_lab_bench",
    "customArenaRefs": [],
    "physicsOverrides": {
      "gravityMs2": 9.81,
      "ambientLightNoisePct": 5,
      "floorMaterial": "mdf_matte"
    }
  },
  "assets": {
    "embeddedCustomComponents": [],
    "externalAssetHashes": {}
  },
  "thumbnailSha256": null
}
```

### Garantias de Compatibilidade e Migração

- **Leitura retroativa:** projetos `.lacorproj.json` `v1.0` e `.assembly.json` `v1.0` são automaticamente convertidos em memória por funções puras `migrateV1ToV2()` com cobertura de testes Golden.
- **Armazenamento eficiente de binários:** arquivos pesados (`.glb`, `.stl` importado, texturas customizadas) **não** são salvos como base64 gigante dentro do JSON; ficam em *Object Storage* (R2/S3 na nuvem ou IndexedDB localmente) referenciados por hash SHA-256 (`content-addressed storage`), evitando duplicação e garantindo deduplicação instantânea.
- **Limites de proteção:** validação estrita Zod v4 (após upgrade da Onda 4A) com teto máximo de tamanho de payload (`10 MB` JSON, `1.000` peças por projeto, `5.000` vértices/nós na árvore CSG) para prevenir ataques de exaustão de memória (DoS).

---

## 4. Arquitetura de Liberdade Criativa (UGC)

Para que o usuário possa **criar e modelar literalmente o que desejar** dentro das fronteiras físicas e computacionais do navegador, o produto final consolida dois editores de conteúdo gerado pelo usuário (UGC) como cidadãos de primeira classe:

### 4.1 Editor de Componentes Customizados (`Component Forge`)

Permite cadastrar um sensor, atuador, placa ou peça mecânica inexistente no catálogo oficial sem depender de release da equipe da plataforma:

1. **Identidade e Dimensões:** nome, categoria, SKU opcional, massa (`g`), envelope físico (`L × A × P mm`) e preço/link didático opcional (apenas referência pessoal do usuário).
2. **Modelo 3D ou Paramétrico:** upload de `.glb` (com validação automática de triângulos, tamanho e orientação `Y-up`, base `Y = 0`) ou geração de caixa/PCB paramétrica com serigrafia customizada.
3. **Mapeamento Visual de Pinos e Furação:** o usuário clica diretamente sobre a malha 3D para posicionar `pin_*` (definindo tipo `POWER`, `GND`, `DIGITAL`, `ANALOG`, `PWM`, `I2C`, `SPI`, `UART`, tensão nominal e corrente máxima) e `mount_hole_*` (diâmetro M2/M2.5/M3/M4).
4. **Comportamento Simulado em Sandbox (opcional):** script TypeScript/JS limitado rodando em Web Worker sem acesso a DOM/rede (`onTick(ctx)`, `readPin()`, `writePin()`, `emitTelemetry()`), permitindo modelar, por exemplo, um sensor de cor RGB específico, um driver brushless ou um módulo RFID.
5. **Publicação Controlada:** salvo como `private` (somente do usuário), `workspace` (equipe/LACOR) ou exportado como pacote `.lacorpart.zip` assinável com hash de integridade.

### 4.2 Editor de Arenas, Pistas e Desafios (`Arena Studio Builder`)

Permite montar cenários de treino fiéis às regras reais de qualquer campeonato ou aula:

1. **Superfície e Dimensões:** escolha livre de largura × comprimento, textura PBR (lona fosca, MDF, EVA, lixa, policarbonato, grama sintética) e coeficiente de atrito estático/dinâmico ($\mu_s, \mu_k$).
2. **Traçado de Linha (Curvas Bézier):** desenho interativo de linhas pretas/brancas/coloridas com largura ajustável, cruzamentos, ângulos de `90°`, curvas de raio mínimo, *gaps* (falhas na linha) e marcadores verdes de interseção (padrão OBR).
3. **Geometria 3D e Obstáculos:** inserção de rampas com ângulo configurável, lombadas, gangorras, paredes, blocos móveis (massa configurável em gramas), zonas de resgate elevadas, vítimas (esferas/cubos) e caixas de combate fechadas.
4. **Zonas de Gatilho e Regras de Pontuação:** áreas invisíveis (`TriggerVolume`) que contabilizam tempo de volta, saída de área, queda na rampa, empurrão fora do dohyo, bola encaçapada ou conclusão de missão.
5. **Condições Ambientais:** controle de iluminação ambiente (`lux`), reflexo especular da pista, gravidade (permite demonstrações didáticas Lua/Marte!), vento direcional (para drones 6-DOF) e descalibração/ruído por sensor.

---

## 5. Experiência Integrada de Ponta a Ponta

O fluxo canônico do produto final reduz a fricção para zero entre a ideia e o teste validado:

1. **Hub de Projetos (`Home`):** abrir projeto existente, iniciar a partir de template limpo (**Seguidor**, **Sumô**, **OBR**, **MNR IoT**, **Braço 4-DOF**, **Drone Quad**, **Antweight**) ou criar **Projeto em Branco**.
2. **Prototipar Eletrônica:** montar circuito, rodar ERC preventivo, testar firmware real (`avr8js` / `arduino-cli` / `QEMU`) e validar saídas no Serial Monitor / Multímetro.
3. **Modelar Mecânica:** construir suportes, chassis e braços em CAD visual/Code-CAD, importar a Bancada Eletrônica com `🔒 Pinos/Fios travados` e ajustar posições reais no espaço 3D usando gizmos (`G`/`R`) e trena (`M`).
4. **Montar e Inspecionar:** acoplar juntas móveis (`revolute`, `prismatic`, `thruster`), conferir colisões, gabarito oficial, centro de massa composto e alcance de cabos.
5. **Simular na Arena:** clicar em **Compilar → Arena 3D**, rodar o mesmo firmware acoplado à física `Rapier3D`, inspecionar gráficos de corrente/torque/tensão/estresse e exportar telemetria CSV ou replay.
6. **Fabricar com Segurança:** gerar pacote único de fabricação (`STL watertight` + `DXF/SVG` com *kerf* e *nesting* + `BOM` consolidada + `Checklist Pré-Energização`).

---

## 6. Escopo de Extensões Opcionais Futuras (Pós-V1.0 Core)

Embora o núcleo de liberdade criativa esteja centrado no **Editor de Componentes** e no **Editor de Arenas**, a arquitetura deste Masterplan já deixa pontos de extensão limpos (`ports & adapters`) para duas evoluções futuras sem refatoração:

- **Turmas & Biblioteca Compartilhada (Educação):** professor ou liderança da LACOR publica um template de desafio (ex.: "Pista OBR Nível 2 com obstáculo") e recebe entregas read-only com execução automática de testes de rubrica.
- **Copiloto de IA Assistivo (Socrático e Seguro):** proxy exclusivamente no backend (`AIProxy` com cotas e chaves ocultas) capaz de explicar alertas ERC, sugerir código Code-CAD estruturado (validado por schema Zod) e auxiliar depuração de firmware **sem nunca aplicar alterações destrutivas sem confirmação explícita do usuário**.

---

# 02 — Design System Profissional (Eixo A) e Realismo 3D PBR (Eixo B)

Este capítulo define exatamente como o **Lab LACOR Modder3D** deixa para trás a aparência de "protótipo escuro gerado por IA" e passa a apresentar o acabamento, clareza e ergonomia de uma ferramenta industrial de referência (inspiração conceitual em Onshape, KiCad 8, Fusion e Linear, com identidade própria).

---

## 1. Diagnóstico Visual do Protótipo v0.1

A inspeção crítica das capturas do protótipo revelou **6 defeitos típicos de UI gerada rapidamente**:

1. **Inflação de cores de destaque:** botões e cards alternam simultaneamente entre azul (`#38bdf8`), laranja (`#f97316`), verde (`#22c55e`), amarelo (`#facc15`) e vermelho (`#ef4444`) para funções comuns, destruindo a hierarquia semântica — quando tudo brilha, nada chama atenção.
2. **Excesso de bordas em caixas aninhadas (*box soup*):** painéis dentro de cards dentro de seções, todos com `border-[#262c36]`, criando ruído visual e consumindo espaço horizontal em monitores de `1366×768`.
3. **Densidade tipográfica descalibrada:** rótulos em `9px–10px` misturados com monospace em títulos e prosa, prejudicando leitura em projetor de sala de aula.
4. **Área útil de viewport comprimida:** com duas barras laterais fixas (`~280px` + `~348px`), o canvas 3D perde protagonismo em notebooks `1280px–1366px`.
5. **Dependência excessiva de controles indiretos:** algumas edições exigem digitar coordenadas em `<input type="number">` em vez de clicar, arrastar, alinhar ou medir diretamente no espaço 3D.
6. **Materiais 3D procedurais uniformes:** caixas e cilindros lisos sem chanfro real, sem *ambient occlusion*, sem trama de fibra de vidro FR4 nem textura de borracha/alumínio escovado.

---

## 2. Eixo A — Design System Industrial (`@lacor/ui`)

### 2.1 Paleta de Cores (Regra 90 / 8 / 2)

- **90% superfícies neutras frias** (reduz fadiga ocular em sessões longas de CAD/eletrônica);
- **8% tipografia e separadores sutis** (usando *elevação por tom de superfície* em vez de bordas em todo lugar);
- **2% cor de destaque primária única** (`Accent`) + cores semânticas **exclusivamente** para alertas reais de engenharia (ERC, colisão, DFM, fratura).

| Token Semântico | Tema Escuro (*CAD Studio*, padrão) | Tema Claro (*Laboratório / Projetor*) | Uso Permitido |
| --- | --- | --- | --- |
| `--surface-canvas` | `#0E1116` | `#F4F6F9` | Fundo do viewport 2D/3D (com gradiente radial sutil) |
| `--surface-panel` | `#151921` | `#FFFFFF` | Painéis laterais retráteis e drawer |
| `--surface-raised` | `#1C222D` | `#EEF1F5` | Controles ativos, hover de lista, popovers |
| `--surface-input` | `#10141B` | `#F8FAFC` | Campos numéricos e selects |
| `--border-subtle` | `rgba(255,255,255,0.08)` | `rgba(15,23,42,0.10)` | Apenas divisores estruturais maiores |
| `--text-primary` | `#E8EDF4` | `#0F172A` | Títulos, valores medidos e controles ativos |
| `--text-secondary` | `#94A3B8` | `#475569` | Rótulos, metadados e hints |
| `--text-muted` | `#64748B` | `#64748B` | Atalhos de teclado e texto desabilitado |
| `--accent-primary` | `#3B82F6` (ou cor aprovada da marca) | `#2563EB` | **Única** cor de ação primária, seleção e foco |
| `--status-ok` | `#10B981` | `#059669` | Somente aprovação de gabarito, CI, `Watertight OK` |
| `--status-warn` | `#F59E0B` | `#D97706` | Somente avisos ERC, TWR no limite, overhang moderado |
| `--status-danger` | `#EF4444` | `#DC2626` | Somente curto-circuito, colisão, ruptura ou reprovação |

*(Nota: a cor final de marca institucional será ajustada apenas após a formalização visual descrita em `LACOR_AUTHORIZATION_CHECKLIST.md`.)*

### 2.2 Tipografia e Escala de Espaçamento

- **Fonte de Interface:** `Inter` (variável, auto-hospedada via `.woff2` `SIL OFL 1.1` para uso offline sem CDN externa).
- **Fonte Técnica / Dados / Código:** `JetBrains Mono` (`SIL OFL 1.1`), obrigatoriamente com `font-variant-numeric: tabular-nums` em **todos** os contadores de massa, tensão, corrente, coordenadas e telemetria para evitar "tremor" visual durante simulações 60 Hz.
- **Piso de legibilidade:** mínimo absoluto de **`11px`** para metadados/badges e **`12px–13px`** para controles interativos (eliminando `9px–10px` ilegíveis em projetor).
- **Grade de espaçamento:** múltiplos estritos de `4px` (`4`, `8`, `12`, `16`, `24`).

### 2.3 Layout de Viewport e Ergonomia de Ferramenta Profissional

- **Orçamento de Viewport:** em `1440×900`, o canvas 3D/2D ocupa **`>= 82%` da altura e `>= 65%` da largura** por padrão (e **`> 90%`** com painéis laterais colapsados via `[Tab]` ou `[Ctrl+\]`).
- **TopBar Minimalista (44 px fixos):** Logo/Projeto (clique abre switcher de projetos) → Segmented Control das 4 abas (`Eletrônica | CAD 3D | Montagem 3D | Arena 3D`) → Botão primário contextual (`Rodar` / `Compilar`) → Botão `Command Palette (Ctrl+K)` → Status de salvamento/nuvem. **Zero banners promocionais ou tags de nome de biblioteca no topo** (nomes de kernels ficam apenas em *Sobre / Créditos*).
- **Docking & Painéis Retráteis:** abas laterais esquerda/direita recolhem em ícones verticais de `40 px` e possuem largura redimensionável persistida por usuário.
- **Command Palette (`Ctrl+K`):** acesso em <1s a qualquer ação (`Adicionar Uno R3`, `Ativar DFM`, `Medir Distância`, `Trocar para 2D Claro`, `Exportar DXF`, `Enviar para Arena`).
- **ViewCube / Eixos Interativos no Canto:** cubo de orientação clicável (`Frontal`, `Superior`, `Direita`, `Isométrico`, `Ajustar à Cena [F]`).

### 2.4 Interações de Manipulação Direta (Fim da Dependência de Inputs)

| Recurso | Comportamento Esperado no Produto Final |
| --- | --- |
| **Seleção Direta 3D (Raycasting)** | Clicar em qualquer peça sólida, módulo eletrônico, junta ou parafuso no viewport 3D destaca na árvore e anexa o gizmo (`G` Mover / `R` Girar) imediatamente |
| **Undo / Redo Unificado (`Ctrl+Z` / `Ctrl+Y`)** | Pilha de comandos (*Command Pattern*) com `100` níveis em cada estúdio (Eletrônica, CAD, Montagem), incluindo operações de gizmo consolidadas em 1 único passo por *drag* |
| **Trena / Paquímetro 3D (`M`)** | Clique em dois vértices/faces/centros de furo exibe distância euclidiana, deltas `ΔX/ΔY/ΔZ` e ângulo diretamente sobre a cena com linhas de cota |
| **Alinhar & Distribuir** | Selecionar 2+ peças (`Shift+Click`) habilita alinhamento por centro, base, topo ou face e distribuição uniforme |
| **Árvore Paramétrica Drag-and-Drop** | Reordenar operações `ADD`/`CUT`/`FILLET` arrastando na árvore CAD, com rollback visual (*history bar*) |
| **Onboarding e Home de Projetos** | Tela inicial limpa com cards de projetos recentes, templates oficiais categorizados por modalidade e mini-guias interativos de 3 passos para iniciantes |

---

## 3. Eixo B — Pipeline de Realismo 3D PBR & `.glb`

Para atingir visual fotorrealista de engenharia **sem sacrificar notebooks modestos (`4–8 GB RAM`, Intel UHD/Ryzen Vega)**, adotamos uma arquitetura híbrida de assets `.glb` otimizados com calibração PBR rigorosa.

### 3.1 Orçamento Técnico de Performance 3D (Budget Rígido)

| Classe de Peça | LOD0 (Close-up / CAD) | LOD1 (Bancada / Arena) | Textura Máx. | Tamanho Alvo `.glb` (Meshopt) |
| --- | :---: | :---: | :---: | :---: |
| Passivos / Componentes simples (LED, resistor, capacitor, botão) | `<= 800 tris` | `<= 250 tris` | Atlas compartilhado `512×512` | `<= 25 KB` |
| Sensores & Atuadores (HC-SR04, SHT31, OLED, N20, FA-130, MG995) | `<= 2.800 tris` | `<= 900 tris` | `512×512` WebP/KTX2 | `<= 90 KB` |
| Placas / MCUs (Arduino Uno R3, Nano, ESP32, Heltec V3, L298N) | `<= 6.500 tris` | `<= 2.200 tris` | `1024×1024` (LOD0) / `512` (LOD1) | `<= 260 KB` |
| Rodas, engrenagens e hélices | `<= 2.000 tris` | `<= 600 tris` | Procedural/normal map `512` | `<= 60 KB` |
| **Cena Completa (25 peças + chassi)** | **`<= 65.000 tris`** | **`<= 25.000 tris`** | **VRAM total `<= 96 MB`** | **Load `< 1,5 s` local / `< 3 s` 4G** |

### 3.2 Biblioteca Padronizada de Materiais PBR

Todos os materiais compartilham definições físicas consistentes (valores `roughness`, `metalness`, `clearcoat`, `normalScale` e `aoMapIntensity`), evitando aspecto plástico artificial:

| Material | Cor Base (sRGB) | `metalness` | `roughness` | Mapa Normal / Micro-detalhe |
| --- | --- | :---: | :---: | --- |
| **PCB FR4 (Verde/Azul/Preto)** | `#0D5C43` / `#0F5C75` / `#171A21` | `0.05` | `0.42` + `clearcoat: 0.35` | Trama diagonal de fibra de vidro + relevo de trilhas de cobre |
| **Estanho / Pad de Solda / USB** | `#CBD5E1` | `0.94` | `0.18–0.28` | Micro-riscos isotrópicos de metal escovado |
| **Ouro / Pinos / Banhado ENIG** | `#D4AF37` | `0.96` | `0.16` | Reflexão limpa HDRI |
| **Plástico Header / Dupont Fosco** | `#181C22` | `0.00` | `0.68` | Granulação sutil de injeção plástica |
| **Borracha de Pneu (Slick/Off-Road)** | `#1A1D21` | `0.00` | `0.86` | Banda de rodagem + micro-rugosidade |
| **PLA / PETG Impresso 3D** | Configurável | `0.02` | `0.38–0.50` | *Normal map* sutil de camadas horizontais (`0,2 mm`) |
| **Alumínio 6061-T6** | `#D2D8E0` | `0.90` | `0.24` | Linhas anisotrópicas de escovação |
| **Fibra de Carbono 3K** | `#1A1E24` | `0.18` | `0.26` + `clearcoat: 0.55` | Trama *twill 2×2* real (`normalMap` + `roughnessMap`) |
| **MDF Corte Laser** | `#BA9263` | `0.00` | `0.88` | Fibras prensadas + **borda escura queimada a laser** |
| **Acrílico (PMMA) / Policarbonato** | Transparente/cor | `0.00` | `0.06` | `transmission: 0.88`, `ior: 1.49` (somente modo HQ) |

### 3.3 Iluminação de Estúdio, Fios Físicos e Convenção de Âncoras `.glb`

- **Estúdio Fotográfico Consistente:** HDRI procedural leve (`RoomEnvironment` calibrado), luz principal com sombra suave (`PCFSoftShadowMap`, `2048px` em modo HQ / `1024px` em modo Economia), *rim light* fria sutil para separar silhuetas escuras e **`ContactShadows`** no plano do chão para eliminar sensação de peças flutuando.
- **Conectores e Cabos Físicos Reais:** substituição de tubos simples por terminais modelados (**Dupont 2,54 mm macho/fêmea** com capa plástica preta e luva metálica, **JST-XH**, **XT60 amarelo** nas LiPos, bornes a parafuso) + curvas `CatmullRom`/Bezier com tangente vertical de saída para que nenhum fio atravesse o corpo das placas.
- **Autoria Licenciada e Clean-Room:** assets `.glb` autorais são gerados via Blender (e/ou *scripts* externos em ferramentas como `Sculta` GPL-3.0 **estritamente fora do repositório e fora do bundle comercial** — somente as malhas `.glb` autorais exportadas entram no produto, acompanhadas de manifesto de proveniência).
- **Convenção Obrigatória de Nós/Âncoras dentro do `.glb`:**
  - `pin_<PIN_ID>` (ex.: `pin_D13`, `pin_GND_1`, `pin_SDA`): posição exata do topo/centro de contato elétrico (validado no CI contra o manifesto JSON com tolerância `<= 0,15 mm`).
  - `mount_hole_<ID>` (ex.: `mount_hole_m3_1`): centro e eixo do furo de fixação mecânica.
  - `shaft_axis` / `joint_<ID>`: origem e vetor de rotação para servos, motores e rodas.
  - `keepout_body`: envelope invisível opcional usado pelo detector de colisões estáticas e geração de *case* automático.
  - **Orientação canônica:** `1 unidade = 1 mm`, eixo `Y-up`, frente lógica do componente/chassi em `-Z`, base de apoio em `Y = 0`.

---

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

---

# 04 — Backend, Autenticação, Convites LACOR, Licenças, Assinaturas e Governança

Este capítulo detalha o desenho completo do backend (`apps/api`), modelo relacional de dados, segurança de sessão e multi-tenant, **sistema de convites semestrais da LACOR** (baseado em e-mail pessoal, sem vínculo técnico com sistemas universitários), **arquitetura de assinaturas e entitlements (sem preços definidos)**, conformidade LGPD e governança jurídica de propriedade intelectual.

---

## 1. Modelo de Dados Relacional (Mermaid `erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "possui"
    USERS ||--o{ PROJECTS : "cria"
    USERS ||--o{ ENTITLEMENTS : "recebe"
    USERS ||--o{ SUBSCRIPTIONS : "contrata"
    USERS ||--o{ CUSTOM_COMPONENTS : "cria"
    USERS ||--o{ CUSTOM_ARENAS : "cria"
    USERS ||--o{ COMPILE_JOBS : "submete"
    USERS ||--o{ AUDIT_LOGS : "gera"
    ORGANIZATIONS ||--o{ SEMESTER_INVITES : "emite"
    SEMESTER_INVITES ||--o| ENTITLEMENTS : "concede"
    PROJECTS ||--o{ PROJECT_VERSIONS : "versiona"
    SUBSCRIPTIONS ||--o{ BILLING_EVENTS : "registra"

    USERS {
        uuid id PK
        text email UK
        text password_hash
        text display_name
        text role
        boolean totp_enabled
        text totp_secret_enc
        timestamptz email_verified_at
        timestamptz created_at
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
        text refresh_token_hash
        text user_agent_summary
        text ip_prefix
        timestamptz expires_at
        timestamptz revoked_at
    }
    ORGANIZATIONS {
        uuid id PK
        text slug UK
        text name
        text kind
        timestamptz created_at
    }
    SEMESTER_INVITES {
        uuid id PK
        uuid org_id FK
        text code_hash UK
        text semester_label
        text batch_label
        uuid issued_by_user_id FK
        uuid redeemed_by_user_id FK
        timestamptz expires_at
        timestamptz redeemed_at
        timestamptz revoked_at
    }
    ENTITLEMENTS {
        uuid id PK
        uuid user_id FK
        text plan_code
        text source
        uuid source_ref_id
        timestamptz valid_from
        timestamptz valid_until
        timestamptz revoked_at
    }
    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        text provider
        text external_sub_id UK
        text plan_code
        text status
        timestamptz current_period_end
        boolean cancel_at_period_end
    }
    BILLING_EVENTS {
        uuid id PK
        uuid subscription_id FK
        text provider_event_id UK
        text event_type
        jsonb payload_sanitized
        timestamptz processed_at
    }
    PROJECTS {
        uuid id PK
        uuid owner_id FK
        text name
        text category
        text schema_version
        text visibility
        text active_blob_key
        text thumbnail_hash
        timestamptz updated_at
        timestamptz deleted_at
    }
    PROJECT_VERSIONS {
        uuid id PK
        uuid project_id FK
        int version_num
        text blob_key
        text sha256
        text note
        timestamptz created_at
    }
    CUSTOM_COMPONENTS {
        uuid id PK
        uuid owner_id FK
        text name
        text component_id
        text manifest_json
        text glb_hash
        text script_hash
        text visibility
    }
    CUSTOM_ARENAS {
        uuid id PK
        uuid owner_id FK
        text name
        text arena_json
        text visibility
    }
    COMPILE_JOBS {
        uuid id PK
        uuid user_id FK
        text board_id
        text status
        text hex_blob_key
        int flash_bytes
        int duration_ms
        timestamptz created_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_user_id FK
        text action
        text target_type
        uuid target_id
        jsonb metadata_safe
        timestamptz created_at
    }
```

### Notas de Integridade do Schema

- **Índices obrigatórios:** `(owner_id, updated_at DESC)` em `projects`, `(user_id, valid_until)` em `entitlements`, `(provider_event_id)` único em `billing_events` (idempotência de webhooks) e `(code_hash)` único em `semester_invites` (códigos nunca armazenados em texto puro).
- **Exclusão lógica (*soft delete*):** projetos excluídos recebem `deleted_at` com janela de recuperação de **30 dias** antes do expurgo físico definitivo no PostgreSQL e no R2.

---

## 2. Autenticação, Autorização (RBAC/ABAC) e Segurança

| Controle | Especificação Obrigatória |
| --- | --- |
| **Hash de senha** | **Argon2id** (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`) + pepper via variável de ambiente |
| **Cookies e tokens** | Access JWT curto (`15 min`) + Refresh token opaco rotativo (`14 dias`) em cookie `HttpOnly + Secure + SameSite=Lax` |
| **Detecção de reuso** | Se um refresh token já rotacionado for reutilizado, toda a família de sessões do usuário é revogada imediatamente |
| **2FA obrigatório** | **TOTP (RFC 6238)** obrigatório para contas com papel `admin`, com códigos de recuperação de uso único hasheados |
| **Limite de sessões** | `Passe Semestral LACOR`: máximo de **2 sessões simultâneas** (nova sessão revoga a mais antiga com aviso) |
| **Anti-IDOR rigoroso** | Toda rota que aceita `:id` aplica predicado explícito `WHERE id = $1 AND owner_id = $2` (ou escopo `org_id` verificado no servidor) |
| **Hardening HTTP** | `CSP` estrito, `HSTS`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, proteção CSRF por *double-submit* / origem |
| **Rate-limit** | Redis token bucket por IP e por `user_id`: login (`5/min`), resgate de convite (`10/hora`), compilação (`12/min`), upload (`20/min`) |

---

## 3. Sistema de Convites Semestrais da LACOR

Atendendo à diretriz estratégica aprovada, o acesso de ligantes da LACOR **não depende de e-mail institucional** nem de integração com sistemas da universidade:

```mermaid
stateDiagram-v2
    [*] --> Emitido : "Admin cria lote semestral (ex.: 2027.1)"
    Emitido --> Resgatado : "Ligante resgata com e-mail pessoal"
    Emitido --> Expirado : "Prazo de resgate vencido"
    Emitido --> Revogado : "Admin cancela codigo nao usado"
    Resgatado --> Ativo : "Entitlement lacor_member ate fim do semestre"
    Ativo --> Renovado : "Admin renova para proximo semestre (2027.2)"
    Ativo --> Expirado : "Fim da vigencia semestral"
    Ativo --> Revogado : "Admin revoga imediatamente (desligamento)"
    Expirado --> ReadOnly : "Projetos do aluno preservados (plano Free)"
    Revogado --> ReadOnly : "Projetos do aluno preservados (plano Free)"
```

### Regras Operacionais do Convite

1. **Formato do Código:** 128 bits de entropia formatados em Base32 legível (ex.: `LACOR-2027-XXXX-XXXX-XXXX`), exibidos **uma única vez** ao Admin no momento da emissão; o banco armazena somente `SHA-256(code + pepper)`.
2. **Emissão em Lote:** Admin seleciona `semester_label` (ex.: `2027.1`), quantidade (ex.: `30` convites), data de expiração do resgate e data de término do semestre; exporta CSV seguro com os códigos para entrega controlada aos ligantes.
3. **Resgate Único:** qualquer usuário autenticado com e-mail pessoal verificado resgata 1 código; o sistema cria atomicamente o registro em `entitlements` (`plan_code = 'lacor_member'`), marca `redeemed_at` e grava `audit_logs`.
4. **Revogação Instantânea e Não Destrutiva:** quando o semestre expira ou um ligante é desligado, ele **não perde os projetos criados** — apenas reverte automaticamente para os limites do plano `Free` (projetos extras ficam visíveis em modo somente leitura para exportação/consulta).

---

## 4. Arquitetura de Licenças, Entitlements e Assinaturas (Sem Preços)

> **Nota explícita:** nenhum valor monetário, tabela de preços ou desconto é definido neste documento. A arquitetura suporta qualquer política futura de precificação ou periodicidade (mensal, trimestral, semestral, anual ou passe de temporada de competição) **exclusivamente via configuração no servidor**.

### 4.1 Matriz de Capacidades (*Entitlements* Server-Side)

| Recurso / Capacidade | `free` (Externo Gratuito) | `lacor_member` (Passe Semestral) | `pro` (Assinatura — *preço a definir*) | `school` *(hook futuro)* | `admin` (Equipe Gestora) |
| --- | :---: | :---: | :---: | :---: | :---: |
| Bancada Dual `2D ↔ 3D` + Protoboard | Completo | Completo | Completo | Completo | Completo |
| **Grupo E (OLED SSD1306, LEDs, Buzzer, Passivos)** | **100% Free** | Completo | Completo | Completo | Completo |
| Catálogo básico (Uno, Nano, sensores didáticos) | Completo | Completo | Completo | Completo | Completo |
| Catálogo avançado IoT & Robótica (Heltec, SHT31, GPS, MG995, IR 5/8ch, LiPo) | Bloqueado *(visualizável)* | Completo | Completo | Configurável | Completo |
| ERC Preventivo completo (22 regras) | Básico | Completo | Completo | Completo | Completo |
| Simulação Arduino em `avr8js` (cliente) | Ideal | Ideal + Falhas | Ideal + Falhas | Configurável | Completo |
| Compilação real Docker `arduino-cli` | Cota básica | Cota ampliada | Cota ampliada | Cota por turma | Ilimitado |
| `QEMU` ESP32 / `ngspice-wasm` avançado | — | Liberado | Liberado | Configurável | Completo |
| Modelador CAD 3D Visual + STL/DXF | Básico | Completo | Completo | Completo | Completo |
| **Code-CAD + ECAD↔MCAD ilimitado + Montagem 3D** | Limite inicial | Completo | Completo | Completo | Completo |
| Física avançada (atrito, luz, ruído, rampas, sumô, braço FK/IK, drone, combate) | Cenários base | Completo | Completo | Configurável | Completo |
| **Editor de Componentes & Editor de Arenas (UGC)** | Privado (limite) | Completo | Completo | Por turma | Completo |
| Nº de projetos ativos em nuvem | Cota inicial | Cota ampliada | Cota ampliada | Por aluno | Ilimitado |
| Gestão de convites, catálogo e auditoria | — | — | — | Painel professor | Completo (`2FA`) |

### 4.2 Interface Agnóstica de Cobrança (`BillingAdapter`)

O domínio da aplicação **nunca** chama SDKs de gateway diretamente. Toda comunicação passa por uma interface limpa:

- `createCheckoutSession(userId, planCode, cycle): Promise<{ checkoutUrl: string }>`
- `createCustomerPortalSession(userId): Promise<{ portalUrl: string }>`
- `verifyAndParseWebhook(rawBody, signatureHeader): Promise<NormalizedBillingEvent>`
- `cancelAtPeriodEnd(externalSubId): Promise<void>`

**Regras obrigatórias de segurança financeira e consistência:**
1. **Idempotência de webhook:** todo evento recebido é inserido em `billing_events` com `UNIQUE(provider_event_id)`; entregas duplicadas retornam `200 OK` sem reprocessar.
2. **Fonte de verdade de entitlements:** um `downgrade` por inadimplência entra em *grace period* configurável (ex.: 5 dias) antes de reverter `entitlements` para `free` — **jamais** apaga projetos do usuário.
3. **Verificação exclusiva no servidor:** o frontend usa `GET /v1/me/entitlements` apenas para exibir/ocultar UI; toda ação protegida (`POST /v1/compile`, criação acima da cota, exportação Pro) é validada novamente na API.

---

## 5. Conformidade LGPD (Lei nº 13.709/2018)

- **Minimização de dados:** coletamos apenas e-mail pessoal, nome de exibição, hash de senha e projetos/configurações estritamente necessários ao funcionamento. Nenhum dado acadêmico, CPF (exceto se exigido futuramente pelo gateway fiscal de cobrança) ou e-mail universitário é exigido na conta gratuita ou no Passe LACOR.
- **Direitos do titular (endpoints dedicados):**
  - *Exportação (portabilidade):* botão **Exportar Todos os Meus Dados (.zip)** contendo projetos `.lacorproj.json` v2, peças customizadas e metadados de conta.
  - *Exclusão (direito ao esquecimento):* exclusão de conta com confirmação em duas etapas, revogando sessões e agendando limpeza física de blobs no R2 e registros em `30 dias` (preservando apenas logs fiscais/legais anonimizados quando obrigatórios).
- **Retenção de logs:** logs técnicos operacionais expiram em `30 dias`; logs de auditoria administrativa de convites/segurança ficam retidos por `12 meses`.
- **Consentimento de cookies:** somente cookies estritamente necessários de sessão/CSRF por padrão — zero trackers de terceiros ou publicidade.

---

## 6. Governança de Licenças e Propriedade Intelectual (Pendências Abertas)

Embora o repositório esteja público atualmente por decisão explícita do titular da conta (com `LICENSE` declarando *All Rights Reserved* e `private: true` / `license: "UNLICENSED"` nos 7 workspaces), o produto final comercial exige concluir os itens já documentados em `docs/publication/`:

1. Formalizar os **6 itens** de `LACOR_AUTHORIZATION_CHECKLIST.md` (cadeia de titularidade conforme **Lei nº 9.609/1998, art. 4º**, eventuais contribuições de ligantes e autorização escrita de uso da marca/nome `LACOR`).
2. Submeter `PRIVATE-LICENSE-DRAFT.md` e os futuros **Termos de Uso / Política de Privacidade SaaS** à revisão de advogado brasileiro especializado em PI/software.
3. Avaliar o **registro facultativo de programa de computador no INPI** ao atingir a versão `V1.0` estável, como evidência adicional de autoria e data.
4. Resolver em branch dedicada os **7 alertas atuais do Dependabot** (especialmente `zod` High em runtime via upgrade controlado para `zod@4.x` e `vitest@5.x` em dev).
5. Manter no CI o gate contínuo `npm run check:licenses` (Zero GPL/LGPL/AGPL no bundle cliente) + `npm run check:dlp` + geração de SBOM CycloneDX 1.5 a cada release.

---

# 05 — Expansão do Catálogo, Motor ERC v2, Firmware Real e Editor UGC

Este capítulo planeja o crescimento estruturado da biblioteca de peças de **21 componentes atuais (`v0.1`) → 80+ (`V1.0`) → 150+ (`V2.0`)**, a evolução do motor elétrico preventivo **ERC v2**, a arquitetura multi-motor de simulação (AVR real, ESP32/QEMU, MicroPython e SPICE analógico) e o funcionamento técnico do **Editor de Componentes Customizados (`Component Forge`)**.

---

## 1. Roadmap de Expansão do Catálogo (8 Famílias Padronizadas)

Todos os novos componentes seguem o mesmo contrato unificado: manifesto JSON validado por Zod v4 + asset `.glb` PBR (LOD0/LOD1) com âncoras `pin_*`/`mount_hole_*` + massa e dimensões reais de datasheet + modelo elétrico/mecânico.

| Família | Já no Protótipo v0.1 (`21`) | Alvo V1.0 (`80+`) | Alvo V2.0 (`150+`) |
| --- | --- | --- | --- |
| **1. MCUs & Placas** | Arduino Uno R3, Heltec WiFi LoRa 32 V3 | Arduino Nano, Mega 2560, ESP32 DevKit v1, ESP32-C3 SuperMini, Raspberry Pi Pico (RP2040), STM32 Blue Pill | Teensy 4.1, Arduino Pro Mini, ESP32-CAM, NodeMCU v2, Placa Custom LACOR |
| **2. Sensores de Competição & IoT** | SHT31 (I²C), HC-SR04, Barra IR 5× TCRT5000 | Barra IR 8× e 16× (QTR-8RC/QTR-8A), TCRT5000 individual, TCS34725 (cor OBR), VL53L0X (ToF laser), MPU6050 (IMU 6 eixos), Neo-6M GPS (UART), BMP280, DS18B20, Endstop/Fim de curso | BNO085 (IMU 9 eixos), Lidar VL53L5CX, INA219 (sensor corrente/tensão), HX711 (célula de carga), DHT22, LDR, MQ-2, Termopar MAX6675, Encoder óptico/magnético AS5600 |
| **3. Atuadores & Propulsão** | Servo MG995, Motor TT Amarelo 1:48, Mini Motor FA-130 | Micro Servo SG90, Servo DS3218 (20 kg·cm), Motor N20 (100/200/600/1000 RPM), Motor JGA25-370 (c/ encoder), Motor Brushless 1806/2204 (drone/combate), Solenoide 5V | Motor de Passo NEMA 17, 28BYJ-48, Atuador Linear, Motor Coreless 8520 (mini-drone), Motor Brushless Inrunner 2845 (combate), Bomba d'água mini |
| **4. Drivers & Eletrônica de Potência** | Ponte H L298N, Level Shifter 4ch I²C | **TB6612FNG** (mosfet eficiente), **DRV8833**, **BTS7960** (Sumô alta corrente), MOSFET canal N (IRLZ44N / IRF520), ESC Brushless 12A/30A, Relé 1/2/4 canais, ULN2003, Driver A4988/TMC2209 | Controladora Vesc Mini, Driver DRV8871, Relé de Estado Sólido (SSR), Diodo Flyback 1N4007/Schottky SS34, Optoacoplador PC817 |
| **5. Energia & Proteção** | Bateria 4×AA, Bateria LiPo 2S 7,4V | LiPo 1S (3,7V), LiPo 3S (11,1V), LiPo 4S, Célula 18650 (suporte 1x/2x/3x), Buck LM2596, Buck-Boost MT3608, Carregador TP4056, Chave Gangorra/Slide, Fusível/PTC, Conector XT60/JST | BMS 2S/3S, Fonte de Bancada Regulável Virtual (0–30V / 0–5A), Capacitor Supercap, Chave Geral Kill-Switch (OBR/Combate), Reguladores 7805/AMS1117-3.3 |
| **6. Displays, Áudio & Comunicação** | OLED SSD1306 128×64, Buzzer Piezo | LCD 16×2 I²C, Display TFT ST7735, Matriz LED 8×8, Fita WS2812B (NeoPixel), Módulo Bluetooth HC-05, nRF24L01+, MicroSD SPI, Receptor RC FlySky/ELRS | E-Paper 2.13", Display ILI9341 touch, LoRa SX1278/SX1262 avulso, CAN Transceiver MCP2515, DFPlayer Mini |
| **7. Passivos, Entrada & Prototipagem** | Protoboard 400 pts, LED 5mm, Resistor THT, Botão Tátil, Potenciômetro 10k, Cap. Cerâmico 104, Cap. Eletrolítico | Protoboard 830 pts, Mini 170 pts, Perfboard soldável, Joystick Analógico 2 eixos, Keypad 4×4, Encoder Rotativo EC11, DIP Switch, Barra de Pinos, Resistor variável/Shunt, LED RGB 4 pinos, LED IR + Fotodiodo | TrimPot multivoltas, Resistor de Potência, Termistor NTC, Transistor NPN/PNP (2N2222, BC547, TIP122), Amp-Op LM358, CI 555, CI 74HC595 |
| **8. Mecânica Padronizada** *(Montagem 3D)* | Rodas Slick/Off-Road/Mecanum, Hélices 2 pás CW/CCW | Perfis em U/L (tipo FTC/alumínio), Eixos Ø2/3/4/5/6 mm, Acoplamentos D-shaft, Rolamentos 608/623/MR105, Engrenagens retas (módulo 0.5/1.0), Roda boba (*caster*), Espaçadores Latão M3, Parafusos/Porcas M2/M3/M4, Hélices 3 pás/5" | Polias GT2 e correias, Cremalheiras, Chifres/Horns de servo metálicos, Amortecedores, Armas Spinner/Drum/Bar (combate), Ganchos/Garras paramétricas, Juntas Cardan |

---

## 2. Motor ERC v2 (Regras Preventivas Elétricas, Térmicas e Didáticas)

Evoluindo das regras básicas do protótipo para **22 verificações preventivas explicativas** (cada alerta traz *Causa*, *Consequência física*, *Ação corretiva* e destaque visual direto na cena 2D/3D):

| Código | Severidade | Regra / Fenômeno Verificado |
| --- | :---: | --- |
| `ERC_SHORT_VCC_GND` | CRITICAL | Curto-circuito direto entre trilho de alimentação e `GND` |
| `ERC_LOGIC_LEVEL_MISMATCH` | CRITICAL | Conflito direto de nível lógico `5V ↔ 3,3V` sem *level shifter* ou divisor |
| `ERC_REVERSE_POLARITY_LIPO` | CRITICAL | Inversão de polaridade em bateria LiPo / capacitor eletrolítico / CI |
| `ERC_LED_NO_RESISTOR` | CRITICAL | LED alimentado sem resistor limitador em série (exibe corrente estimada em mA) |
| `ERC_MOTOR_DIRECT_GPIO` | CRITICAL | Motor DC/solenoide conectado diretamente a pino GPIO de MCU |
| `ERC_SERVO_MCU_OVERCURRENT` | CRITICAL | Servo de alto torque (MG995/DS3218) drenando do regulador `5V` do Arduino |
| `ERC_LIPO_UNREGULATED_MCU` | CRITICAL | LiPo 2S/3S ligada direto no pino `5V` ou `3V3` sem regulador Buck |
| `ERC_ESC_VOLTAGE_RATING` | CRITICAL | Tensão de bateria excede limite de células do ESC/driver |
| `ERC_NO_COMMON_GND` | CRITICAL | Duas fontes de alimentação distintas (ex.: LiPo + USB) sem referência `GND` comum |
| `ERC_MISSING_KILL_SWITCH` | WARNING | Montagem de combate/alta corrente sem chave geral de corte de emergência |
| `ERC_MOTOR_NO_DECOUPLING_CAP` | WARNING | Motor escovado sem capacitor cerâmico `100 nF` anti-ruído nos terminais |
| `ERC_NO_FLYBACK_DIODE` | WARNING | Carga indutiva (relé/solenoide/motor direto em transistor) sem diodo *flyback* |
| `ERC_I2C_MISSING_PULLUP` | WARNING | Barramento I²C sem resistores *pull-up* detectados (considera internos conhecidos) |
| `ERC_I2C_ADDRESS_CONFLICT` | CRITICAL | Dois módulos I²C no mesmo barramento com endereço idêntico (ex.: dois `0x3C`) |
| `ERC_UART_TX_TX_CONFLICT` | CRITICAL | `TX` ligado em `TX` em vez de cruzado `TX ↔ RX` |
| `ERC_RESERVED_GPIO_USAGE` | WARNING | Uso de pino reservado interno (OLED/LoRa/JTAG/Flash da Heltec V3 ou ESP32) |
| `ERC_IOREF_MISUSE` | CRITICAL | Uso de `IOREF` como fonte de corrente para atuadores/sensores |
| `ERC_CURRENT_BUDGET_EXCEEDED` | CRITICAL | Soma das correntes de pico ultrapassa capacidade do regulador ou conector |
| `ERC_WIRE_GAUGE_UNDERSIZED` | WARNING | Fio de sinal fino usado em malha de potência (`> 2 A`) |
| `ERC_HARNESS_TOO_SHORT` | WARNING | Distância 3D real no CAD/Montagem excede comprimento padrão do jumper |
| `ERC_RESISTOR_POWER_RATING` | WARNING | Dissipação $P = I^2 R$ excede potência nominal do resistor (ex.: `1/4 W`) |
| `ERC_FLOATING_INPUT` | INFO | Entrada digital de botão sem *pull-up* ou *pull-down* definido |

---

## 3. Arquitetura Multi-Motor de Firmware e Simulação Elétrica

1. **Camada 1 — `avr8js` Rápido no Cliente (Arduino Uno/Nano/Mega):**
   - Executa `.hex` **real** (compilado pelo backend `arduino-cli` ou importado localmente) a 16 MHz com periféricos reais (`PORT`, `ADC`, `USART0`, `Timer0/1/2`, `TWI/I²C`, `SPI`).
   - Modo fallback offline: mantém o assembler rápido embutido para códigos didáticos básicos quando o usuário estiver desconectado do backend.
2. **Camada 2 — `QEMU Espressif` Isolado (ESP32 / Heltec WiFi LoRa 32 V3 — V1.5/V2):**
   - Roda em container Docker dedicado (`apps/worker-qemu`) comunicando estado de GPIOs, display OLED SSD1306 virtual, I²C e pacote de rádio LoRa virtual entre duas placas simuladas via WebSocket.
3. **Camada 3 — `MicroPython WASM` (Cliente):**
   - Permite que turmas iniciantes programem Pico/ESP32 em Python direto no navegador com REPL interativo.
4. **Camada 4 — `ngspice-wasm` (*lazy load* em Worker — V2):**
   - Acionado apenas ao abrir o **Multímetro Virtual**, **Osciloscópio** ou modo **Análise Analógica**, calculando tensões nodais reais, curva de descarga de capacitor RC, divisor de tensão e queda de tensão sob carga de bateria.
5. **Camada 5 — Ponte `Web Serial API` (Hardware Real):**
   - Permite gravar o mesmo firmware validado diretamente na placa Arduino ou ESP32 via cabo USB no Chrome/Edge, fechando o ciclo *Simular → Gravar → Testar no Mundo Real*.

---

## 4. Especificação Técnica do Editor de Componentes Customizados (`Component Forge`)

Para permitir liberdade total na expansão do catálogo pelos próprios usuários e equipes:

```json
{
  "schemaVersion": "1.0",
  "id": "custom.usr_abc.color_tcs34725_mini",
  "name": "Sensor de Cor TCS34725 (Custom Equipe)",
  "category": "sensor",
  "massGrams": 2.4,
  "dimensionsMm": { "width": 20.4, "height": 4.2, "depth": 20.4 },
  "model": { "kind": "glb", "assetHash": "sha256:...", "lodTriangleCount": 1420 },
  "electrical": {
    "logicVoltageV": 3.3,
    "supplyRangeV": [3.0, 5.0],
    "idleCurrentMa": 0.25,
    "maxCurrentMa": 15,
    "i2cAddress": "0x29"
  },
  "pins": [
    { "id": "VIN", "name": "VIN", "type": "POWER_IN", "anchorMm": [-7.62, 2.0, 8.2] },
    { "id": "GND", "name": "GND", "type": "GND", "anchorMm": [-5.08, 2.0, 8.2] },
    { "id": "SCL", "name": "SCL", "type": "I2C_SCL", "anchorMm": [-2.54, 2.0, 8.2] },
    { "id": "SDA", "name": "SDA", "type": "I2C_SDA", "anchorMm": [0.0, 2.0, 8.2] }
  ],
  "mountHolesMm": [
    { "id": "m3_1", "x": -7.5, "z": -7.5, "diameterMm": 3.2 },
    { "id": "m3_2", "x": 7.5, "z": -7.5, "diameterMm": 3.2 }
  ],
  "behavior": {
    "runtime": "lacor-sandbox-v1",
    "scriptHash": "sha256:..."
  }
}
```

### Garantias de Segurança do Script UGC

- Executado em **Web Worker dedicado** com `globalThis` higienizado (sem `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`, `importScripts`, `indexedDB` ou `DOM`).
- *Watchdog* de tempo máximo por tick (`<= 2 ms` médio, corte forçado em `100 ms` contínuos).
- Verificação estática AST antes da execução proibindo `eval`, `Function`, `globalThis`, `constructor` traversal e alocações ilimitadas.
- Validador de `.glb` rejeita arquivos acima de `3 MB`, mais de `15.000` triângulos ou com texturas externas não embutidas.

---

# 06 — Motor de Física Multi-Modalidade, Competições e Editor de Arenas

Este capítulo especifica a evolução do **Compilador `Assembly → Rapier3D` (v2)** para suportar com rigor numérico didático e competitivo as **4 famílias de modalidades** definidas no escopo do produto final, além do **Editor de Arenas e Pistas Customizadas**.

---

## 1. Núcleo Unificado `Assembly → Rapier3D` (v2)

A física roda em Web Worker dedicado (`apps/web/src/workers/physicsWorker.ts`) com passo fixo determinístico de **`120 Hz` (terrestre/braço)** ou **`240 Hz` (drone/combate com impactos rápidos)**, recebendo diretamente o documento compilado da **Montagem 3D**:

- **Corpo rígido composto (*Compound Colliders*):** em vez de uma caixa única aproximada, o compilador gera colisores múltiplos (convex hull simplificado do chassi CAD, cilindros das rodas, cunha frontal, elo por elo no braço robótico) preservando a **matriz de inércia real** e o **Centro de Massa 3D composto** via Teorema de Steiner.
- **Juntas Físicas Reais (`Rapier3D`):**
  - `fixed` → corpo composto rígido;
  - `revolute_motor` → `RevoluteJoint` com curva eletromecânica $\tau(\omega, V) = \tau_{\text{stall}} \frac{V}{V_{\text{nom}}}\left(u - \frac{\omega}{\omega_0}\right)$ e freio regenerativo (*back-EMF*);
  - `revolute_servo` → `RevoluteJoint` com controle de posição PD respeitando velocidade máxima (°/s), torque máximo e *deadband*;
  - `prismatic` → `PrismaticJoint` (elevadores FTC, garras lineares);
  - `thruster_prop` → força de empuxo vertical + torque reativo de guinada.
- **Acoplamento Elétrico-Térmico-Mecânico:** corrente total drenada alimenta o modelo de bateria $V(t) = V_{\text{nom}}(SoC) - I_{\text{total}} \cdot R_{\text{int}}$, provocando queda real de velocidade/torque sob carga (*voltage sag*), aquecimento contínuo do motor e alerta térmico.

---

## 2. Modalidade 1 — Terrestres, OBR Resgate, Mini-Sumô/Sumô, MNR IoT e FTC

### 2.1 Seguidor de Linha Pro & OBR Resgate

- **Sensor óptico de linha físico:** amostragem de textura de pista de alta resolução (*offscreen buffer* `2048×1536`) com:
  - atenuação exponencial conforme altura real $h_{\text{sensor}}$ no CAD;
  - ruído gaussiano e deslocamento de calibração por canal;
  - interferência de iluminação ambiente configurável (`ambientLightLux`, simulando reflexo de flash/lâmpada de ginásio).
- **Regras OBR Resgate:** curvas de `90°`, *gaps* sem linha, marcadores verdes de decisão de cruzamento, lombadas (*speed bumps*), rampa de transição para sala de resgate, obstáculos sólidos para desvio com HC-SR04/ToF e vítimas (esferas prateadas/pretas) coletáveis.
- **Métrica de desempenho:** tempo de volta, desvio médio do centro da linha (RMS), taxa de perda de linha, energia consumida (`mAh`) e pontuação oficial simulada.

### 2.2 Mini-Sumô (`500 g`) e Sumô (`1 kg` / `3 kg`)

- **Tração e transferência de peso:** $F_{\text{tração}} = \min(\sum \tau / r_{\text{roda}}, \mu_{\text{pneu}} N_{\text{motriz}})$. A lâmina frontal (*wedge*) em ângulo cria alavanca vertical ao entrar sob o adversário ou caixa de teste, reduzindo a normal motriz do oponente.
- **Oponente programável / sparring:** modo *caixa de carga estática* (variável de `100 g` a `3000 g`), modo *alvo evasivo* e modo *oponente atacante* com estratégia básica configurável para treino de sensores frontais/laterais.

### 2.3 MNR / IoT — Cadeia de Frio e Telemetria LoRa

- **Cenário físico-ambiental:** câmera fria virtual com curva programável de temperatura e umidade ao longo do tempo (incluindo falha de porta aberta e pico térmico).
- **Simulação de nós acoplados:** placa transmissora (`Heltec V3` + `SHT31` + `GPS`) envia telemetria via barramento de rádio virtual (com atenuação simplificada de distância/obstáculo) para placa receptora/gateway que exibe alertas no OLED e Serial Monitor.

### 2.4 Arena FTC Modular

- Chassi *Mecanum* holonômico (translação lateral real), 6+ bolas/elementos dinâmicos, lançador balístico controlado pelo ângulo do servo `D9`, robô defensor móvel e placar automático por `TriggerVolume` nas cestas.

---

## 3. Modalidade 2 — Braços Robóticos e Cinemática (`PROJETO_BRACO_LACOR`)

Projetado diretamente para apoiar projetos de extensão e aulas de robótica industrial/manipuladores:

- **Cadeia Articulada Multi-DOF (2 a 6 juntas):** base giratória (`yaw`), ombro (`pitch`), cotovelo (`pitch`), punho (`pitch`/`roll`) e garra articulada.
- **Modelo Real de Servo:** cada junta carrega o torque nominal e de *stall* real do servo acoplado (ex.: `SG90 1,8 kg·cm`, `MG995 10 kg·cm`, `DS3218 20 kg·cm`). Se o momento gravitacional da haste + carga $\tau_g = \sum m_i g d_i$ ultrapassar o torque do servo, a junta **cede fisicamente**, aquece e dispara alerta visual de sobrecarga!
- **Cinemática Direta (FK) e Inversa (IK):**
  - *FK:* sliders angulares por junta + comando direto vindo do firmware `Servo.write()`.
  - *IK Interativa:* usuário arrasta um alvo 3D `(X, Y, Z)` no espaço com o gizmo e o solver numérico (CCD / DLS amortecido) calcula os ângulos necessários respeitando os limites mecânicos de cada junta.
- **Envelope de Trabalho 3D:** nuvem/casca translúcida mostrando os pontos alcançáveis pela ponta da garra e verificação de singularidades/colisões internas.
- **Garra com Atrito Real:** pega blocos, cilindros e peças de massa configurável com checagem de força normal de pinça e escorregamento.

---

## 4. Modalidade 3 — Mini-Drones / VANTs Educacionais (Dinâmica 6-DOF)

Construído sobre a base do **Drone Quadricóptero MDF** e do **TWR Calculator** já existentes na `Montagem 3D`:

- **Equações de Corpo Rígido 6-DOF:** para cada hélice $i \in \{1..N\}$ com rotação $\omega_i$:
  $$T_i = k_T \omega_i^2, \qquad \tau_{\text{yaw}, i} = s_i \cdot k_Q \omega_i^2, \qquad s_i \in \{+1\text{ (CW)}, -1\text{ (CCW)}\}$$
- **Efeitos Físicos Didáticos Modelados:**
  - *Efeito solo* (*ground effect*): ganho suave de sustentação quando altitude $h < 1,5 D_{\text{hélice}}$;
  - *Arrasto aerodinâmico* quadrático translacional e rotacional;
  - *Queda de tensão LiPo:* conforme a descarga aumenta ou em aceleração máxima, o empuxo máximo cai realisticamente;
  - *Perturbação de vento:* vetor configurável (módulo + rajadas) para testar estabilidade do PID.
- **Controlador de Voo Didático (PID em Cascata):** loop interno de *rate* (`roll`, `pitch`, `yaw`) + loop externo de atitude/altitude (*hover*). O aluno pode alterar ganhos `Kp/Ki/Kd`, desbalancear deliberadamente o **Centro de Massa** na `Montagem 3D` ou inverter uma hélice `CW ↔ CCW` e observar imediatamente a guinada descontrolada ou tombamento!
- **Telemetria de Voo:** horizonte artificial compacto, altitude, `TWR` efetivo instantâneo, corrente por motor e tempo estimado de autonomia.

---

## 5. Modalidade 4 — Combate Leve (`Fairyweight 150 g` & `Antweight 454 g`)

Ambiente seguro e estritamente didático de engenharia estrutural para estudo de impacto, energia rotacional e seleção de materiais:

- **Gabaritos e Regras:** caixa fechada em policarbonato virtual (paredes transparentes de contenção), checagem de peso máximo (`150 g` / `454 g`) e janela de inspeção.
- **Energia Cinética de Armas Rotativas:** cálculo analítico + dinâmico do momento de inércia $I$ (exportado do CAD `manifold-3d`) e velocidade angular $\omega$:
  $$E_{\text{rot}} = \frac{1}{2} I \omega^2$$
  Exibe tempo de *spin-up* conforme curva do motor brushless + ESC e pico de corrente drenado da bateria.
- **Impacto, Escoamento e Fratura Estrutural:** comparação entre a tensão de impacto aproximada e a resistência do material (`PLA`, `PETG`, `TPU flexível`, `Alumínio 6061`, `Fibra de Carbono 3K`, `UHMW`), podendo **desacoplar fisicamente peças/proteções** quando o limite de ruptura é ultrapassado.
- **Aviso explícito de segurança:** os resultados de combate virtual têm caráter puramente educacional e de pré-dimensionamento; competições reais exigem arena física certificada, trava de arma e procedimentos de segurança oficiais.

---

## 6. Editor de Arenas e Pistas Customizadas (`Arena Studio Builder`)

Todo cenário customizado é salvo em formato declarativo `.lacorarena.json` validado por Zod:

1. **Geometria Paramétrica:** dimensões da mesa, altura das bordas, tipo de piso/atrito e cor/textura.
2. **Editor de Curvas de Pista:** nós de controle Bézier com snap opcional, definição automática de largura de linha (`15 mm`, `19 mm`, `25 mm`), *gaps* e marcadores verdes OBR.
3. **Biblioteca de Obstáculos & Alvos:** rampa, ponte, gangorra, parede, cilindro/lata de resgate, caixa de sumô, bola FTC, poste/anel de passagem para drone (gate FPV) e *killzone* de borda.
4. **Regras & Pontuação Declarativas:** lista de `triggers` (`onEnter`, `onExit`, `onScore`) com pontuação e condição de término (`timeLimitSec`, `lapsTarget`, `allVictimsRescued`).
5. **Replay & Exportação CSV:** gravação leve de keyframes (`20 Hz`) para rever uma falha em câmera lenta e exportação de telemetria em `.csv` para gráficos em aula/relatórios de engenharia.

---

# 07 — Histórias de Usuário e Casos de Uso (Liberdade Criativa Completa)

Este capítulo traduz a visão do produto em **6 Personas**, **24 Histórias de Usuário** organizadas em 8 Épicos (todas com critérios de aceite em formato **Gherkin**: *Dado / Quando / Então*) e **10 Casos de Uso ponta a ponta** demonstrando a liberdade total do usuário para criar, testar e fabricar.

---

## 1. Personas do Produto

| Persona | Perfil Técnico | Objetivo Principal na Plataforma |
| --- | --- | --- |
| **P1 — Lucas (Calouro / Ligante LACOR)** | Iniciante em eletrônica e Arduino; notebook modesto (`8 GB RAM`) | Aprender pinos, resistores, polaridade e programação em blocos/C++ sem queimar placas reais |
| **P2 — Marina (Capitã de Competição)** | Intermediário/avançado; foca em Seguidor Pro, OBR e Mini-Sumô | Iterar CAD + massa + CoM + PID + escolha de motor/bateria antes de imprimir e competir |
| **P3 — Rafael (Projetista de Braço / Mecânica)** | Conhece CAD e servos, sofre com furação e posicionamento de fios | Modelar elos paramétricos, posicionar servos livremente em 3D sem quebrar o circuito e validar torque |
| **P4 — Sofia (Criadora Drone / Combate)** | Entusiasta avançada de VANTs e Antweight `454 g` | Calcular TWR, PID de voo 6-DOF, energia cinética de arma e resistência de materiais antes do teste real |
| **P5 — Prof. Carlos / Diretoria LACOR** | Docente / coordenador técnico; gerencia turmas e equipes | Emitir/revogar Passes Semestrais LACOR (e-mail pessoal), padronizar exercícios e acompanhar progresso |
| **P6 — Diego (Maker Externo Criativo)** | Usuário criador fora da liga (`Free` / futuro `Pro`) | Importar suas próprias peças `.glb`, criar arenas customizadas e exportar arquivos de fabricação |

---

## 2. Histórias de Usuário (24 Stories com Critérios Gherkin)

### Épico 1 — Interface Profissional, Projetos e Manipulação Direta (`Eixo A`)

- **US-01 (P1):** Como iniciante, quero abrir um **Hub de Projetos** com templates claros e salvar um único arquivo `.lacorproj.json` v2 contendo Eletrônica, CAD, Montagem e Arena.
  - *Dado* que editei circuito, chassi CAD e montagem 3D, *Quando* salvo e reabro o `.lacorproj.json` v2, *Então* todas as 4 abas restauram estado idêntico sem perda de poses 3D ou código.
- **US-02 (P2):** Como projetista, quero usar **Undo/Redo (`Ctrl+Z`/`Ctrl+Y`)** unificado em Eletrônica, CAD e Montagem (inclusive ao soltar um gizmo 3D).
  - *Dado* que movi uma peça via gizmo em um único arraste, *Quando* pressiono `Ctrl+Z`, *Então* a peça retorna exatamente à pose anterior ao arraste em um único passo.
- **US-03 (P3):** Como usuário de CAD, quero medir distâncias e ângulos diretamente no 3D com a **Trena (`M`)** e selecionar qualquer sólido clicando sobre ele.
  - *Dado* que ativei a Trena e cliquei nos centros de dois furos M3, *Quando* solto o segundo clique, *Então* a UI exibe distância total e `ΔX/ΔY/ΔZ` em mm com precisão `<= 0,1 mm`.

### Épico 2 — Eletrônica Dual, Catálogo e ERC v2 (`Eixo C/D`)

- **US-04 (P1):** Como calouro, quero receber aviso preventivo imediato ao tentar ligar `5V` em pino de `3,3V` ou LED sem resistor, com explicação clara de como corrigir.
  - *Dado* que conecto `Uno:5V` ao `SHT31:SDA` sem *level shifter*, *Quando* o ERC roda, *Então* exibe alerta `CRITICAL` destacando o fio em vermelho e sugere inserir conversor lógico.
- **US-05 (P2):** Como competidora de MNR/IoT, quero escolher qual placa (`Uno` vs `Heltec V3`) recebe cada código e executar ambas simultaneamente.
  - *Dado* que há dois MCUs na bancada, *Quando* atribuo firmwares distintos a cada um e inicio a simulação, *Então* cada controlador mantém seu próprio código e estado de pinos/serial.
- **US-06 (P1):** Como estudante, quero inspecionar tensões e formas de onda usando **Multímetro e Osciloscópio Virtuais** (`ngspice-wasm`).
  - *Dado* que abro o multímetro sobre um divisor de tensão `5V` com dois resistores de `10 kΩ`, *Quando* meço o nó central, *Então* a leitura converge para `2,50 V ± 0,05 V`.

### Épico 3 — Firmware Real e Gravação em Hardware (`Eixo C`)

- **US-07 (P2):** Como competidora, quero compilar código Arduino C++ completo com bibliotecas reais (`Servo.h`, `Wire.h`) via runner isolado `arduino-cli`.
  - *Dado* que escrevi um sketch usando `Servo.h` válido, *Quando* clico em **Compilar Real**, *Então* recebo o `.hex` compilado (ou erro com linha/coluna exata) em `< 15 s` sem bloquear a UI.
- **US-08 (P6):** Como maker, quero gravar o firmware validado direto no meu Arduino/ESP32 físico via **Web Serial USB** sem instalar IDE local.
  - *Dado* que conectei uma placa compatível via USB no Chrome/Edge, *Quando* aprovo a porta serial e clico em **Gravar na Placa**, *Então* o upload inicia e exibe progresso percentual.
- **US-09 (P1):** Como iniciante, quero montar lógica em **Blockly** e ver o código C++ equivalente sendo gerado em tempo real.
  - *Dado* que arrasto um bloco "Se distância < 20 cm", *Quando* inspeciono a aba C++, *Então* o código compilável correspondente aparece sincronizado.

### Épico 4 — CAD 3D Dual e Realismo PBR (`Eixo A/B`)

- **US-10 (P3):** Como projetista, quero modelar peças com **CSG Visual** e alternar para **Code-CAD** com sliders `param()` automáticos.
  - *Dado* que modelei um suporte no modo Visual, *Quando* clico em **Visual → Código**, *Então* recebo código limpo reproduzindo o mesmo volume com tolerância `<= 0,5%`.
- **US-11 (P2):** Como usuária de impressão 3D e laser, quero inspecionar overhangs (`DFM`), exportar **STL watertight** e **DXF/SVG** com compensação de *kerf* e *nesting*.
  - *Dado* que abro o Drone MDF, *Quando* exporto `DXF`, *Então* recebo chapas otimizadas com compensação de feixe aplicada e resumo de aproveitamento.
- **US-12 (P1):** Como aluno em notebook de `8 GB RAM`, quero visualizar placas **`.glb` PBR realistas** mantendo navegação fluida.
  - *Dado* que abri uma cena com 15 componentes `.glb` LOD1, *Quando* orbito a câmera em `1440×900`, *Então* a taxa mantém `>= 45 FPS` e a GPU cai para `0%` após repouso.

### Épico 5 — Ponte ECAD ↔ MCAD e Montagem Mecânica (`Eixo A/D`)

- **US-13 (P3):** Como projetista de braço robótico, quero importar toda a Bancada Eletrônica para o CAD/Montagem e mover/inclinar cada servo livremente em 3D (`G`/`R`) **sem alterar pinos ou fios**.
  - *Dado* que um servo `MG995` está ligado ao pino `D9` na aba Eletrônica, *Quando* o movo para `Y = 95 mm` e `RX = 90°` no CAD, *Então* a *netlist* permanece idêntica e um chicote visual conecta o servo ao controlador.
- **US-14 (P2):** Como competidora, quero verificar em 1 clique se meu robô passa no **Gabarito Oficial** e sem colisões estáticas.
  - *Dado* que meu Mini-Sumô excede `100 mm` de largura por `2 mm`, *Quando* inspeciono o painel de Gabarito, *Então* a caixa fica vermelha indicando violação exata de largura.
- **US-15 (P3):** Como engenheiro de montagem, quero receber alerta se o chicote padrão for curto demais para a posição 3D real da peça.
  - *Dado* que posicionei o sensor a `240 mm` da placa, *Quando* a checagem de chicote executa, *Então* o sistema informa o comprimento mínimo necessário (`>= 240 mm`).

### Épico 6 — Física Multi-Modalidade (`Eixo D`)

- **US-16 (P2):** Como competidora de OBR/Seguidor, quero testar meu robô com ruído de luz ambiente, altura real do sensor e atrito variável do piso.
  - *Dado* que aumento `ambientLightNoisePct` de `0%` para `35%`, *Quando* rodo a pista, *Então* os canais IR exibem flutuação realista e o PID reage de forma mais instável.
- **US-17 (P3):** Como projetista de braço 4-DOF, quero arrastar o alvo IK no 3D e ver se algum servo atinge sobrecarga de torque ao erguer uma peça.
  - *Dado* que coloquei uma carga de `400 g` na ponta de um braço com `SG90`, *Quando* estendo horizontalmente, *Então* a junta acusa sobrecarga de torque e cede fisicamente.
- **US-18 (P4):** Como criadora de drone, quero simular voo 6-DOF alterando ganhos PID, posição da bateria e sentido `CW/CCW` das hélices.
  - *Dado* que inverto uma hélice `CW → CCW` (resultando em `3 CW / 1 CCW`), *Quando* tento decolar, *Então* o drone apresenta torque de guinada desbalanceado visível na física e alerta na calculadora TWR.
- **US-19 (P4):** Como competidora de combate Antweight `454 g`, quero calcular a energia cinética da arma rotativa e testar o impacto em diferentes materiais de chassi.
  - *Dado* que comparo chassi de `PLA` fino vs `UHMW/Alumínio` contra impacto equivalente, *Quando* executo o teste, *Então* o `PLA` atinge maior índice de estresse/fratura estrutural.

### Épico 7 — Liberdade Criativa UGC (`Eixo D`)

- **US-20 (P6):** Como maker, quero criar um **componente customizado** importando um `.glb`, marcando pinos sobre a malha e salvando no meu catálogo privado.
  - *Dado* que enviei um `.glb` válido com `<= 15.000 tris`, *Quando* posiciono 4 pinos e salvo, *Então* a peça aparece imediatamente na minha barra lateral da aba Eletrônica e pode ser fiada.
- **US-21 (P2):** Como capitã, quero desenhar minha própria **pista/arena customizada** com curvas Bézier, rampas, *gaps* e obstáculos, e salvar em `.lacorarena.json`.
  - *Dado* que criei uma pista fechada com 2 *gaps* e 1 rampa de `20°`, *Quando* clico em **Testar Meu Robô Nesta Arena**, *Então* a física `Rapier3D` carrega a nova pista e contabiliza voltas.

### Épico 8 — Contas, Passe LACOR e Assinaturas (`Eixo C`)

- **US-22 (P5):** Como Admin da LACOR, quero emitir um lote de convites semestrais (`2027.1`) para uso com **e-mail pessoal** e revogar um acesso instantaneamente se necessário.
  - *Dado* que revoguei o entitlement de um usuário, *Quando* ele tenta rodar compilação `Pro`, *Então* a API responde `403` mantendo seus projetos anteriores acessíveis em modo leitura.
- **US-23 (P6):** Como usuário externo `Free`, quero ter acesso completo ao **Grupo E** (OLED, LEDs, Buzzer, Passivos) e conseguir exportar meus projetos mesmo sem assinar.
  - *Dado* que minha conta está no plano `Free`, *Quando* monto um circuito com OLED SSD1306 + Uno + LEDs, *Então* todos os recursos do Grupo E funcionam sem paywall.
- **US-24 (P6):** Como assinante que cancelou a assinatura, quero preservar meus projetos intactos em modo somente leitura.
  - *Dado* que meu período pago expirou após o *grace period*, *Quando* faço login, *Então* nenhum projeto foi apagado e posso baixá-lo em `.lacorproj.json`.

---

## 3. Casos de Uso Ponta a Ponta (`UC-01` a `UC-10`)

### `UC-01` — Diagnóstico e Correção de Circuito MNR 2026 (`5V ↔ 3,3V`)
- **Atores:** Lucas (P1). **Pré-condição:** projeto novo com `Arduino Uno R3`, `Heltec V3` e `SHT31`.
- **Fluxo Principal:** (1) Conecta pinos I²C; (2) ERC detecta `ERC_LOGIC_LEVEL_MISMATCH` (`5V` no `SHT31`/`Heltec`); (3) Usuário insere `Level Shifter 4ch` e corrige fiação; (4) ERC fica verde; (5) Compila firmware e valida leitura no OLED/Serial; (6) Exporta Checklist Pré-Energização.
- **Pós-condição:** circuito validado logicamente e salvo no `.lacorproj.json` v2.

### `UC-02` — Braço Robótico 4-DOF com Reposicionamento Livre sem Perder Conexões
- **Atores:** Rafael (P3). **Pré-condição:** Uno R3 + 4 servos MG995 + fonte externa `6V` testados na aba Eletrônica (ERC OK).
- **Fluxo Principal:** (1) Modela base e 3 elos em CAD 3D; (2) Clica em `Mostrar Bancada` (`🔒 Pinos/Fios travados`); (3) Usa gizmo (`G`/`R`) e trena (`M`) para posicionar cada servo nas juntas 3D reais; (4) Envia para `Montagem 3D`, define 4 juntas `revolute_servo` com limites; (5) Checa comprimento de chicotes; (6) Na `Arena 3D`, testa alvo IK erguendo bloco de `150 g` e verifica se algum servo superaquece.
- **Fluxo Alternativo:** se um `SG90` ceder por falta de torque, usuário troca por `MG995` sem refazer os elos.

### `UC-03` — Chassi Paramétrico em Code-CAD + Pacote de Fabricação Laser/FDM
- **Atores:** Marina (P2). **Pré-condição:** chassi em modo Visual ou Code-CAD.
- **Fluxo Principal:** (1) Ajusta parâmetros `largura`, `espessura`, `entreEixos` via sliders `param()`; (2) Verifica DFM (overhangs) e centro de massa; (3) Exporta `STL watertight` (peças impressas) + `DXF` com *kerf* `0,15 mm` e *nesting* (chapas MDF/acrílico) + `BOM` completa.

### `UC-04` — Criação de Componente Customizado (`Component Forge`)
- **Atores:** Diego (P6). **Pré-condição:** arquivo `.glb` local `< 3 MB`.
- **Fluxo Principal:** (1) Abre `Component Forge`; (2) Faz upload do `.glb` (validador confere triângulos/escala/Y-up); (3) Marca pinos e furos M3 clicando na malha; (4) Anexa script de comportamento em sandbox (opcional); (5) Roda teste automatizado do script; (6) Salva no catálogo privado e usa imediatamente na Bancada.

### `UC-05` — Criação e Teste em Arena OBR Customizada
- **Atores:** Marina (P2). **Pré-condição:** robô seguidor compilado na Montagem 3D.
- **Fluxo Principal:** (1) Abre `Arena Studio Builder`; (2) Desenha traçado Bézier com 2 *gaps* e 3 marcadores verdes; (3) Adiciona rampa de `18°` e obstáculo cilíndrico; (4) Configura iluminação `ambientLightNoisePct = 20%`; (5) Salva `.lacorarena.json` e roda simulação registrando tempo e falhas em CSV.

### `UC-06` — Mini-Sumô 500 g em Malha Fechada (Firmware Real → Física)
- **Atores:** Marina (P2). **Pré-condição:** `asm-sumo-500g-v2` validada no gabarito oficial `100×100 mm · 500 g`.
- **Fluxo Principal:** (1) Compila sketch C++ real via `arduino-cli` Docker; (2) Envia montagem para Arena 3D; (3) Firmware lê `HC-SR04` virtual e aciona ponte H; (4) Compara desempenho com caixa de `450 g` vs `900 g` e analisa queda de tensão da LiPo 2S.

### `UC-07` — Mini-Drone Quadricóptero 6-DOF (Decolagem e Sintonia PID)
- **Atores:** Sofia (P4). **Pré-condição:** `asm-drone-mdf-quad` com `2 CW / 2 CCW` e `TWR >= 1,5`.
- **Fluxo Principal:** (1) Confirma balanço de torque na Montagem 3D; (2) Lança simulação 6-DOF; (3) Aplica rajada de vento lateral; (4) Ajusta ganhos `Kp/Ki/Kd` de atitude até estabilizar *hover*; (5) Testa deslocamento proposital da bateria para entender impacto no CoM.

### `UC-08` — Combate Antweight `454 g` (Energia Rotacional e Seleção de Material)
- **Atores:** Sofia (P4). **Pré-condição:** arma spinner modelada no CAD com inércia real $I$.
- **Fluxo Principal:** (1) Verifica peso no gabarito `454 g`; (2) Simula *spin-up* da arma e lê pico de corrente + energia $E_{\text{rot}}$ (J); (3) Dispara colisão controlada contra alvo teste; (4) Compara índice de estresse entre `PLA`, `PETG`, `UHMW` e `Alumínio 6061`.

### `UC-09` — Gestão Semestral de Convites LACOR (Emissão → Resgate → Revogação)
- **Atores:** Prof. Carlos / Admin (P5) e Lucas (P1).
- **Fluxo Principal:** (1) Admin acessa painel protegido por `2FA`; (2) Gera lote de 25 códigos para `2027.1`; (3) Lucas resgata 1 código usando seu **e-mail pessoal**; (4) Sistema ativa entitlement `lacor_member`; (5) Ao fim do semestre (ou revogação), conta reverte para `Free` mantendo projetos intactos.

### `UC-10` — Migração Segura Local → Nuvem (Continuidade de Laboratório)
- **Atores:** Equipe LACOR (P1/P5).
- **Fluxo Principal:** (1) Aluno trabalha offline no laboratório usando `.lacorproj.json` v2 local; (2) Ao conectar à nuvem, faz upload do arquivo único; (3) API valida schema Zod v4, armazena binários deduplicados por SHA-256 no R2 e cria versão `v1` sincronizada.

---

# 08 — Requisitos Funcionais (`RF`) e Não Funcionais (`RNF`)

Este capítulo consolida o catálogo verificável de **65 Requisitos Funcionais (`RF-001` a `RF-065`)** e **36 Requisitos Não Funcionais (`RNF-001` a `RNF-036`)**, com prioridade **MoSCoW** (`M` = Must, `S` = Should, `C` = Could), release alvo e método objetivo de verificação.

---

## 1. Requisitos Funcionais (`RF-001` a `RF-065`)

### 1.1 Plataforma, Design System, Projetos e Persistência

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-001` | Alternar entre os 4 estúdios (`Eletrônica`, `CAD 3D`, `Montagem 3D`, `Arena 3D`) preservando estado em memória sem perda | M | `v0.1` | Playwright E2E |
| `RF-002` | Salvar, abrir, duplicar e exportar projeto completo em arquivo único `.lacorproj.json` v2 | M | `Beta` | Vitest + E2E |
| `RF-003` | Migrar automaticamente projetos `v1.0` e `.assembly.json` para `v2.0` sem perda de dados | M | `Beta` | Golden Test |
| `RF-004` | Oferecer pilha unificada de **Undo/Redo** (`Ctrl+Z` / `Ctrl+Y`, 100 níveis) em Eletrônica, CAD e Montagem | M | `Beta` | Unit + E2E |
| `RF-005` | Disponibilizar **Hub de Projetos (`Home`)** com busca, tags, miniaturas e templates oficiais por modalidade | M | `V1.0` | Playwright |
| `RF-006` | Disponibilizar **Command Palette (`Ctrl+K`)** e atalhos de teclado configuráveis | S | `V1.0` | Playwright |
| `RF-007` | Suportar temas **Escuro Industrial** e **Claro Laboratório** mantendo contraste WCAG AA | S | `V1.0` | Audit a11y |
| `RF-008` | Permitir recolher e redimensionar painéis laterais persistindo preferências do usuário | M | `V1.0` | Playwright |
| `RF-009` | Disponibilizar ViewCube / botões rápidos de vista (`Frontal`, `Topo`, `Direita`, `Iso`, `Ajustar [F]`) | M | `V1.0` | Playwright |
| `RF-010` | Versionar projetos em nuvem com histórico de snapshots e restauração segura | S | `V1.0` | API + E2E |

### 1.2 Bancada Eletrônica Dual & Motor ERC

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-011` | Alternar instantaneamente entre vista `2D Ortográfica` (escura/clara) e `3D Perspectiva` sobre as mesmas coordenadas em mm | M | `v0.1` | Playwright |
| `RF-012` | Suportar protoboards `170`, `400` e `830` pontos com destaque $O(1)$ de coluna/trilho e *net* completa | M | `V1.0` | Unit + E2E |
| `RF-013` | Acoplar eletricamente componentes inseridos diretamente sobre os furos da protoboard | M | `v0.1` | Golden Test |
| `RF-014` | Editar fios interativamente em 2D/3D com *waypoints*, cores, snap e pré-aviso ERC pré-clique | M | `v0.1` | Playwright |
| `RF-015` | Executar **ERC v2** (22 regras elétricas, térmicas, lógica, I²C, UART e comprimento de chicote) | M | `V1.0` | Unit Suite |
| `RF-016` | Exportar **Checklist Pré-Energização** em Markdown/PDF baseado nos alertas ERC ativos | M | `v0.1` | Unit + E2E |
| `RF-017` | Exibir tooltips didáticos concisos ao passar o mouse em pinos e componentes (sem poluir o viewport) | M | `v0.1` | Playwright |
| `RF-018` | Buscar e filtrar catálogo por nome, categoria, tensão, protocolo e tag de modalidade | M | `v0.1` | E2E |
| `RF-019` | Suportar **Multi-MCU** com código e serial monitor independentes por controlador na mesma bancada | M | `v0.1` | Unit + E2E |
| `RF-020` | Fornecer **Multímetro Virtual** (tensão, resistência, continuidade, corrente) e **Osciloscópio** via `ngspice-wasm` | S | `V2.0` | Unit + E2E |

### 1.3 Firmware, Blocos e Hardware Real

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-021` | Executar `.hex` AVR real a 16 MHz no navegador via `avr8js` (GPIO, PWM, ADC, USART0, Timer1, I²C, SPI) | M | `v0.1` | Integration |
| `RF-022` | Importar arquivo `.hex` externo compilado fora da plataforma | M | `v0.1` | Unit |
| `RF-023` | Compilar sketches Arduino C++ completos com whitelist de bibliotecas em container Docker isolado `arduino-cli` | M | `V1.0` | API + SecTest |
| `RF-024` | Destacar erros de compilação (linha/coluna exatas) diretamente no editor CodeMirror 6 | M | `V1.0` | E2E |
| `RF-025` | Editar lógica em **Blockly** com geração em tempo real de código C++ compilável | M | `V1.0` | Unit + E2E |
| `RF-026` | Gravar firmware compilado diretamente em placas físicas Arduino/ESP32 via **Web Serial API** | S | `V1.0` | Teste HW |
| `RF-027` | Emular **ESP32 / Heltec V3** via `QEMU Espressif` isolado (incluindo OLED e pacote LoRa virtual) | S | `V1.5` | Integration |
| `RF-028` | Executar scripts **MicroPython WASM** no navegador com REPL interativo | C | `V2.0` | Integration |

### 1.4 Estúdio CAD 3D Dual, Fabricação e Realismo `.glb`

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-029` | Modelar sólidos *watertight* via CSG visual (caixa, cilindro, esfera, rampa, *roundedBox*, *hull*, sketch 2D) | M | `v0.1` | Unit WASM |
| `RF-030` | Suportar operações booleanas (`add`, `subtract`, `intersect`), espelhamento, padrões linear/circular e corte por plano (`splitByPlane`) | M | `v0.1` | Unit WASM |
| `RF-031` | Oferecer modo **Code-CAD (JS/TS)** em sandbox isolado com sliders automáticos `param()` e conversão `Visual → Código` | M | `v0.1` | SecTest + Unit |
| `RF-032` | Calcular volume, área superficial, massa por casca + infill, tempo/custo estimado e **Centro de Massa 3D** | M | `v0.1` | Unit Math |
| `RF-033` | Analisar **DFM** para impressão 3D (overhangs `> 45°` destacados em 3D) | M | `v0.1` | Playwright |
| `RF-034` | Importar `.STL` binário/ASCII e exportar `.STL` *watertight* | M | `v0.1` | Unit |
| `RF-035` | Exportar corte a laser **`.DXF` e `.SVG`** com compensação de *kerf* e *nesting* automático em chapas | M | `v0.1` | Unit |
| `RF-036` | Exportar **BOM consolidada** unindo peça CAD + lista de materiais eletrônicos | M | `v0.1` | Unit |
| `RF-037` | Renderizar componentes com pipeline **`.glb` PBR** (LOD0/LOD1) mantendo âncoras validadas contra manifesto | M | `V1.0` | `validate-assets` |
| `RF-038` | Permitir **seleção direta por clique 3D**, reordenação *drag-and-drop* na árvore e **Trena 3D (`M`)** | M | `V1.0` | Playwright |

### 1.5 ECAD ↔ MCAD e Montagem 3D

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-039` | Importar a Bancada Eletrônica no CAD 3D e Montagem 3D com **`Pinos/Fios travados`** | M | `v0.1` | Playwright |
| `RF-040` | Reposicionar e rotacionar livremente peças da bancada em 3D via gizmo (`G`/`R`) ou inputs **sem alterar *netlist*** | M | `v0.1` | Playwright |
| `RF-041` | Renderizar chicotes curvos contínuos e alertar comprimento mínimo de jumper (`ERC_HARNESS_TOO_SHORT`) | M | `V1.0` | Unit + E2E |
| `RF-042` | Acoplar peças com juntas (`fixed`, `revolute_motor`, `revolute_servo`, `prismatic`, `thruster_prop`) e limites angulares | M | `V1.0` | Unit + E2E |
| `RF-043` | Verificar **Gabaritos Oficiais** (Mini-Sumô, Seguidor Pro, OBR, Drone 250 mm, Fairy/Antweight) | M | `V1.0` | Unit |
| `RF-044` | Detectar **colisões estáticas** entre peças não acopladas e calcular **CoM composto + TWR/balanço CW-CCW** | M | `v0.1` | Unit |
| `RF-045` | Gerar vista explodida animada e exportar `.assembly.json` | S | `V1.0` | E2E |

### 1.6 Física Multi-Modalidade & Liberdade Criativa (UGC)

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-046` | Compilar qualquer Montagem 3D para `Rapier3D` em 1 clique com massa, CoM e colisores compostos | M | `V1.0` | Unit + E2E |
| `RF-047` | Simular **Seguidor de Linha** e **OBR Resgate** (IR óptico com altura/luz/ruído, curvas 90°, *gaps*, marcadores verdes, vítimas) | M | `V1.0` | Physics Test |
| `RF-048` | Simular **Mini-Sumô/Sumô** (tração, rampa/transferência de peso, *voltage sag* LiPo, oponente programável) | M | `V1.0` | Physics Test |
| `RF-049` | Simular **MNR / IoT** (câmera fria programável, nós `Heltec` + `SHT31` + `GPS`, telemetria LoRa virtual) | M | `V1.0` | Integration |
| `RF-050` | Simular **Arena FTC Modular** (Mecanum holonômico, elementos dinâmicos, lançador, placar) | M | `v0.1` | Physics Test |
| `RF-051` | Simular **Braços Robóticos 2–6 DOF** (FK/IK interativo, torque real de servo, garra com atrito e envelope 3D) | M | `V1.0` | Physics Test |
| `RF-052` | Simular **Mini-Drones 6-DOF** (empuxo $k_T\omega^2$, torque reativo, efeito solo, vento, PID de atitude) | M | `V1.5` | Physics Test |
| `RF-053` | Simular **Combate Leve `150 g` / `454 g`** (energia rotacional, *spin-up*, impacto e fratura por material) | M | `V1.5` | Physics Test |
| `RF-054` | Fornecer **Editor de Componentes Customizados (`Component Forge`)** (`.glb`, pinos, furos, behavior sandbox) | M | `V1.0` | SecTest + E2E |
| `RF-055` | Fornecer **Editor de Arenas e Pistas (`Arena Studio Builder`)** (Bézier, obstáculos, gatilhos, `.lacorarena.json`) | M | `V1.0` | Unit + E2E |
| `RF-056` | Gravar replay curto (`20 Hz`) e exportar telemetria completa em **CSV** | S | `V1.0` | Unit + E2E |

### 1.7 Contas, Convites LACOR, Licenças, Assinaturas e Admin

| ID | Requisito Funcional | Pri. | Release | Verificação |
| --- | --- | :---: | :---: | --- |
| `RF-057` | Permitir cadastro/login com e-mail pessoal, verificação de e-mail e recuperação de senha segura | M | `V1.0` | API + E2E |
| `RF-058` | Exigir **2FA TOTP** obrigatório para contas com papel `admin` | M | `V1.0` | API Test |
| `RF-059` | Permitir ao Admin emitir, exportar e revogar **Convites Semestrais LACOR** em lote | M | `V1.0` | API + E2E |
| `RF-060` | Limitar o `Passe Semestral LACOR` a **2 sessões simultâneas** com expiração automática semestral | M | `V1.0` | API Test |
| `RF-061` | Aplicar matriz de **entitlements** exclusivamente no servidor (`free`, `lacor_member`, `pro`, `school`, `admin`) | M | `V1.0` | SecTest |
| `RF-062` | Integrar `BillingAdapter` agnóstico com webhooks idempotentes e *grace period* não destrutivo | M | `V1.0` | Contract Test |
| `RF-063` | Manter **Grupo E** (OLED, LEDs, Buzzer, Passivos) 100% liberado no plano `free` | M | `V1.0` | API Test |
| `RF-064` | Permitir exportação completa dos dados do usuário (`.zip`) e exclusão de conta conforme LGPD | M | `V1.0` | API + E2E |
| `RF-065` | Registrar **Audit Log** imutável de ações administrativas, convites e eventos de segurança | M | `V1.0` | API Test |

---

## 2. Requisitos Não Funcionais (`RNF-001` a `RNF-036`)

### 2.1 Desempenho e Hardware Modesto

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-001` | Frame rate em cena típica (15 peças + chassi) em notebook `8 GB RAM` / GPU integrada | **`>= 45 FPS`** (`60 FPS` em GPU dedicada) |
| `RNF-002` | Consumo de GPU com viewport ocioso (render *on-demand*) | **`0%` após ~4 frames** sem interação ou animação |
| `RNF-003` | Tempo de carregamento inicial da SPA (bundle base + cache Edge) | **`<= 2,5 s`** (LCP em banda larga / 4G bom) |
| `RNF-004` | Avaliação CSG `manifold-3d` de peça típica (`<= 30` features) em Web Worker | **`<= 250 ms` p95** (zero freeze na UI) |
| `RNF-005` | Consumo total de RAM da aba em projeto médio | **`<= 450 MB`** (teto absoluto `<= 800 MB`) |
| `RNF-006` | Passo da física `Rapier3D` em Worker | **`120 Hz` fixo** (terrestre/braço), **`240 Hz`** (drone/combate) |

### 2.2 Segurança e Isolamento

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-007` | Isolamento de `arduino-cli` em container efêmero | `non-root`, `--network=none`, `--read-only`, `256 MB RAM`, `0.5 CPU`, `15 s` timeout |
| `RNF-008` | Isolamento de scripts Code-CAD e Component Forge (UGC) | Web Worker sem DOM/`fetch`/`localStorage` + AST guard + watchdog `3–5 s` |
| `RNF-009` | Criptografia de senhas e tokens em repouso | `Argon2id` (senhas), `SHA-256 + pepper` (convites/refresh), TLS 1.3 em trânsito |
| `RNF-010` | Prevenção IDOR e XSS | `100%` das rotas filtradas por `owner_id`, `CSP` estrito, zero `dangerouslySetInnerHTML` |
| `RNF-011` | Segredos e DLP no repositório/CI | `0` segredos, `0` chaves privadas e `0` source maps `.map` em produção |
| `RNF-012` | Gestão de vulnerabilidades | Zero `Critical`/`High` abertos em dependências **runtime** antes de release V1.0 |

### 2.3 Confiabilidade, Memória e Tolerância Numérica

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-013` | Zero vazamento WASM (`manifold-3d` / `Rapier3D`) | Estabilidade após `>= 50` reconstruções consecutivas em teste automatizado |
| `RNF-014` | Zero vazamento WebGL (`geometries`/`textures`) | Descarte completo verificado via `renderer.info.memory` ao trocar abas |
| `RNF-015` | Tolerância de cálculo de massa no CAD | Erro **`<= ±1%`** em relação à fórmula analítica $m = \rho \cdot V_{\text{ef}}$ |
| `RNF-016` | Tolerância de alinhamento de âncora `.glb` | Desvio **`<= 0,15 mm`** entre nó `pin_*` da malha e manifesto JSON |
| `RNF-017` | Recuperação contra falha do backend / perda de rede | Trabalho local preservado em `IndexedDB` + exportação offline sempre disponível |
| `RNF-018` | Backup e restauração de banco em nuvem | Backup diário criptografado (`RPO <= 24 h`, `RTO <= 2 h`), teste mensal de restore |

### 2.4 Usabilidade, Acessibilidade e Compatibilidade

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-019` | Navegadores suportados | Chrome, Edge e Firefox (2 últimas versões estáveis; Web Serial em Chrome/Edge) |
| `RNF-020` | Resoluções mínimas sem sobreposição de HUD | **`1280×720`** (notebooks de escola) e **`1440×900`** (padrão QA) |
| `RNF-021` | Contraste e acessibilidade básica | `WCAG 2.1 AA` (`>= 4.5:1` em texto UI), navegação por teclado em menus e diálogos |
| `RNF-022` | Piso tipográfico | Nenhum texto interativo abaixo de `12px`; nenhum metadado abaixo de `11px` |
| `RNF-023` | Idioma | Português (Brasil) canônico na V1.0 com estrutura preparada para `i18n` (`en-US` futuro) |
| `RNF-024` | Clareza pedagógica | Todo erro ERC/DFM/Gabarito informa *Causa*, *Risco Físico* e *Como Corrigir* |

### 2.5 Licenciamento, Legal, Escalabilidade e Observabilidade

| ID | Requisito | Meta / SLA Objetivo |
| --- | --- | --- |
| `RNF-025` | Política de licenças cliente | **Zero** `GPL`/`LGPL`/`AGPL`/`SSPL`/`EUPL` no bundle web (gate CI bloqueante) |
| `RNF-026` | Rastreabilidade SBOM | CycloneDX 1.5 regenerado e validado a cada release |
| `RNF-027` | Privacidade e LGPD | Minimização, exportação `.zip`, exclusão em 30 dias, zero trackers de terceiros |
| `RNF-028` | Propriedade intelectual | Termos revisados por advogado brasileiro (Lei 9.609/1998) e marca LACOR formalizada |
| `RNF-029` | Escala horizontal do compilador | `worker-compile` stateless escalável por adição de réplicas sem downtime da API |
| `RNF-030` | Latência de API REST comum (`GET/PUT` metadados) | **`<= 150 ms` p95** |
| `RNF-031` | Latência de compilação `arduino-cli` em fila normal | **`<= 8 s` mediana / `<= 15 s` timeout máximo** |
| `RNF-032` | Logs e privacidade operacional | JSON estruturado sem senhas, tokens ou código-fonte completo em logs |
| `RNF-033` | Portabilidade Local ↔ Nuvem | Mesmos contratos rodando em SQLite/FS local ou Postgres/R2 via adaptadores |
| `RNF-034` | Cobertura mínima de testes de núcleo | **`>= 80%`** em `circuit-core`, `cad-kernel`, `physics-arena` e `api` auth/entitlements |
| `RNF-035` | Estabilidade de CI | **100% dos PRs** para `main` passam em `licenses`, `dlp`, `test`, `typecheck`, `build` e `validate-assets` |
| `RNF-036` | Rastreabilidade de IA e qualidade | Toda mudança visual exige captura e aprovação no Scorecard do Capítulo 09 |

---

# 09 — Protocolo de Conferência Visual e Qualidade para IAs (Visual QA Harness)

Build passar não prova que a interface é boa, que uma peça não está flutuando, que um fio não atravessa uma placa ou que a física funciona em movimento contínuo. Este capítulo estabelece o **protocolo objetivo e reproduzível** para que agentes de IA (e revisores humanos) verifiquem **visual, geometrica, física e mecanicamente** o **Lab LACOR Modder3D** com rigor máximo.

---

## 1. Pirâmide de Verificação em 6 Camadas

```mermaid
flowchart TB
    L6["Camada 6: Seguranca, DLP, Licencas e SBOM\n(check-licenses, check-dlp, npm audit, sandbox escape)"]
    L5["Camada 5: Auditoria Visual Perceptual + Video\n(Playwright 6 angulos + Scorecard 100 pts + MP4)"]
    L4["Camada 4: Invariantes Fisicos e Telemetria\n(Massa, CoM, Torque, TWR, Energia, PID, Fratura)"]
    L3["Camada 3: Golden Projects Ponta a Ponta\n(Eletronica -> CAD -> Montagem -> Arena)"]
    L2["Camada 2: Integracao WASM e Zero-Leak\n(avr8js, manifold-3d 50x, Rapier3D, GLB anchors)"]
    L1["Camada 1: Unitarios de Nucleo\n(Union-Find, ERC, Math, Schemas Zod, Compilador)"]

    L1 --> L2 --> L3 --> L4 --> L5 --> L6
```

**Regra de evidência distinta:** nunca misture evidências — `build` verde não comprova `runtime`; `unit test` não comprova `render WebGL`; uma foto estática não comprova `movimento contínuo`; logs de áudio não comprovam `audibilidade`.

---

## 2. Contrato de Hooks de Inspeção Determinística (`__LACOR_*_DEBUG__`)

Para que scripts Playwright capturem estados exatos sem depender de *timers* frágeis ou cliques aleatórios em coordenadas de tela, cada estúdio expõe uma interface de diagnóstico *somente em desenvolvimento/teste*:

| Estúdio | Hook Global | Operações Determinísticas Obrigatórias |
| --- | --- | --- |
| **Eletrônica** | `window.__LACOR_DEBUG__` | `loadPreset`, `setViewMode('2d'\|'3d')`, `setTheme2d`, `setCamera(pos, target)`, `startSim`, `getErcAlerts`, `getPerfStats` |
| **CAD 3D** | `window.__LACOR_CAD_DEBUG__` | `loadPreset`, `setCadMode`, `setSliceEnabled`, `setSyncWorkbench`, `setWorkbenchPartPose`, `setParam`, `setCameraPreset`, `getState` |
| **Montagem 3D** | `window.__LACOR_ASSEMBLY_DEBUG__` | `selectPreset`, `setSpinPreview`, `setOverlay`, `setCamera(pos, target)`, `getAnalysis` |
| **Arena 3D** | `window.__LACOR_ARENA_DEBUG__` | `setScenario`, `loadCompiledAssembly`, `setConfig`, `stepFrames(n)`, `setCameraMode`, `fireBall`, `getTelemetry`, `getPerfStats` |

*(No build final de produção `import.meta.env.PROD`, os hooks de debug são mantidos enxutos ou desativados via feature flag de QA para não expor estado interno desnecessário.)*

---

## 3. As 6 Classes Obrigatórias de Captura Visual (Playwright)

Toda entrega que altere renderização 3D, layout, componentes ou física **deve** capturar e inspecionar visualmente (via leitura direta da imagem, nunca apenas "arquivo gerado") as classes pertinentes:

| # | Classe de Captura | Enquadramento / Resolução | O Que a IA Deve Procurar Ativamente |
| :---: | --- | --- | --- |
| **1** | **3/4 Isométrica Geral** | `1440×900` (e `1280×720` em mudanças de UI) | Proporções reais, sombras de contato, hierarquia de cores, área útil do canvas `>= 82%`, zero sobreposição de HUD |
| **2** | **Ortográfica Top-Down (2D)** | Vista travada `90°` (`dark` e `light`) | Clareza de trilhas/protoboard, contraste dos fios, badges legíveis, polaridade `+`/`-`, zero rótulo cortado |
| **3** | **Macro Close-Up de Conexão / Junta** | Distância curta sobre pinos, Dupont, eixo de motor ou suporte em L | **Zero peça flutuando**, pino entrando no furo correto, eixo centralizado no hub da hélice, fios saindo verticalmente sem atravessar PCB |
| **4** | **Corte / Vista Explodida / DFM** | `splitByPlane` ativo ou overlay DFM | Paredes fechadas (*watertight*), espessura real coerente, overhangs vermelhos apenas nas faces `> 45°` |
| **5** | **Inspeção de Gabarito & CoM** | Wireframe oficial visível cobrindo toda a peça | Toda a caixa do gabarito enquadrada sem corte, esfera CoM + prumo dentro da base de apoio |
| **6** | **Sequência Multi-Frame / Vídeo MP4** | `>= 3` frames em tempos `t0, t1, t2` ou `.mp4` `1280×720 @ 30fps` | Comprova movimento contínuo real (rodas girando, LED piscando, servo varrendo, robô seguindo linha, drone estabilizando, colisão empurrando caixa) |

---

## 4. Scorecard Objetivo de Qualidade Visual (100 Pontos)

Uma entrega visual **só é aprovada** com pontuação **`>= 85/100`** e **zero violação nos 10 Gates Bloqueantes**:

| Critério | Peso | Como Medir Objetivamente |
| --- | :---: | --- |
| 1. **Apoio Físico e Alinhamento Geométrico** (zero peça flutuando ou *clipping* indevido) | **20** | Inspeção Macro Close-Up + `collisions === 0` em presets oficiais |
| 2. **Legibilidade de UI, Tipografia e Zero Sobreposição de HUD** | **15** | Conferência em `1440×900` e `1280×720`; nenhum texto `< 11px` ou truncado sobre outro controle |
| 3. **Disciplina do Design System (Regra 90/8/2)** | **15** | Neutros dominam, 1 única cor primária, semânticas apenas em alertas reais |
| 4. **Realismo de Materiais PBR e Iluminação de Estúdio** | **15** | Separação de silhueta (*rim light*), brilho metálico vs. fosco coerente, sombras suaves no chão |
| 5. **Fidelidade de Fiação, Pinos e Serigrafia** | **10** | Cores distintas, curvas suaves sem atravessar sólidos, serigrafia nítida em close-up |
| 6. **Precisão de Física / Telemetria / Gabarito** | **10** | Valores visuais no painel batem com o cálculo analítico e com o estado da cena |
| 7. **Orçamento de Performance e Memória** | **10** | `renderer.info` dentro do budget (`<= 65k tris`, `<= 96 MB` VRAM, `<= 150 draw calls`) |
| 8. **Limpeza de Console e Runtime** | **5** | **`0` `console.error`**, **`0` `pageerror`**, **`0` WebGL warnings graves** |

### 10 Gates Bloqueantes Automáticos (Qualquer Falha = Reprovação Imediata)

1. `consoleErrors.length > 0` ou `pageErrors.length > 0`
2. Qualquer peça flutuando no ar (ex.: sensor fora do deck sem suporte) em close-up
3. Qualquer eixo de motor/roda desalinhado do hub da hélice/pneu
4. Qualquer texto de HUD sobrepondo botões ou bordas da janela em `1440×900` ou `1280×720`
5. Qualquer `NaN` / `Infinity` em telemetria, massa, CoM ou posição
6. Qualquer `collisions.length > 0` em preset oficial de montagem
7. Qualquer falha nos testes de `zero-leak` WASM (50 rebuilds) ou `renderer.info.memory`
8. Qualquer asset `.glb` excedendo `15.000 tris` ou com âncora `pin_*` desviada `> 0,15 mm`
9. Qualquer violação de `npm run check:licenses` ou `npm run check:dlp`
10. Qualquer falha na CI do GitHub Actions na branch `main`

---

## 5. Checklist Anti-"UI Genérica de IA"

Antes de aprovar qualquer tela nova ou refatorada, a IA deve responder honestamente **NÃO** a todas as perguntas abaixo (se qualquer resposta for **SIM**, refatorar antes de encerrar):

- [ ] Há mais de uma cor forte competindo por atenção em botões que não são alerta de erro/aprovação?
- [ ] Existem três ou mais níveis de borda aninhada (*card dentro de card dentro de seção*)?
- [ ] O título do topo exibe nome de biblioteca ou texto promocional desnecessário em vez do nome do projeto e ação principal?
- [ ] Algum valor numérico (massa, corrente, posição) "treme" de largura ao atualizar em tempo real por falta de `tabular-nums`?
- [ ] Algum componente 3D parece apenas um cubo liso colorido sem chanfro, terminal ou textura de material?
- [ ] O canvas 3D ficou menor que `65%` da largura da tela por excesso de barra lateral fixa?
- [ ] Um usuário iniciante abriria essa tela sem entender onde clicar primeiro?

---

## 6. Validação Automática de Assets `.glb` (`scripts/validate-assets.mjs` — Onda 5)

Todo novo arquivo `.glb` adicionado ao catálogo será verificado automaticamente no CI antes do merge:

1. **Formato e tamanho:** glTF 2.0 binário válido, `<= 260 KB` (placas) / `<= 90 KB` (sensores) / `<= 25 KB` (passivos).
2. **Orçamento geométrico:** contagem de triângulos dentro dos limites da tabela do Capítulo 02.
3. **Orientação canônica:** `minY` próximo de `0,0 mm ± 0,2 mm` e dimensões batendo com `manifest.physical.dimensionsMm` (`± 1,0 mm`).
4. **Integridade de âncoras:** cada `pin.id` declarado no manifesto JSON existe como nó `pin_<id>` no `.glb` com erro posicional `<= 0,15 mm`.
5. **Provenance:** presença obrigatória de entrada correspondente no `assets/PROVENANCE.json` informando origem, autor e licença.

---

## 7. Disciplina de Segurança e Evidência nas Auditorias de IA

1. **Vetores de Escape de Sandbox (Executados no CI):** suíte de testes tentando acessar `window`, `document`, `fetch`, `WebSocket`, `globalThis.process`, `eval`, `Function`, `constructor.constructor` e loops infinitos (`while(true)`) no Code-CAD e no sandbox UGC.
2. **Segurança Docker `arduino-cli`:** testes de integração tentando `#include "/etc/passwd"`, `#include "../secret.h"`, exfiltração de rede e alocação excessiva de RAM — todos devem falhar de forma contida.
3. **Regra das Duas Tentativas:** se o mesmo teste ou erro visual falhar **duas vezes consecutivas**, a IA deve **parar de repetir comandos equivalentes**, investigar a causa raiz real nos logs/geometria/estado e corrigir estruturalmente.
4. **Relatório Honesto:** todo resumo final cita o comando executado, exit code, métricas medidas, links para as capturas inspecionadas e **limitações conhecidas restantes** — jamais afirmação genérica de "100% perfeito".

---

# 10 — Plano de Ação por Ondas (Ondas 4–9), Riscos e KPIs

Este capítulo transforma toda a especificação em um **plano executável, sequenciado por dependências reais**, partindo exatamente da base já entregue (`main` @ `697b885`: Ondas 1, 2 e 3 concluídas) até o Produto Final V2.0.

---

## 1. Visão Geral das Ondas de Execução

| Onda | Versão Alvo | Foco Principal | Duração Estimada *(indicativa)* | Dependência |
| --- | :---: | --- | :---: | --- |
| **Onda 4** | `v0.5` | **Fundação Pro:** Segurança npm (`zod`/`vitest`), `.lacorproj.json` v2, Design System `@lacor/ui`, Undo/Redo global e seleção direta 3D | 3–4 semanas | Base `697b885` |
| **Onda 5** | `v0.7` | **Salto de Realismo 3D:** Pipeline `.glb` PBR, `validate-assets.mjs`, 50+ peças, trena 3D (`M`), chicotes Dupont/JST/XT60 | 4–5 semanas | Onda 4 |
| **Onda 6** | `v0.9` *(Beta)* | **Backend & Compilação Real:** `apps/api` (Fastify + Postgres/SQLite + R2), Auth + 2FA, **Passe Semestral LACOR**, `worker-compile` (`arduino-cli`) | 5–6 semanas | Onda 4 |
| **Onda 7** | **`V1.0` Oficial** | **Produto Completo:** 80+ peças, ERC v2 (22 regras), **Braço Robótico FK/IK**, OBR Resgate, **Component Forge**, **Arena Studio Builder**, `BillingAdapter` | 6–8 semanas | Ondas 5 e 6 |
| **Onda 8** | `V1.5` | **Aéreo, Combate & ESP32:** Drones 6-DOF (PID atitude/vento), Combate `150 g`/`454 g` (energia rotacional/fratura), `worker-qemu` ESP32 | 5–6 semanas | Onda 7 |
| **Onda 9** | `V2.0` | **Escala & Ecossistema:** 150+ peças, `ngspice-wasm` (Multímetro/Osciloscópio), `MicroPython WASM`, Tauri v2 opcional, hooks de Turmas | 6+ semanas | Onda 8 |

---

## 2. Detalhamento Executivo de Cada Onda

### Onda 4 — Fundação Pro & Higiene Técnica (`v0.5`)

- **Bloco 4A — Higiene de Segurança & Arquivo Único:**
  - Upgrade controlado de `zod` (`3.24.2 → 4.x`) e `vitest` (`3.2.7 → 5.x`) zerando os alertas críticos/altos do Dependabot.
  - Implementação do schema unificado **`.lacorproj.json` v2** + `migrateV1ToV2()` + persistência em `IndexedDB` (múltiplos projetos locais, renomear, duplicar, thumbnail).
- **Bloco 4B — Design System `@lacor/ui` (Eixo A):**
  - Tokens neutros (Regra `90/8/2`), fontes auto-hospedadas `Inter` + `JetBrains Mono` (`tabular-nums`), TopBar minimalista `44 px`, painéis retráteis (`[Tab]`), tema claro/escuro e `Command Palette (Ctrl+K)`.
  - **Hub de Projetos (`Home`)** substituindo abertura abrupta em cena carregada.
- **Bloco 4C — Manipulação Direta & Undo/Redo:**
  - Command Stack unificado (`100` níveis) em Eletrônica, CAD e Montagem.
  - Raycasting de clique direto 3D no CAD e na Montagem + ViewCube no canto + reordenação *drag-and-drop* na árvore CSG.
- **Critério de Saída (DoD):** zero vulnerabilidades `High/Critical` em runtime, Scorecard Visual `>= 85/100` em `1440×900` e `1280×720`, CI verde e 100% dos Golden Projects migrando `v1 → v2`.

### Onda 5 — Pipeline `.glb` PBR & Expansão para 50+ Peças (`v0.7`)

- **Entregas:**
  - Pipeline automatizado de conversão/compressão (Meshopt + KTX2/WebP) + script `scripts/validate-assets.mjs` no CI.
  - Primeiros 20 assets `.glb` PBR prioritários (Uno R3, Nano, ESP32 DevKit, Heltec V3, Protoboard, SHT31, HC-SR04, OLED, L298N, TB6612FNG, MG995, SG90, N20, FA-130, TT, LiPo 2S/3S, rodas Slick/Off-Road/Mecanum, hélices).
  - Terminais físicos Dupont / JST-XH / XT60 nas curvas de fios + `ContactShadows` + HDRI calibrado.
  - **Trena / Paquímetro 3D (`M`)** e checagem de comprimento mínimo de chicote (`ERC_HARNESS_TOO_SHORT`).
  - Catálogo ampliado de `21 → 50+` peças com mecânica básica (perfis, espaçadores M3, rolamentos, parafusos).
- **Critério de Saída (DoD):** `<= 65k tris` e `<= 96 MB` VRAM em cena completa; `>= 45 FPS` medidos em notebook modesto; `0` falhas em `validate-assets.mjs`.

### Onda 6 — Backend, Contas, Passe LACOR & Compilação Real (`v0.9` Beta)

- **Entregas:**
  - `apps/api` (Fastify + Drizzle + `StorageAdapter` SQLite/Postgres + `BlobAdapter` FS/R2) com todas as rotas do Capítulo 03.
  - Auth segura (`Argon2id`, cookies `HttpOnly`, rotação de refresh, `2FA TOTP` para Admin, anti-IDOR e `audit_logs`).
  - **Painel Admin do Passe Semestral LACOR:** emissão em lote por e-mail pessoal, resgate único, limite de 2 sessões simultâneas, renovação e revogação instantânea.
  - `apps/worker-compile` + fila BullMQ/Redis subindo containers efêmeros `arduino-cli` (`--network=none`, `--read-only`, `256 MB`, `15 s`).
  - Sincronização nuvem do `.lacorproj.json` v2 + botão **Gravar via Web Serial USB** para Arduino.
- **Critério de Saída (DoD):** suite de segurança anti-IDOR e sandbox escape `arduino-cli` passando; teste real de ponta a ponta compilando sketch com `Servo.h` e `Wire.h` e rodando no `avr8js`.

### Onda 7 — Lançamento **`V1.0` Oficial**

- **Entregas:**
  - Catálogo em **80+ peças** + **ERC v2 completo (22 regras)** + **Blockly → C++** integrado ao compilador real.
  - **Braço Robótico Multi-DOF (FK/IK interativo)** com torque real de servo, garra com atrito e envelope de trabalho 3D.
  - **OBR Resgate** (curvas `90°`, *gaps*, marcadores verdes, obstáculos, vítimas) + **MNR/IoT** (câmera fria + nós virtuais `Heltec` + `SHT31` + `GPS`).
  - **Editor de Componentes Customizados (`Component Forge` v1)** e **Editor de Arenas (`Arena Studio Builder` v1)**.
  - `BillingAdapter` agnóstico com webhooks idempotentes (preços configuráveis posteriormente) + controles LGPD (exportação `.zip` / exclusão).
  - Conclusão da revisão jurídica (Lei 9.609/1998, `LACOR_AUTHORIZATION_CHECKLIST.md`, Termos de Uso e Política de Privacidade).
- **Critério de Saída (DoD):** Beta testado com equipe real da LACOR (mínimo 1 ciclo de treinamento completo); backup/restore testado; Scorecard Visual `>= 90/100`; zero bloqueios jurídicos abertos.

### Onda 8 — Drones 6-DOF, Combate Leve e ESP32 Real (`V1.5`)

- **Entregas:**
  - **Simulador de Mini-Drones 6-DOF:** empuxo quadrático, torque reativo `CW/CCW`, efeito solo, vento, queda LiPo e PID de atitude em cascata.
  - **Arena de Combate Leve (`150 g` / `454 g`):** arena fechada em policarbonato, energia rotacional de armas ($E = \frac{1}{2}I\omega^2$), *spin-up*, impacto e fratura por material.
  - `apps/worker-qemu` com **QEMU Espressif** para emulação real de `ESP32` / `Heltec V3` via WebSocket (inclusive comunicação LoRa virtual).
- **Critério de Saída (DoD):** física estável a `240 Hz` sem `NaN`/explosão de contatos; isolamento de rede validado no runner QEMU.

### Onda 9 — Ecossistema `V2.0`

- **Entregas:**
  - Catálogo expandido para **150+ peças** (sensores avançados, BMS, encoders magnéticos, polias GT2).
  - **`ngspice-wasm` (*lazy load*)** com Multímetro Virtual e Osciloscópio de 2 canais.
  - **`MicroPython WASM`** com REPL integrado.
  - Empacotamento desktop opcional (**Tauri v2**, ~15 MB) para escolas/laboratórios offline.
  - Hooks de **Turmas / Desafios Compartilhados** e **Copiloto IA Socrático** via `AIProxy` seguro no backend (sempre opcional e com chaves no servidor).

---

## 3. Matriz de Riscos e Mitigações

| Risco | Prob. | Impacto | Mitigação Preventiva | Plano de Contingência |
| --- | :---: | :---: | --- | --- |
| **1. Queda de FPS em notebooks modestos com PBR + física** | Alta | Alto | Budgets rígidos de LOD/VRAM, `InstancedMesh`, render *on-demand* e modo *Economia de Bateria/GPU* | Desativação automática de sombras de alta resolução e `transmission` em GPUs lentas |
| **2. Custo de VPS / RAM com muitos compiladores simultâneos** | Média | Alto | `avr8js` no cliente resolve o comum; fila BullMQ com concorrência limitada e containers de `256 MB` com timeout `15 s` | Autoscale vertical planejado ou worker secundário sob demanda |
| **3. Escape de sandbox (`arduino-cli` / Code-CAD / UGC)** | Baixa | Crítico | Docker `non-root` + `--network=none` + `--read-only`; AST guard + Worker sem DOM; testes automáticos de escape no CI | Bloqueio imediato do runner e quarentena do job/script ofensivo |
| **4. Vazamento de memória WASM (`manifold` / `Rapier`)** | Média | Alto | `.delete()` / `.free()` determinístico + teste automatizado de `50` rebuilds no CI | Recriação programada do Web Worker caso heap exceda limite |
| **5. Bloqueio jurídico / marca LACOR antes de monetizar** | Média | Alto | Concluir `LACOR_AUTHORIZATION_CHECKLIST.md` e revisão jurídica brasileira (Lei 9.609/1998) antes de lançar comercialmente | Opção de marca comercial desvinculada da identidade institucional se necessário |
| **6. Perda de confiança na precisão da física/eletrônica** | Média | Alto | Avisos claros de que simulação ≠ certificação física; validação comparada contra bancada real com a equipe da LACOR | Ajuste calibrado de constantes (atrito, $R_{\text{int}}$, torque) com dados reais medidos |
| **7. *Scope creep* travando o lançamento da V1.0** | Alta | Alto | Divisão rígida em ondas (`V1.0` fecha sem esperar `ngspice`/Combate/QEMU que ficam em `V1.5`/`V2.0`) | Priorização MoSCoW estrita (`Must` primeiro, `Should/Could` adiáveis) |

---

## 4. Indicadores de Sucesso (KPIs Técnicos e de Produto)

*(Nenhum KPI envolve preços ou metas financeiras inventadas — foco em qualidade, engenharia e adoção.)*

| Categoria | Indicador (KPI) | Meta V1.0 |
| --- | --- | :---: |
| **Desempenho** | FPS p50 em cena padrão (`8 GB RAM`, GPU integrada) | `>= 45 FPS` |
| **Desempenho** | Tempo de compilação `arduino-cli` (p95) | `<= 12 s` |
| **Qualidade Visual** | Pontuação no Scorecard Visual (Capítulo 09) | `>= 90 / 100` |
| **Confiabilidade** | Taxa de *crash* / `NaN` / vazamento WASM em sessão de 30 min | `0%` |
| **Segurança** | Vulnerabilidades `Critical`/`High` em deps **runtime** | `0` |
| **Segurança** | Violações de licença GPL/LGPL/AGPL no bundle cliente | `0` |
| **Engajamento Didático** | % de alunos da LACOR concluindo circuito + CAD + Arena no 1º treinamento | `>= 80%` |
| **Qualidade de Ensino** | Redução qualitativa de erros de ligação em bancada física (pesquisa pós-aula) | Medida em relatório semestral |

---

## 5. Próxima Ação Recomendada Imediata (`Onda 4A`)

Para começar a executar este Masterplan de forma segura e com alto retorno imediato, o próximo sprint recomendado é a **Onda 4A**:

1. Resolver os **PRs do Dependabot** (`zod` → `4.x` e `vitest` → `5.x`) em branch própria garantindo 100% dos testes e `typecheck` verdes.
2. Criar o contrato unificado **`.lacorproj.json` v2** + `migrateV1ToV2()` + persistência em `IndexedDB` (múltiplos projetos locais).
3. Iniciar a extração do **`@lacor/ui`** (tokens neutros `90/8/2`, fontes `Inter` + `JetBrains Mono`, TopBar minimalista `44 px`) para eliminar de vez a aparência de protótipo logo na primeira tela.
