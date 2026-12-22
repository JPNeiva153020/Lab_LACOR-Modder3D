# 11 — Status da Onda 4 e Melhorias Sugeridas

**Data:** 22/12/2026 · **Branches:** `feat/onda-4a-fundacao-pro` e `feat/onda-4c-pecas-e-missoes` · **Base:** `main` `d8cbe2c`

## 1. Status da Onda 4

| Item planejado | Estado | Observação |
| --- | :---: | --- |
| `zod` 4 e `vitest` 5 | Feito | `npm audit` passou de 4 alertas para 0 |
| `.lacorproj.json` v2 e migração v1 → v2 | Feito | Um arquivo guarda Eletrônica, CAD, Montagem e Arena |
| IndexedDB com vários projetos | Feito | Abrir, renomear, duplicar, excluir, importar e exportar |
| Miniatura dos projetos | Falta | |
| Tokens 90/8/2, Inter e JetBrains Mono, TopBar 44 px | Feito | Tokens em `apps/web/src/styles/index.css` |
| Home com projetos e modelos, Ctrl+K | Feito | 7 modelos e 4 missões |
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

## 2. Melhorias sugeridas (além do que já está no plano)

| Eixo | Sugestão | Por quê | Onda |
| --- | --- | --- | :---: |
| Dinamismo | Levar os sensores de linha da Arena ao firmware | Hoje só a distância do ultrassom volta para o código; o seguidor de linha usa um PID interno. Com isso o aluno testa o próprio código na pista | 5 |
| Autonomia | Missões que terminam na Arena | As 4 missões atuais são de Eletrônica; falta uma que use CAD, Montagem e pista | 5 |
| Acervo | Antecipar uma versão simples do Component Forge | Cadastrar peças por formulário tira a dependência de programador para passar de 21 para 50 | 5 |
| Acervo | Priorizar as peças que a liga realmente usa | Um inventário do armário da LACOR vale mais que uma lista genérica | 5 |
| Acesso | Funcionar offline (PWA) | Laboratório e competição costumam ter internet ruim, e o app já roda todo no navegador | 5 |
| Acesso | Link de visualização somente leitura | Professor e equipe abrem sem conta; também divulga o produto | 6 |
| Assinatura | Cobrar por nuvem, turmas, compilação e colaboração, não por peça básica | Os selos Free/Pro do catálogo hoje não bloqueiam nada, e bloquear peça afasta o aluno | 6–7 |
| Estética | Miniatura 3D no projeto e no catálogo | Dá identidade à Home e facilita achar projetos | 4C |

## 3. Ordem recomendada

1. **4C:** clique direto 3D, ViewCube e miniaturas.
2. **5A:** sensores de linha no firmware e uma missão que termine na pista.
3. **5B:** formulário de peças e as próximas peças do inventário da liga.
4. **6:** contas e nuvem.

## 4. Decisões que dependem da LACOR

- `docs/publication/LACOR_AUTHORIZATION_CHECKLIST.md` está em 0 de 6 e diz que não pode haver publicação antes disso, mas o repositório está público. Recomenda-se torná-lo privado até resolver.
- Titularidade do código e uso da marca precisam estar por escrito antes de vender assinatura.
