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
