# Política de Segurança

Obrigado por ajudar a manter o **Lab LACOR Modder3D** seguro.

## Reporte Responsável de Vulnerabilidades

Se você encontrar uma vulnerabilidade de segurança neste repositório:

1. **Não** abra uma Issue pública descrevendo a falha.
2. Utilize o canal privado do GitHub: **Security → Report a vulnerability** (*Private Vulnerability Reporting* está habilitado neste repositório).
3. Descreva o problema, passos de reprodução e impacto percebido, sem expor credenciais ou dados pessoais de terceiros.

## Como a plataforma se protege

- **Código CAD:** um projeto pode vir de outra pessoa. O script roda em um Web Worker sem rede, sem banco de dados e sem compilação de texto (`workerLockdown.ts`), com limite de 4,5 s.
- **Página:** o build leva uma Content-Security-Policy que só aceita recursos do próprio site e conexão com as três IAs do assistente (Anthropic, OpenAI e Google) e com a nuvem das contas, quando houver.
- **Assistente de IA:** a chave da pessoa fica só na memória da página. A resposta é tratada como texto não confiável: aparece na tela e nunca muda o projeto. Os assistentes do laboratório respondem no próprio navegador, sem rede.
- **Arquivos:** projetos passam por validação de esquema e limites de tamanho; HEX passa pela conferência de cada linha.
- **Dependências:** o CI barra vulnerabilidades altas no que vai para o navegador, e o Dependabot abre atualizações por mês.
- **Contas:** só entra quem tem convite, com código por e-mail e sem senha. No banco, cada pessoa só lê e grava os próprios projetos, por regra de linha (RLS) e por função. Os testes em `tests/nuvem-banco.test.ts` tentam furar essas regras.
- **Turmas e equipes:** as tabelas de turma e entrega não têm acesso direto; cada função confere o papel da pessoa. O aluno não vê colegas nem entregas dos outros, o professor só vê o que foi entregue, e só o dono compartilha ou exclui um projeto. Vinte códigos errados em uma hora travam novas tentativas. Ver `tests/nuvem-turmas.test.ts`.
- **Link só para ver:** o endereço tem 122 bits sorteados, vai depois do `#` (não chega ao servidor do site) e o dono pode desligar. Quem abre passa pela mesma validação de um arquivo recebido e não grava nada.
- **Menores e instituições:** a conta com responsável não lê nem grava nada até a autorização, por regra no banco. Quem cuida da instituição não vê projetos. Ver `tests/nuvem-instituicoes.test.ts`.
- **Robôs de sumô:** cada pessoa só lê e grava os seus, até 24, por função do banco. Ver `tests/nuvem-robos.test.ts`.
- **Duelo:** só viajam o nome, as peças, o programa compilado e a ligação dos pinos, nunca o código, validados por esquema; um lado só recebe o robô do outro depois que os dois enviaram. Ver `tests/nuvem-duelo.test.ts`.
- **Chave da nuvem:** o build para se receber a chave secreta no lugar da pública.

O build gera o arquivo `_headers`, que a Cloudflare aplica sozinha: impede que outro site mostre o laboratório dentro dele, entre outras proteções. Em outra hospedagem, configure os mesmos cabeçalhos.

## Proteção contra cópia

O que protege, em ordem de efeito:

1. **Repositório privado.** Enquanto ele for público, qualquer pessoa pode ler e baixar o código, e cópias já feitas não voltam. Só o dono da conta no GitHub muda isso, em **Settings > General > Change repository visibility**. O reporte privado de falhas descrito acima vale para repositório público; ao fechar, publique outro canal.
2. **Licença.** O código é proprietário (`LICENSE`), e o build marca cada arquivo com o aviso de direitos. Isso não impede a cópia, mas sustenta uma reclamação.
3. **O que tem valor fica no servidor.** Contas, turmas, projetos e regras de acesso não vão para o navegador. O build não publica o código original (sem *source maps*).

Todo código que roda no navegador pode ser examinado por quem insistir. Nenhuma técnica evita isso por completo; recursos pagos futuros devem ter a parte decisiva no servidor.

## Aviso Técnico

O projeto está em fase de protótipo funcional (`v0.1.x`) executado no navegador, com contas opcionais em piloto, e **não substitui testes físicos nem homologação real de hardware**.
