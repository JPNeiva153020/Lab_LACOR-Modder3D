# 04 — Design Minucioso (2D ↔ 3D), Modelador 3D Dual e Ponte de Física (`Rapier3D`)

**Última atualização:** 14/12/2026

## 1. Diretriz Visual & Alternância Nativa Plano 2D ↔ 3D

O objetivo é estética de **ferramenta de engenharia de precisão** (Onshape / Fusion / KiCad / Blender / Linear) — nunca "dashboard HTML genérico de IA":

- **Canvas ocupa ~85% da viewport** com grade milimétrica infinita em shader (`1 mm`, `5 mm`, `2,54 mm`), barras compactas e números tabulares (`tabular-nums`).
- **Anatomia minuciosa dos componentes:** PCB de `1,6 mm` com máscara de solda PBR, serigrafia legível em alta resolução (`GND`, `5V`, `3V3`, `IOREF`, `A4/SDA`, `A5/SCL`), conectores USB metálicos, headers em passo exato `2,54 mm`, resistores com **faixas de cor dinâmicas**, LEDs com emissão proporcional à corrente, servo com eixo/horn articulado, OLED com pixels reais e fios 3D em curvas Catmull-Rom com terminais de jumper.
- **Alternância nativa `2D ↔ 3D` sobre a mesma Fonte de Verdade em milímetros:**
  - **Modo 3D:** câmera Perspectiva orbitável + malhas PBR 3D + fios em arco 3D.
  - **Modo 2D:** câmera Ortográfica travada top-down + camada de serigrafia/pinout em alto contraste + fios em roteamento ortogonal limpo (`90°/45°`).
  - Nenhuma conexão se perde na troca porque ambos leem as mesmas coordenadas `(X, Z)` e `PinAnchors`.

---

## 2. Pipeline de Produção de Assets 3D (`.glb`)

- **Formato:** glTF 2.0 binário (`.glb`) com compressão Meshopt/Draco, unidade `1 unidade = 1 mm`, eixo `Y-up`, base em `Y = 0`.
- **Orçamento para PCs modestos:** peça simples `< 1.500 triângulos / < 50 KB`; placa complexa `< 6.000 triângulos / < 250 KB`; textura de serigrafia máxima `512×512 WebP`; `InstancedMesh` para peças repetidas.
- **Autoria interna:** datasheets oficiais + geração paramétrica (usando **`Sculta` GPL-3.0 apenas externamente** na máquina de autoria ou Blender/procedural TS — somente os `.glb` autorais entram no repositório comercial).
- **Âncoras embutidas no `.glb`:** nós nomeados (`pin_*`, `mount_hole_*`, `shaft_axis`) validados automaticamente no CI contra o manifesto JSON.

---

## 3. Modelador 3D Dual (`Manifold-3D`, Apache-2.0)

Ambos os modos operam sobre a **mesma Árvore Paramétrica (Feature/CSG Graph)** executada em Web Worker isolado com gerenciamento explícito de memória WASM (`.delete()` ao final de cada avaliação) e transferência zero-copy (`Float32Array` / `Uint32Array`) para o `Three.js`:

1. **Modo Visual Completo:**
   - Criação: caixa/retângulo, cilindro, esfera, prisma/rampa (lâmina de sumô), extrusão 2D, texto 3D em relevo.
   - Transformação: gizmos 3D (mover, rotacionar, escalar em mm), espelhar, alinhar/snap magnético.
   - Operações Sólidas (*watertight*): **Conectar/Unir** (`add`), **Cortar/Subtrair** (`subtract`), **Interseção** (`intersect`), **Fatiar** (`splitByPlane` + `decompose`), **Aparar** (`trimByPlane`) e **Encaixe Automático de Eletrônica** (gera recorte + furos reais com folga de impressão `0,3 mm` puxados do manifesto do componente).
   - Materiais e Densidades: PLA (`1,24 g/cm³`), PETG (`1,27`), ABS (`1,04`), Acrílico (`1,18`), MDF (`0,75`), Alumínio (`2,70`), Aço/Lastro (`7,85`) + controle de perímetros (`wallMm`) e preenchimento (`infill %`).
2. **Modo Code-CAD (JS/TS Simplificado c/ Seletores Semânticos):**
   - Sintaxe fluente amigável para alunos e IAs (`cad.box(...).chamfer("vertical_edges", 6).cut(...).mountCutout("board.arduino.uno", { onFace: "top" }).slice("Z", 0)`).
   - Todo `param("Nome", valor, { min, max, step })` gera controles/sliders automáticos na interface.
   - Conversão **Visual → Code-CAD** para ensino progressivo.

### Cálculo Automático de Massa, Infill, Centro de Massa e Inércia
Usando `volume()` e `surfaceArea()` nativos do `manifold-3d`:
- **Peça sólida:** $m = \rho \cdot V$.
- **Peça impressa em 3D (casca + infill):**
  $$V_{\text{casca}} = \min(V,\; A_{\text{sup}} \cdot t_{\text{parede}}), \qquad V_{\text{ef}} = V_{\text{casca}} + \text{infill} \cdot (V - V_{\text{casca}}), \qquad m = \rho \cdot V_{\text{ef}}$$
- **Conjunto Robô (Peças 3D + Eletrônica acoplada):** combina centroide volumétrico da malha + massas dos componentes eletrônicos pelo **Teorema dos Eixos Paralelos (Steiner)**, exibindo a **mira do Centro de Massa (CoM)** ao vivo no viewport 3D.

---

## 4. Ponte de Física (`Rapier3D`, Apache-2.0) — Competições (V1.1 / V2)

Compilação automática do conjunto (**Chassi CAD + Eletrônica + Firmware**) para o `Rapier3D` em Web Worker a passo fixo (`120–240 Hz`), sem exigir URDF/XML manual do usuário:

- **Malha fechada:** `Firmware (avr8js/ESP32)` → `Ponte H + Bateria (voltage sag em stall)` → `Curva eletromecânica Motor DC (Torque × RPM × Corrente)` → `Rapier3D (RevoluteJoint nas rodas + contatos)` → `Sensores Virtuais` → `ADC/GPIO/I²C`.
- **4 Fenômenos Físicos Modelados:**
  1. **Sumô (empurrar caixa/adversário de peso $M$):** $F_{\text{tração}} = \min(\sum \tau/r_{\text{roda}}, \mu_{\text{pneu}} N_{\text{motriz}})$ vs atrito da caixa $\mu_{\text{caixa}} M g$. Robô leve patina; motor fraco trava e derruba tensão da bateria; lâmina frontal inclinada transfere peso e vence o empurrão.
  2. **Subida de Ladeira / Rampa:** força $M g \sin\theta$, perda de normal $M g \cos\theta$ e empinada/tombamento se o Centro de Massa (posição da bateria no CAD) for alto ou traseiro demais.
  3. **Rigidez & Movimentação *Tank* (*Skid-Steering*):** contatos individuais com atrito longitudinal e lateral por roda — chassi 4WD rígido e longo sofre arrasto lateral real ao girar, diferente de um 2WD com roda boba (*caster*).
  4. **Seguidor de Linha (Iluminação, Descalibração e Ruído):** leitura de textura offscreen de alta resolução da pista com atenuação por altura do sensor no CAD ($h_{\text{sensor}}$), interferência de iluminação ambiente (`ambientLightLux`), offset de descalibração e ruído gaussiano por canal.
