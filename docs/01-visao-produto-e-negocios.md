# 01 — Visão de Produto, Contexto LACOR e Modelo de Negócios

**Última atualização:** 14/12/2026

## 1. Contexto Real da LACOR (Problemas que a Plataforma Resolve)

A concepção do **Lab LACOR Modder3D** parte de dores técnicas reais documentadas nos projetos e treinamentos da liga:

- **Treinamento Prático de Hardware (15 ligantes / 5 equipes):** necessidade de ensinar o ciclo *Entrada (sensores) → Processamento (MCU) → Saída (atuadores)* com **verificação elétrica rigorosa antes de energizar** (tensão, polaridade, resistores limitadores, correntes de servo/motor).
- **MNR 2026 — Cadeia de Frio:** trabalho real com **Heltec WiFi LoRa 32 V3 (ESP32-S3 + SX1262 + OLED)**, **Arduino Uno R3**, **Sensirion SHT31 (I²C)** e **GPS (UART)** — onde apareceram problemas reais de incompatibilidade **5V vs 3,3V**, confusão de pinout (`IOREF`, GPIOs JTAG e OLED interno da Heltec) e falta de instrumentos de medição em bancada.
- **PROJETO_BRACO_LACOR & Impressão 3D:** dificuldades práticas com encaixe de **servo MG995**, engrenagens e conflitos dimensionais entre famílias de arquivos STL (`12 mm` vs `6 mm`), além de placas personalizadas (`Placa_LACOR`).
- **Competições e Metas 2027 (OBR, MNR, ArmengueCar, Circuito Tiradentes):** demanda por atividades "mão na massa", prototipagem rápida, uso consciente de IA e testes prévios em computadores modestos.

> **Princípio inegociável:** a plataforma é um ambiente de pré-bancada, ensino e engenharia assistida — **não substitui testes físicos nem homologação em hardware real**.

---

## 2. Análise Competitiva (Clean-Room) e Diferencial de Mercado

Nenhum concorrente atual integra os 4 pilares necessários para a robótica educacional e competitiva:

| Concorrente | Universo | Pontos Fortes | Lacunas que Nosso Produto Resolve |
| --- | --- | --- | --- |
| **Tinkercad Circuits** | Eletrônica + 3D básico | UX acessível; blocos estilo Scratch. | Eletrônica travada em 2D; catálogo IoT obsoleto (sem ESP32/Heltec/SHT31/LoRa); simulação simplificada; **zero acoplamento entre circuito e CAD 3D**. |
| **Wokwi** | Simulação IoT/MCU | Emulação *cycle-accurate* (AVR, ESP32, RP2040), API de chips customizados. | **Sem CAD 3D**, sem bancada 3D multi-ângulo, sem blocos, sem arena física de robótica. |
| **Cirkit Designer** | Prototipagem IoT | Biblioteca moderna (ESP32-S3, Pico) e IA para fiação/código. | Foco 2D; sem CAD paramétrico nem simulação física de robôs. |
| **Flux.ai** | ECAD / PCB Nuvem | PCB multicamada profissional, SPICE e Copilot. | Voltado a engenheiros de PCB (US$ 80–250+/mês); não atende ensino, blocos, CAD mecânico nem arenas. |
| **Velxio** *(open-source)* | Simulador Híbrido | Arquitetura de referência (`avr8js` + `ngspice` + `arduino-cli` + QEMU). | Licença AGPLv3 (estudo apenas conceitual); sem CAD 3D nem física de robótica. |
| **OpenSCAD** | Code-CAD | Referência em criação 3D por puro código (usa Manifold nas versões novas). | Desktop C++, unidirecional (só código → malha), licença GPL-2.0+, sem eletrônica. |
| **Zoo (KittyCAD / KCL)** | Code-CAD Nuvem | Bidirecionalidade UI ↔ Código pensada para IA. | Depende de kernel Rust proprietário em nuvem; sem eletrônica nem robótica. |
| **sBotics OBR / GearsBot / Webots** | Robótica / Arenas | Pistas de seguidor de linha, OBR, PID, física de competição. | **Robôs são "caixas pretas"** (não simulam eletrônica real, ponte H, bateria, pinos ou CAD próprio do aluno). |

**Nosso diferencial único:** unificar **Bancada Eletrônica Dual 2D/3D (catálogo IoT real + ERC) + Modelador 3D Dual (Visual + Code-CAD JS/TS com massa real) + Programação Híbrida (Blocos/C++/MicroPython) + Arena Física de Competições** em uma única ferramenta Web-First.

---

## 3. Modelo de Negócios, Planos e Governança de Acesso

O projeto é **proprietário (*All Rights Reserved*)**, planejado para monetização sustentável e benefício direto aos ligantes da LACOR, **sem vínculo técnico ou jurídico com e-mail/sistemas da universidade**.

| Papel / Plano | Forma de Acesso | O que Libera | Papel Estratégico |
| --- | --- | --- | --- |
| **Admin (Equipe Gestora)** | Conta administrativa com 2FA obrigatório na nuvem | Gestão do catálogo, emissão/revogação de passes semestrais, auditoria, cotas de IA e métricas. | Governança e segurança. |
| **Passe Semestral LACOR** | Conta com **e-mail pessoal** + **código de convite semestral** emitido pelo Admin (expira automaticamente no fim do semestre; revogável a qualquer momento; limite de 2 sessões simultâneas). | Acesso completo às ferramentas de estudo, projetos e competições enquanto ativo na liga — **sem e-mail institucional**. | Benefício de retenção da liga e laboratório vivo de validação. |
| **Externo — Free** | Cadastro livre (e-mail pessoal) | Bancada 2D/3D com catálogo básico (Arduino Uno/Nano, protoboard, sensores básicos e **Grupo E completo: OLED SSD1306, LEDs, Buzzer e Passivos**), simulação em condições ideais, blocos/código básico e modelagem 3D visual básica com limites de projetos. | Funil de aquisição (supera o Tinkercad já no plano gratuito). |
| **Externo — Pro** | Assinatura mensal ou **Passe Temporada de Competição (3 ou 6 meses)** via PIX/Cartão (quando migrar para nuvem) | Catálogo IoT & Robótica completo (Heltec V3, SHT31, GPS, MG995, Barra 5 IR, TB6612, LiPo), **Code-CAD completo** + acoplamento Eletrônica ↔ 3D sem limites, **Simulação em Condições Reais de Competição** (atrito/derrapagem, iluminação, descalibração/ruído, queda de bateria, rampas, sumô com caixa pesada, movimentação *tank*), ESP32/SPICE avançado e cota de IA Copiloto. | Monetização principal (competidores OBR/MNR/RoboCup, universitários e makers). |

> **Plano Escolar / Instituições Parceiras:** fora do escopo inicial, mas o schema de dados já prevê abstração limpa (`AccessGrant` / `Plan`) para ativação futura com escolas parceiras da LACOR sem refatoração.

---

## 4. Prioridade de Entrega (Opção B)

- **Fase Atual — Protótipo Funcional v0.1:** versão apresentável nativa (`npm run dev`, zero Docker) para validação com a equipe da LACOR.
- **V1 (Núcleo Utilizável — Opção B):** Bancada 2D/3D + Catálogo de 20 peças + ERC + Arduino (`avr8js`, Blocos/C++) + Modelador 3D Dual (Visual + Code-CAD JS/TS) com massa real e encaixe de componentes.
- **V1.1 / V2 (Motor Pro de Competições):** Ponte Física `Rapier3D` (Sumô, Seguidor de Linha, Rampas, Tank, Atrito/Iluminação/Descalibração) + ESP32/Heltec V3 via QEMU + `ngspice-wasm`.
- **V3 (Escala SaaS):** Migração para nuvem, checkout PIX/Cartão, passes semestrais automatizados e futuras parcerias escolares.
