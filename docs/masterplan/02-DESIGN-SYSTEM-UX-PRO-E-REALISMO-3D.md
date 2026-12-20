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
