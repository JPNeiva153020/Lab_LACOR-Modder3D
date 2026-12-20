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
