# 11 — Status das Ondas 4 e 5 e Melhorias Sugeridas

**Atualizado em:** 24/12/2026 · Onda 4 já está na `main`; Onda 5 está em `feat/onda-5a-firmware-na-pista` e `feat/onda-5b-seguranca-visual-offline`

## 1. Status da Onda 4

| Item planejado | Estado | Observação |
| --- | :---: | --- |
| `zod` 4 e `vitest` 5 | Feito | `npm audit` passou de 4 alertas para 0 |
| `.lacorproj.json` v2 e migração v1 → v2 | Feito | Um arquivo guarda Eletrônica, CAD, Montagem e Arena |
| IndexedDB com vários projetos | Feito | Abrir, renomear, duplicar, excluir, importar e exportar |
| Miniatura dos projetos | Feito | 3D, também no catálogo, nos modelos e nas missões (`apps/web/src/scene/thumbnails.ts`) |
| Tokens 90/8/2, Inter e JetBrains Mono, TopBar 44 px | Feito | Tokens em `apps/web/src/styles/index.css` |
| Home com projetos e modelos, Ctrl+K | Feito | 7 modelos e 5 missões |
| Peças com cantos arredondados, luz de estúdio e rodas detalhadas | Feito | Mesma luz e mesmos construtores nos quatro estúdios (`apps/web/src/scene`) |
| Missões guiadas corrigidas pelo ERC | Feito | `apps/web/src/project/missions.ts`; a correção olha o circuito, não um gabarito |
| Peça nova nasce em espaço livre | Feito | `apps/web/src/store/freeSpot.ts` |
| Enquadrar mostra todas as peças | Feito | Calculado pelas medidas reais, em 3D e 2D |
| Pacote separado `@lacor/ui` | Falta | Só compensa quando existir um segundo app |
| Tema claro | Falta | |
| Painéis retráteis com `[Tab]` | Parcial | Há botões na Eletrônica. `Tab` conflita com a navegação por teclado; escolher outra tecla |
| Desfazer/refazer com 100 níveis | Feito | Eletrônica, CAD e Montagem. Texto do firmware usa o histórico do próprio editor |
| Clique direto 3D no CAD e na Montagem, ViewCube, reordenar árvore CSG | Falta | Próximo bloco sugerido |
| Scorecard visual `>= 85/100` | Não medido | Conferência manual em 1440×900 e 1280×720, sem nota formal |

### Limites conhecidos

- O STL importado vai dentro do JSON, então o teto de importação é 64 MB, e não os 10 MB do capítulo 01.
- Chassi do CAD e montagem enviados à Arena não são restaurados ao reabrir; é preciso enviá-los de novo.
- Os projetos ficam só no navegador. Limpar os dados do site apaga tudo; exportar é a cópia de segurança até a Onda 6.

## 2. O que entrou na Onda 5

| Item | Observação |
| --- | --- |
| O código do aluno dirige o robô | Sensores de linha, ponte H e motores seguem os fios da bancada. A Arena lista o que falta ligar |
| Compilador Arduino | Variáveis, vetores, funções, laços, PWM e servo, com erro em português e número da linha |
| Missão que termina na pista | Começa com um código que só anda reto e pede uma volta em menos de 8 s |
| Blocos de sensor de linha e rodas | Os blocos agora ficam salvos no projeto e não apagam o C++ escrito à mão |
| Código CAD isolado | Sem rede, sem banco de dados e sem compilar texto. Ver `SECURITY.md` |
| Funciona sem internet | Abre e simula sem rede depois da primeira visita; pode ser instalado como aplicativo |

### Limites do compilador

`float`, `long`, `unsigned`, `String`, `switch`, `millis()`, `map()`, `pulseIn()` e recursão ainda não funcionam. A mensagem de erro diz isso. Para esses casos, compile na IDE do Arduino e importe o `.hex`.

## 3. Melhorias sugeridas (além do que já está no plano)

| Eixo | Sugestão | Por quê | Onda |
| --- | --- | --- | :---: |
| Autonomia | Missão que use CAD, Montagem e pista | As 5 missões cobrem Eletrônica, código e pista; falta desenhar a peça do próprio robô | 5 |
| Autonomia | `float`, `millis()` e `map()` no compilador | São os três que mais aparecem em exemplos da internet | 5 |
| Acervo | Antecipar uma versão simples do Component Forge | Cadastrar peças por formulário tira a dependência de programador para passar de 21 para 50 | 5 |
| Acervo | Priorizar as peças que a liga realmente usa | Um inventário do armário da LACOR vale mais que uma lista genérica | 5 |
| Acesso | Link de visualização somente leitura | Professor e equipe abrem sem conta; também divulga o produto | 6 |
| Assinatura | Cobrar por nuvem, turmas, compilação e colaboração, não por peça básica | Os selos Free/Pro do catálogo hoje não bloqueiam nada, e bloquear peça afasta o aluno | 6–7 |

## 4. Ordem recomendada

1. **5C:** `float`, `millis()` e `map()` no compilador; clique direto 3D e ViewCube no CAD e na Montagem.
2. **5D:** formulário de peças e as próximas peças do inventário da liga.
3. **6:** contas e nuvem.

## 5. Decisões que dependem da LACOR

- `docs/publication/LACOR_AUTHORIZATION_CHECKLIST.md` está em 0 de 6 e diz que não pode haver publicação antes disso, mas o repositório está público. Recomenda-se torná-lo privado até resolver.
- Titularidade do código e uso da marca precisam estar por escrito antes de vender assinatura.
