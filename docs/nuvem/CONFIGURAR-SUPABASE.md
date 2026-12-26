# Configurar o Supabase para as contas

Só quem administra o projeto faz isto, uma vez. Para experimentar sem criar conta em lugar nenhum, use `npm run dev:nuvem` e entre com `aluno@ensaio.test`, `colega@ensaio.test`, `professor@ensaio.test` ou `direcao@ensaio.test` (cuida de uma instituição): o código aparece no terminal.

## 1. Criar o projeto

1. Em supabase.com, crie a conta com um e-mail do projeto e ligue a verificação em duas etapas.
2. Crie o projeto na região **South America (São Paulo)**. A região não pode ser trocada depois.
3. Antes do primeiro aluno, passe para o plano Pro: o grátis pausa depois de 7 dias parado e não faz cópia de segurança.

## 2. Criar o banco

No **SQL Editor**, rode o conteúdo de cada arquivo de `supabase/migrations`, em ordem de nome.

## 3. Só convidados

1. Em **Authentication > Hooks**, ligue **Before User Created** com a função `public.hook_only_invited`.
2. Para convidar, rode no SQL Editor:

```sql
insert into private.invites (email) values ('pessoa@exemplo.org');
```

Para um professor, que pode criar turmas:

```sql
insert into private.invites (email, teacher) values ('prof@exemplo.org', true)
on conflict (email) do update set teacher = true;
```

Para uma instituição, com a primeira pessoa que vai cuidar dela. Essa pessoa inclui professores, alunos e responsáveis pelo site, sem SQL:

```sql
select private.create_institution('Escola Exemplo', 'direcao@exemplo.org');
```

Aluno com menos de 17 anos entra só pela instituição, com o e-mail do responsável.

Use letras minúsculas. Tirar o convite não apaga uma conta que já existe: para isso, exclua a pessoa em **Authentication > Users**.

## 4. E-mail com o código

1. Em **Authentication > Emails**, nos modelos **Magic link or OTP** e **Confirm sign up**, troque o link por `{{ .Token }}`. Sugestão: `Seu código do Lab LACOR Modder3D é {{ .Token }}. Não passe para ninguém.`
2. Configure um **SMTP próprio**. O envio que vem no Supabase é só para teste: 2 mensagens por hora, e apenas para a equipe do projeto.
3. Em **Sign In / Providers > Email**, confira se o código tem 6 números e reduza a validade para 10 minutos (600 segundos).
4. Desligue os outros provedores de entrada que não forem usados.

## 5. Ligar o site

Copie `apps/web/.env.example` para `apps/web/.env.production.local` e preencha o endereço e a chave **pública** (`sb_publishable_…`). Na Cloudflare, use as mesmas duas variáveis no build. A chave secreta nunca vai para o site; o build para se receber uma.

## 6. Conferir antes de abrir

- [ ] Um e-mail sem convite recebe a recusa.
- [ ] Um convidado entra, salva um projeto e abre em outro computador.
- [ ] Um professor cria turma, um aluno entrega, e outro aluno não vê a entrega.
- [ ] Um menor entra e fica esperando; o responsável autoriza e a conta abre; ao pausar, a conta para.
- [ ] Quem cuida da instituição inclui, tira pessoas e passa uma turma, e não vê projetos de alunos.
- [ ] Um projeto excluído aparece na lixeira e volta; uma versão anterior abre sem mudar o projeto.
- [ ] Duas pessoas, em computadores e navegadores diferentes, lutam no duelo e veem o mesmo placar.
- [ ] O tutorial vai do começo ao fim, e pular funciona.
- [ ] Cada modelo da tela inicial abre nos cinco estúdios, sem erro no console.
- [ ] Os cabeçalhos do arquivo `_headers` chegam ao navegador (aba Rede, resposta da página).
- [ ] Baixar os dados e apagar a conta funcionam.
- [ ] Em **Advisors > Security**, não há alerta vermelho.
- [ ] O texto do que a conta guarda passou por revisão jurídica.
- [ ] O Supabase e a Cloudflare responderam sobre as cláusulas-padrão da ANPD.
