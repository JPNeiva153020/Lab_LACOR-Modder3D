mercado: Falta gente em segurança no Brasil e no mundo. Mesmo quem não segue a área precisa do básico: uma falha comum, como injeção de SQL, ainda derruba empresas inteiras.
referencias:
- William Stallings. **Criptografia e segurança de redes**. O livro-texto mais adotado.
- Ross Anderson. [Security Engineering](https://www.cl.cam.ac.uk/~rja14/book.html). Clássico, com edições gratuitas no site do autor, em inglês.
- [Cartilha de Segurança do CERT.br](https://cartilha.cert.br/), em português, para compartilhar com a família.
- [OWASP Top 10](https://owasp.org/www-project-top-ten/), as falhas mais comuns em aplicações web.

# Pensar como defensor
> Conceitos, Princípios
Segurança não é um produto que se compra. É um hábito de perguntar: **o que quero proteger, de quem, e o que acontece se eu falhar?** Quem não faz essas perguntas põe uma fechadura caríssima na porta e deixa a janela aberta.

## Os três pilares

- **Confidencialidade:** só quem pode, vê.
- **Integridade:** ninguém altera sem ser percebido.
- **Disponibilidade:** funciona quando é preciso.

Em inglês, formam a sigla CIA. Um vazamento fere a primeira; uma nota alterada, a segunda; um site fora do ar, a terceira. O **ransomware** atinge as três.

Somam-se a eles **autenticidade** (é mesmo quem diz ser) e **não repúdio** (não pode negar que fez).

## O vocabulário

- **Ativo:** o que tem valor.
- **Vulnerabilidade:** uma fraqueza.
- **Ameaça:** quem ou o que pode explorá-la.
- **Risco:** probabilidade × impacto.

Uma porta destrancada numa ilha deserta é uma vulnerabilidade com risco quase nulo.

```python rodar
riscos = [("senha fraca do admin", 0.6, 9), ("incêndio no servidor", 0.01, 10),
          ("link falso por e-mail", 0.8, 7), ("espião com satélite", 0.0001, 10), ("backup nunca testado", 0.4, 8)]
for nome, p, impacto in sorted(riscos, key=lambda r: -r[1] * r[2]):
    print("%.2f  %s" % (p * impacto, nome))
```

Trate de cima para baixo. As ameaças de cinema quase sempre ficam no fim da lista.

## Princípios que não envelhecem

- **Menor privilégio:** cada um com o mínimo necessário. O programa que só lê não precisa poder apagar.
- **Defesa em camadas:** suponha que uma barreira vai falhar.
- **Negar por padrão.**
- **Falhar fechado:** se o serviço de autorização cair, ninguém entra. Não o contrário.
- **Simplicidade:** o que não se entende não se protege.
- **Nada de segurança por segredo:** o sistema deve resistir mesmo que o inimigo conheça o projeto inteiro, menos a chave. É o princípio de Kerckhoffs, de 1883.

## Modelar ameaças

Antes de programar, desenhe por onde os dados passam e pergunte, em cada seta:

```passos STRIDE num formulário de notas
navegador ---> servidor ---> banco
> O desenho mais simples possível.
---
Falsificação: alguém pode se passar pelo professor?
Alteração: a nota pode ser mudada no caminho?
> Spoofing e Tampering.
---
Repúdio: há registro de quem mudou?
Informação: um aluno vê a nota do outro?
> Repudiation e Information disclosure.
---
Disponibilidade: mil pedidos derrubam?
Privilégio: um aluno consegue virar professor?
> Denial of service e Elevation of privilege. Seis letras, seis perguntas.
```

Meia hora disso vale mais do que semanas de remendos.

## Ética e lei

Testar a segurança de um sistema **sem autorização por escrito** é crime no Brasil (Lei 12.737/2012 e artigo 154-A do Código Penal), mesmo com boa intenção e sem estragar nada. Para praticar, há ambientes feitos para isso: competições CTF, OWASP Juice Shop, máquinas virtuais no seu computador. Muitas empresas têm programas de recompensa com regras claras.

Tudo nesta matéria é para **defender**. Os ataques aparecem para você reconhecê-los e fechá-los.

?? Uma escola guarda as notas numa planilha compartilhada por um link que "só os professores conhecem". Que princípios isso fere?
== Segurança por segredo: um link vaza num encaminhamento e não há como saber.
== Menor privilégio: todo professor altera tudo. E não há registro de quem mudou o quê. O certo é acesso por conta, com permissão por turma e histórico.

? Um ataque que tira o site do ar fere principalmente a
+ disponibilidade
- confidencialidade
- integridade
- autenticidade
= Os dados continuam secretos e corretos, mas ninguém consegue usá-los.
? O que recomenda o princípio do menor privilégio?
+ Dar a cada um só o acesso necessário para sua tarefa
- Dar acesso total a poucos
- Trocar as senhas todo dia
- Dar acesso total só a quem está há mais tempo na equipe
= Se uma conta é invadida, o estrago fica limitado ao que ela podia fazer.
? O princípio de Kerckhoffs diz que um sistema deve ser seguro mesmo se
+ tudo sobre ele for conhecido, exceto a chave
- a chave for conhecida
- ninguém souber que ele existe
- os usuários escolherem senhas fracas
= Projetos vazam. Chaves podem ser trocadas.

# Criptografia simétrica
> Criptografia
Cifrar é embaralhar de um jeito que só quem tem a chave desfaz. A ideia tem mais de dois mil anos; o que mudou foi a matemática e a quantidade de contas.

## De César a Vigenère

Júlio César trocava cada letra pela terceira seguinte. ROBO vira URER. Quantas chaves há? Só 25. Testam-se todas num instante.

@cifra

Embaralhar o alfabeto de qualquer jeito dá 26! chaves, um número gigantesco. Mesmo assim, cai em minutos. Por quê? Porque a **frequência** das letras não muda: em português, o A e o E são os mais comuns.

```python rodar
def cesar(t, k):
    return "".join(chr((ord(c) - 65 + k) % 26 + 65) if c.isalpha() else c for c in t)

freq = {"A": 14.6, "E": 12.6, "O": 10.7, "S": 7.8, "R": 6.5, "I": 6.2, "N": 5.0, "D": 5.0, "M": 4.7, "U": 4.6, "T": 4.3, "C": 3.9}
segredo = cesar("A ROBOTICA ENSINA A PROGRAMAR E A TRABALHAR EM EQUIPE", 11)
print("cifrado:", segredo)

def pontos(t): return sum(freq.get(c, 0) for c in t)
melhor = max(range(26), key=lambda k: pontos(cesar(segredo, -k)))
print("chave descoberta:", melhor)
print(cesar(segredo, -melhor))
```

O computador quebrou sem saber a chave, só pelo jeito da língua. Lição: **muitas chaves não bastam**; o texto cifrado não pode guardar nenhum padrão.

## A cifra perfeita

Some cada letra com uma chave **aleatória**, do **tamanho da mensagem**, usada **uma única vez**. É o *one-time pad*, e Claude Shannon provou que é impossível de quebrar: qualquer texto do mesmo tamanho é igualmente possível. O defeito: entregar a chave é tão difícil quanto entregar a mensagem.

Com bits, a soma é o **XOR**. E ele é seu próprio inverso: (m ⊕ k) ⊕ k = m.

```python rodar
def xor(a, b): return bytes(x ^ y for x, y in zip(a, b))
import random
random.seed(42)
k = bytes(random.randint(0, 255) for i in range(20))
c1 = xor(b"ATACAR AO AMANHECER!", k)
c2 = xor(b"FICAR PARADO E QUIET", k)
print("volta:", xor(c1, k))
print("chave reutilizada: c1 xor c2 = m1 xor m2:", xor(c1, c2) == xor(b"ATACAR AO AMANHECER!", b"FICAR PARADO E QUIET"))
```

A última linha mostra por que nunca reutilizar: a chave **some** da conta, e sobra uma relação entre as duas mensagens.

## AES

O padrão mundial desde 2001, escolhido num concurso público. Trabalha com blocos de 128 bits e chaves de 128 ou 256. Cada rodada faz quatro coisas: troca bytes por uma tabela, desloca linhas, mistura colunas e soma a chave da rodada. São 10 a 14 rodadas. Mudar **um bit** da entrada muda metade da saída.

Tentar todas as chaves de 128 bits, com um bilhão de computadores testando um bilhão por segundo cada, levaria mais de dez trilhões de anos.

## O modo importa

O AES cifra **um bloco**. E uma mensagem grande?

```passos Por que o modo ECB é ruim
bloco 1: AAAA -> x7Kp
> Cada bloco é cifrado sozinho, com a mesma chave.
---
bloco 1: AAAA -> x7Kp
bloco 2: BBBB -> 9mQz
bloco 3: AAAA -> x7Kp
> Blocos iguais dão resultados iguais. O padrão aparece.
---
uma foto cifrada em ECB continua reconhecível
> Dá para ver o contorno do desenho.
---
modo GCM: cada bloco recebe um contador diferente, e há um selo contra alteração
> É o que se usa hoje: esconde e ainda detecta mudança.
```

O GCM exige um número (*nonce*) que **nunca se repete** com a mesma chave. Repetir quebra tudo.

## A regra de ouro

**Nunca invente sua própria criptografia.** Nem o algoritmo, nem a implementação. Qualquer pessoa cria uma cifra que ela mesma não consegue quebrar. Use bibliotecas consagradas, como libsodium ou Web Crypto, com as opções padrão.

?? Um colega "criptografa" os dados em Base64 antes de salvar. O que você diz?
== Base64 não é criptografia: é só outra forma de escrever, sem chave nenhuma. Qualquer um decodifica.
== Codificar serve para transportar; cifrar, para esconder; *hash*, para conferir. São três coisas diferentes.

? O que caracteriza a criptografia simétrica?
+ A mesma chave cifra e decifra
- Não usa chave
- Usa uma chave pública e uma privada
- Só funciona com textos curtos
= É rápida. A dificuldade é combinar a chave com quem está longe.
? Por que uma cifra que só troca letras por outras é fácil de quebrar?
+ A frequência das letras continua aparecendo
- Ela tem poucas chaves
- Ela muda o tamanho do texto
- Ela usa números primos
= São 26! chaves, mas o padrão da língua entrega a resposta.
? Qual destas é uma boa prática?
+ Usar uma biblioteca conhecida com AES em modo GCM
- Criar um algoritmo próprio e mantê-lo em segredo absoluto
- Usar AES em modo ECB
- Reutilizar o mesmo nonce para simplificar
= Algoritmos caseiros e nonces repetidos estão entre as causas mais comuns de falhas.

# Chaves públicas
> Criptografia, Protocolos
Você quer mandar um segredo a alguém que nunca viu, por um canal que todos escutam. Parece impossível. Em 1976, Whitfield Diffie e Martin Hellman mostraram que não é.

## Combinar um segredo em público

Pense em tintas. Todos conhecem a cor amarela. Eu misturo a minha cor secreta e mando o resultado; você faz o mesmo. Cada um acrescenta o seu segredo à mistura do outro, e chegamos à **mesma** cor. Quem escuta viu as misturas, mas separar tintas é muito difícil.

Na matemática, misturar é elevar a uma potência no relógio modular.

```python rodar
p, g = 2147483647, 7
a, b = 918273, 645321           # segredos: nunca são enviados
A, B = pow(g, a, p), pow(g, b, p)
print("Ana envia ", A)
print("Beto envia", B)
print("Ana calcula ", pow(B, a, p))
print("Beto calcula", pow(A, b, p))
```

Os dois chegam ao mesmo número, que nunca passou pelo canal. Descobrir `a` a partir de A é o problema do **logaritmo discreto**. Na prática, usam-se números de centenas de algarismos ou **curvas elípticas**, com chaves bem menores.

## Um par de chaves

- **Pública:** um cadeado aberto que você distribui.
- **Privada:** a única chave que o abre.

```passos Dois usos do mesmo par
Ana fecha com o cadeado de Beto (pública de Beto)
> Para SEGREDO: só Beto abre. Nem a própria Ana consegue desfazer.
---
Beto abre com a chave privada de Beto
> Ninguém precisou combinar nada antes.
---
Ana marca com a chave privada de Ana
> Para ASSINATURA, o caminho é o contrário.
---
qualquer um confere com a pública de Ana
> Se confere, foi Ana, e nada mudou desde então.
```

## Assinatura digital

Assina-se o **resumo** (hash) do documento, e não ele inteiro.

```python rodar
import hashlib, binascii
p, q, e = 1000003, 1000033, 65537
n, phi = p * q, (p - 1) * (q - 1)
def inverso(a, m):
    r0, r1, s0, s1 = a, m, 1, 0
    while r1:
        k = r0 // r1
        r0, r1, s0, s1 = r1, r0 - k * r1, s1, s0 - k * s1
    return s0 % m
d = inverso(e, phi)

def resumo(t): return int(binascii.hexlify(hashlib.sha256(t.encode()).digest())[:10], 16) % n
def assinar(t): return pow(resumo(t), d, n)
def conferir(t, s): return pow(s, e, n) == resumo(t)

s = assinar("pagar 100 reais a Beto")
print("assinatura:", s)
print("original confere:", conferir("pagar 100 reais a Beto", s))
print("alterado confere:", conferir("pagar 900 reais a Beto", s))
```

Os números são de brinquedo: com um n desse tamanho, um celular descobre a chave num piscar de olhos. O RSA real usa n com mais de 600 algarismos. No Brasil, a assinatura do gov.br e a ICP-Brasil usam essa ideia, com validade jurídica.

## Quem garante a chave?

Recebi "a chave pública do meu banco". E se for do golpista? É o ataque do **homem no meio**. A solução da web é o **certificado**: uma **autoridade certificadora**, em que seu navegador já confia, assina "esta chave é de banco.com.br".

## Tudo junto: TLS

Chave pública é centenas de vezes mais lenta que a simétrica. Então combinam-se as duas:

1. Diffie-Hellman cria um segredo novo.
2. O certificado prova com quem.
3. Dali em diante, AES-GCM, rápido.

Como o segredo é descartado depois, quem gravou a conversa de hoje e roubar a chave do servidor amanhã **não** consegue decifrá-la. É o **sigilo futuro**.

## Computadores quânticos

Um computador quântico grande quebraria RSA e curvas elípticas. Ele ainda não existe, mas alguém pode gravar tudo agora para abrir depois. Por isso, em 2024, foram padronizados algoritmos resistentes, como o ML-KEM, já em uso em navegadores. O AES-256 e os hashes continuam seguros.

?? Ana cifra uma mensagem com a chave privada **dela** e envia a Beto, dizendo que está secreta. Está?
== Não. Qualquer um abre com a chave pública de Ana, que todos têm.
== O que ela fez foi uma assinatura: prova a autoria, mas não esconde nada. Para esconder, devia usar a pública de Beto. Para os dois, assine e depois cifre.

? Para enviar um segredo a Beto, cifra-se com
+ a chave pública de Beto
- a chave privada de Beto
- a sua própria chave privada
- a sua própria chave pública
= Só a privada de Beto, que ele nunca divulga, abre.
? O que o Diffie-Hellman permite?
+ Combinar um segredo por um canal que outros escutam
- Assinar documentos
- Guardar senhas de um jeito que ninguém consegue ler
- Compactar mensagens
= Só valores misturados passam pelo canal. Sozinho, porém, ele não prova com quem se fala.
? Por que o TLS usa os dois tipos de criptografia?
+ A de chave pública combina a chave, e a simétrica cifra os dados depressa
- A simétrica combina a chave, e a de chave pública cifra todos os dados da conversa
- Porque a lei exige duas
- Porque a simétrica é a mais lenta
= Cada uma faz o que sabe fazer melhor.

# Hash e senhas
> Hash, Senhas
Uma função de **hash** transforma qualquer coisa, de uma letra a um filme, num resumo de tamanho fixo. É uma impressão digital dos dados. E é a peça que mais aparece em segurança.

## Propriedades

- A mesma entrada dá sempre o mesmo resumo.
- Não dá para **voltar**.
- Não dá para achar duas entradas com o mesmo resumo (na prática).
- Uma mudança mínima altera tudo.

```python rodar
import hashlib, binascii
def h(t): return binascii.hexlify(hashlib.sha256(t.encode()).digest()).decode()
for t in ["robo", "robô", "Robo"]:
    print("%-5s" % t, h(t)[:40] + "...")
a, b = int(h("robo"), 16), int(h("Robo"), 16)
print("bits diferentes entre robo e Robo:", bin(a ^ b).count("1"), "de 256")
```

Perto da metade dos bits muda: é o efeito avalanche. Use SHA-256 ou mais novos. **MD5 e SHA-1 estão quebrados**: já se fabricam dois arquivos com o mesmo resumo.

Usos: conferir um download, o Git (cada commit é um hash), encadear blocos numa *blockchain*, assinar documentos.

## Guardar senhas

O site **não deve saber** a sua senha. Se ele consegue enviá-la por e-mail, fuja. O caminho até a forma certa:

```passos Quatro tentativas
1. guardar a senha
> Vazou o banco, vazaram todas.
---
2. guardar sha256(senha)
> Quem rouba compara com uma lista pronta de bilhões de resumos. E senhas iguais têm resumos iguais.
---
3. guardar sal + sha256(sal + senha)
> O sal é aleatório e diferente por pessoa. Listas prontas não servem. Mas o SHA é rápido demais.
---
4. guardar argon2(sal, senha, custo)
> Lento e guloso de memória de propósito. Para você, 0,2 s por login. Para quem testa bilhões, uma eternidade.
```

```python rodar
import hashlib, binascii
def hexa(b): return binascii.hexlify(b).decode()
def lento(senha, sal, voltas):
    r = (sal + senha).encode()
    for i in range(voltas): r = hashlib.sha256(r).digest()
    return hexa(r)[:16]

banco = {"ana": ("x9", lento("futebol", "x9", 2000)), "bia": ("k3", lento("futebol", "k3", 2000)),
         "caio": ("p7", lento("cavalo-azul-lua-73", "p7", 2000))}
print("mesma senha, resumos diferentes:", banco["ana"][1], banco["bia"][1])
comuns = ["123456", "senha", "futebol", "brasil", "qwerty"]
for quem in sorted(banco):
    sal, r = banco[quem]
    achou = [s for s in comuns if lento(s, sal, 2000) == r]
    print("%-5s" % quem, "senha fraca, descoberta: " + achou[0] if achou else "resistiu à lista")
```

Nem o melhor armazenamento salva "futebol". Use Argon2id, scrypt ou bcrypt, nunca um laço caseiro como o meu.

## Que senha escolher

O que conta é o **número de tentativas** necessárias. Comprimento vence símbolos.

```python rodar
def tempo(combinacoes, por_segundo=1e10):
    s = combinacoes / por_segundo / 2
    for nome, d in [("anos", 31536000), ("dias", 86400), ("horas", 3600)]:
        if s >= d: return "%.3g %s" % (s / d, nome)
    return "%.2g segundos" % s
print("8 letras minúsculas:            ", tempo(26 ** 8))
print("8 com maiúsculas, nºs, símbolos:", tempo(94 ** 8))
print("4 palavras sorteadas de 7776:   ", tempo(7776 ** 4))
print("6 palavras sorteadas de 7776:   ", tempo(7776 ** 6))
print("16 aleatórias de um gerenciador:", tempo(94 ** 16))
```

- Use um **gerenciador de senhas**, com uma senha diferente por site.
- Não troque todo mês sem motivo: isso gera `Senha01`, `Senha02`. Troque se vazou.
- Confira vazamentos em haveibeenpwned.com.

## HMAC

Para garantir que uma mensagem não foi alterada **e** veio de quem conhece a chave, usa-se um hash com chave. É assim que serviços de pagamento avisam seu servidor com segurança.

Ao comparar resumos secretos, use a comparação de tempo constante da biblioteca: um `==` comum para na primeira diferença, e o tempo denuncia quantos caracteres estão certos.

?? Dois usuários têm a mesma senha. Por que é importante que os resumos guardados sejam diferentes?
== Sem sal, quem descobre uma descobre todas as iguais, e a senha mais repetida do banco aparece de cara: provavelmente 123456.
== Com sal, o invasor precisa recomeçar o trabalho para cada pessoa.

? Para que serve o sal ao guardar senhas?
+ Fazer senhas iguais gerarem resumos diferentes
- Deixar a senha mais curta
- Permitir recuperar a senha original
- Cifrar o banco inteiro
= Ele inutiliza tabelas prontas e obriga a atacar cada conta separadamente.
? Por que preferir Argon2 a SHA-256 para senhas?
+ É lento de propósito, o que encarece testar bilhões de tentativas
- É mais rápido
- Gera resumos menores
- É mais rápido, o que permite atender mais logins ao mesmo tempo no servidor
= Rapidez é qualidade para conferir arquivos e defeito para proteger senhas.
? Qual senha resiste mais a tentativas automáticas?
+ Seis palavras sorteadas ao acaso
- P@ssw0rd!
- O nome do cachorro com o ano
- Oito letras aleatórias
= O número de combinações cresce com o comprimento. Trocas como a por @ são as primeiras testadas.

# Autenticação e autorização
> Autenticação, Princípios
Duas perguntas parecidas e muito diferentes. **Quem é você?** (autenticação). **O que você pode fazer?** (autorização). Confundi-las está na origem da falha mais comum da web hoje.

## Fatores

- Algo que você **sabe:** senha.
- Algo que você **tem:** celular, chave física.
- Algo que você **é:** digital, rosto.

Dois fatores **de tipos diferentes** bloqueiam a imensa maioria dos ataques automáticos. Senha mais pergunta secreta são dois do mesmo tipo.

| Segundo fator | Segurança |
|---|---|
| SMS | melhor que nada; pode ser desviado por clonagem de chip |
| Aplicativo de códigos (TOTP) | bom |
| Aviso no celular com número | bom |
| Chave de acesso (*passkey*) | excelente: não funciona em site falso |

O código de seis dígitos do aplicativo é um HMAC da **hora** com um segredo combinado:

```python rodar
import hashlib
def hmac(k, m):
    k = k + b"\0" * (64 - len(k))
    dentro = hashlib.sha256(bytes(x ^ 0x36 for x in k) + m).digest()
    return hashlib.sha256(bytes(x ^ 0x5C for x in k) + dentro).digest()
def codigo(segredo, segundos):
    r = hmac(segredo, (segundos // 30).to_bytes(8, "big"))
    i = r[-1] & 15
    n = int.from_bytes(r[i:i + 4], "big") & 0x7FFFFFFF
    return "%06d" % (n % 1000000)

for t in [1000, 1010, 1020, 1050]:
    print("instante", t, "->", codigo(b"segredo-combinado", t))
```

Funciona sem internet, porque os dois lados sabem a hora e o segredo. Nunca informe esse código a quem ligar para você.

## Passkeys

Um par de chaves por site. A privada nunca sai do aparelho. O site manda um desafio, e o aparelho o assina, **junto com o nome do domínio**. Num site falso, o domínio é outro, e a assinatura não serve. É o fim do *phishing* de senhas, e a tendência é substituí-las.

## Sessão

Depois do login, o servidor entrega um identificador longo e aleatório, num cookie. Quem tem o cookie **é** você. Por isso `HttpOnly`, `Secure`, prazo de validade e um botão de sair que o invalide no servidor.

Outra forma é o **JWT**, um texto assinado com seus dados e a validade. O servidor não guarda nada, mas é difícil cancelá-lo antes da hora. E o conteúdo é **legível** por qualquer um: assinado não é cifrado.

## OAuth: entrar com outra conta

```passos "Entrar com o Google"
seu site -> Google: "esta pessoa quer entrar"
> Você é levado ao site do Google. Seu site nunca vê a senha.
---
você -> Google: senha + segundo fator + "autorizo ver meu nome"
> Você escolhe o que compartilhar.
---
Google -> seu site: um código que vale uma vez, por poucos minutos
> Volta pelo navegador.
---
servidor do site -> Google: código + segredo do site
Google -> servidor: "é a Ana"
> A troca final ocorre entre servidores, longe do navegador.
```

## Autorização

- **Por papel:** aluno, professor, administrador.
- **Por dono:** só mexe no que é seu.
- **Por atributo:** professor **desta** turma, neste semestre.

A falha número um do OWASP é a **quebra de controle de acesso**:

```python rodar
notas = {101: ("ana", 9.0), 102: ("bia", 4.5)}
def ver_errado(usuario, id_nota):
    return notas[id_nota][1]
def ver_certo(usuario, id_nota):
    dono, valor = notas.get(id_nota, (None, None))
    return valor if dono == usuario else "404"

print("ana pede a nota 102, sem conferência:", ver_errado("ana", 102))
print("ana pede a nota 102, com conferência:", ver_certo("ana", 102))
```

O login estava certo. Faltou perguntar se aquela nota é **dela**. Trocar o número no endereço basta para o ataque.

Regras: confira **no servidor**, em **cada** pedido. Esconder o botão na tela não protege nada. Em bancos como o PostgreSQL, a segurança por linha (RLS) põe a regra dentro do próprio banco, que é como este laboratório faz.

?? Um site limita a 5 tentativas de senha por conta. O atacante testa a senha "123456" em 100 mil contas, uma vez em cada. O limite ajuda?
== Não: nenhuma conta passa de uma tentativa. É a pulverização de senhas.
== Limite também por endereço e por ritmo global, bloqueie senhas conhecidas no cadastro e ofereça o segundo fator.

? Verificar se um aluno pode editar a nota de uma turma é
+ autorização
- autenticação
- criptografia
- identificação
= Já se sabe quem ele é. A dúvida é o que pode fazer.
? Por que uma passkey resiste a sites falsos?
+ A assinatura está ligada ao domínio verdadeiro
- Ela é uma senha muito longa
- Ela é enviada por SMS
- Ela muda a cada 30 segundos
= Em outro domínio, o aparelho não encontra a chave correspondente.
? Onde a permissão deve ser conferida?
+ No servidor, a cada pedido
- Só na tela, escondendo os botões
- Só no momento do login
- No navegador, com JavaScript
= O que está no navegador pode ser alterado por quem o usa.

# Ataques a aplicações web
> Ataques, Princípios
Quase todas as falhas da web têm a mesma raiz: **confundir dado com comando**. O usuário digita um texto, e o programa, sem querer, o executa. Conheça as três mais famosas e o jeito certo de fechar cada uma.

## Injeção de SQL

```python rodar
def consulta_errada(nome):
    return "SELECT * FROM alunos WHERE nome = '" + nome + "'"
print(consulta_errada("Ana"))
print(consulta_errada("x' OR '1'='1"))
```

A segunda consulta devolve **todos**. O apóstrofo fechou o texto, e o resto virou comando. A mesma falha já expôs centenas de milhões de cadastros pelo mundo.

**Correção:** parâmetros. O comando vai de um lado, o dado de outro, e o banco nunca os mistura.

```python
cursor.execute("SELECT * FROM alunos WHERE nome = %s", (nome,))
```

Trocar apóstrofos à mão não é solução: sempre escapa um caso. Bibliotecas ORM já usam parâmetros, enquanto você não montar trechos de texto por conta própria.

## XSS: injeção de script

Um comentário no fórum contém `<script>…</script>`. Se o site o mostrar sem tratar, ele **executa** no navegador de cada visitante, com os poderes dele.

```python rodar
def escapar(t):
    for a, b in [("&", "&amp;"), ("<", "&lt;"), (">", "&gt;"), ('"', "&quot;"), ("'", "&#39;")]:
        t = t.replace(a, b)
    return t
c = '<img src=x onerror="roubar()">'
print("cru:     ", c)
print("escapado:", escapar(c))
```

**Correção:** escapar ao **mostrar**. React, Vue e outros fazem isso sozinhos, a não ser que você use `dangerouslySetInnerHTML`. Some uma **CSP**, um cabeçalho que diz de onde scripts podem vir. Este laboratório usa uma bem restrita.

## CSRF: pedido forjado

```passos Como funciona
você entra no banco, e o cookie fica no navegador
> Tudo normal.
---
em outra aba, abre um site malicioso
> Ele tem um formulário escondido apontando para o banco.
---
o navegador envia o pedido COM o seu cookie
> Para o banco, parece que foi você.
---
defesa: cookie SameSite + um código secreto no formulário
> O site malicioso não consegue ler nem adivinhar o código.
```

**Correção:** cookies `SameSite=Lax` (já é o padrão dos navegadores), um código anti-CSRF e nunca alterar nada com GET.

## Outros que valem conhecer

| Falha | Exemplo | Defesa |
|---|---|---|
| Controle de acesso | trocar `/nota/101` por `/nota/102` | conferir o dono no servidor |
| Caminho | `../../etc/passwd` | não montar caminhos com o que o usuário digita |
| Envio de arquivos | "foto.php" | verificar o tipo real, renomear, guardar fora da pasta do site |
| SSRF | pedir ao servidor que abra um endereço interno | lista de destinos permitidos |
| Dependência | uma biblioteca antiga com falha | atualizar, `npm audit` |
| Configuração | página de erro que mostra senhas | mensagens genéricas, detalhes só no registro |

## Validar a entrada

Prefira dizer **o que é permitido** a listar o que é proibido. Idade é um inteiro de 0 a 130. Um código de turma tem 6 letras. O que não couber, recuse.

```python rodar
import re
def turma_ok(c): return re.match("^[A-Z][A-Z][A-Z][0-9][0-9][0-9]$", c) is not None
for c in ["ABC123", "abc123", "ABC123'; DROP TABLE turmas; --"]:
    print(turma_ok(c), c)
```

Validar **não substitui** parâmetros nem escape. São camadas: um sobrenome legítimo, como D'Ávila, tem apóstrofo.

## Inteligência artificial também

Aplicações com modelos de linguagem têm a sua versão: a **injeção de prompt**. Um texto lido pelo modelo (um e-mail, uma página) traz ordens escondidas. É o mesmo erro, dado virando comando, e ainda não tem cura completa. Limite o que o modelo **pode fazer** e peça confirmação humana para ações sérias.

?? O formulário valida tudo com JavaScript no navegador. É preciso validar de novo no servidor?
== Sempre. Quem ataca nem abre o formulário: manda o pedido direto, com o que quiser.
== A validação no navegador é gentileza para o usuário. A do servidor é segurança.

? Qual é a defesa correta contra injeção de SQL?
+ Consultas com parâmetros
- Remover espaços do texto
- Esconder o nome das tabelas
- Usar senhas mais longas
= O banco recebe o comando e os dados separados, e um dado nunca vira comando.
? Um site mostra comentários sem tratar o HTML. O risco é
+ XSS: scripts de um usuário executando no navegador de outros
- injeção de SQL: o comentário apaga as tabelas do banco
- CSRF
- perda do domínio
= Escapar na hora de mostrar resolve, e uma CSP reforça.
? Por que validar também no servidor?
+ Porque quem ataca pode enviar pedidos sem passar pela página
- Porque o JavaScript é lento
- Porque o navegador erra contas
- Porque o navegador não consegue conferir números e datas
= Nada que roda no computador do usuário é confiável.

# Golpes e o fator humano
> Ataques, Conceitos
A maioria das invasões não começa com um gênio digitando num quarto escuro. Começa com um e-mail bem escrito. É mais fácil enganar uma pessoa do que quebrar o AES.

## Engenharia social

Os golpes apertam sempre os mesmos botões:

- **Urgência:** "sua conta será bloqueada em 1 hora".
- **Autoridade:** "aqui é do setor de segurança do banco".
- **Medo ou ganância:** "compra de R$ 4.980 aprovada", "você ganhou".
- **Ajuda:** "mãe, troquei de número".

O antídoto é um só: **pare e confirme por outro canal**. Desligue e ligue para o número do verso do cartão. Nenhum banco pede senha, código ou transferência "para proteger seu dinheiro".

## Phishing: como reconhecer

```passos Lendo um endereço suspeito
https://banco.com.br.atualiza-cadastro.top/login
> Parece do banco?
---
https://banco.com.br.atualiza-cadastro.top/login
                      ^^^^^^^^^^^^^^^^^^^^
> O dono é o que vem ANTES da primeira barra, lido da direita: atualiza-cadastro.top.
---
"banco.com.br" aqui é só enfeite
> Qualquer um pode criar esse subdomínio.
---
na dúvida: feche e digite você mesmo o endereço
> Ou abra pelo aplicativo oficial.
```

```python rodar
FINAIS2 = ("com.br", "gov.br", "org.br", "edu.br")
def dono(url):
    host = url.split("//")[-1].split("/")[0].split("@")[-1].split(":")[0]
    p = host.split(".")
    n = 3 if ".".join(p[-2:]) in FINAIS2 else 2
    return ".".join(p[-n:])
for u in ["https://www.banco.com.br/conta", "https://banco.com.br.atualiza.top/login",
          "https://banco.com.br@golpe.site/x", "https://seguro-banco.com.br"]:
    print("%-42s dono: %s" % (u, dono(u)))
```

O último é traiçoeiro: `seguro-banco.com.br` é um domínio **diferente** de `banco.com.br`.

## Malware

- **Vírus:** gruda em arquivos.
- **Worm:** espalha-se sozinho pela rede.
- **Trojan:** finge ser útil. "Jogo pirata com ativador."
- **Ransomware:** cifra seus arquivos e pede resgate.
- **Spyware e ladrões de sessão:** copiam senhas e cookies do navegador.

Defesas que funcionam: atualizações automáticas, programas só de lojas ou sites oficiais, conta comum no dia a dia (não administrador) e cópias de segurança.

## Backup: a regra 3-2-1

**3** cópias, em **2** tipos de mídia, **1** fora do local. E desconectada: o ransomware também cifra o HD externo ligado. Mais uma regra: **teste a restauração**. Backup nunca testado é esperança.

## Ataques de negação de serviço

Milhares de máquinas invadidas (uma *botnet*) pedem ao mesmo tempo. Nenhum servidor sozinho aguenta. Redes de distribuição absorvem e filtram. Do seu lado: limite de pedidos por pessoa e não faça trabalho caro para quem nem se identificou.

```python rodar
class Balde:
    def __init__(self, capacidade, por_segundo):
        self.cap, self.taxa, self.fichas, self.t = capacidade, por_segundo, capacidade, 0
    def permite(self, agora):
        self.fichas = min(self.cap, self.fichas + (agora - self.t) * self.taxa)
        self.t = agora
        if self.fichas >= 1:
            self.fichas -= 1
            return True
        return False

b = Balde(5, 1)
print("rajada:  ", "".join("." if b.permite(0) else "X" for i in range(12)))
print("1 por s: ", "".join("." if b.permite(t) else "X" for t in range(1, 13)))
```

O **balde de fichas** tolera uma rajada curta e barra o abuso contínuo.

## Uma cultura, não uma bronca

Quem clica num golpe e tem medo de punição **esconde**, e o prejuízo cresce. Agradeça a quem avisa rápido. Treine com exemplos reais, e desenhe sistemas em que um clique errado não seja o fim.

?? Você recebe uma mensagem de voz do seu diretor, com a voz dele, pedindo um Pix urgente. O que fazer?
== Vozes são clonadas com poucos segundos de áudio. A voz não prova mais nada.
== Ligue para o número que você já tinha. Combine com a equipe e a família uma palavra-código, e tenha a regra de que transferências urgentes sempre têm uma segunda confirmação.

? Qual é o verdadeiro dono de https://loja.com.promo-hoje.net/oferta?
+ promo-hoje.net
- loja.com
- oferta
- promo-hoje.com
= Lê-se da direita para a esquerda, antes da primeira barra.
? O que diz a regra 3-2-1 de backup?
+ Três cópias, em duas mídias, uma fora do local
- Três senhas, dois fatores, um dono
- Três discos no mesmo computador
- Uma cópia a cada três dias
= E ao menos uma desligada da rede, para o ransomware não alcançar.
? Alguém da equipe clicou num link suspeito. A melhor reação é
+ agradecer o aviso rápido e agir para conter
- punir publicamente
- ignorar, se nada aconteceu ainda
- pedir que ninguém comente
= Medo de punição faz as pessoas esconderem, e o tempo é o que mais importa.

# Segurança em redes e sistemas
> Protocolos, Princípios, Ataques
Proteger um servidor é reduzir a superfície: menos portas, menos programas, menos permissões, menos tempo sem atualizar.

## Firewall

Filtra o que entra e sai. O básico: **negue tudo e abra o necessário**.

```texto
entrada:
  443/tcp   de qualquer lugar      -> permite (site)
  22/tcp    só da rede da equipe   -> permite (administração)
  5432/tcp  só do servidor do site -> permite (banco)
  resto                            -> nega
```

Um banco de dados aberto para a internet é encontrado por robôs em **minutos**. Não é exagero: há buscadores especializados, como o Shodan, que varrem tudo.

Um firewall **com estado** lembra as conexões: a resposta de um pedido que saiu de dentro pode entrar.

## Administrar à distância: SSH

- Entre com **chaves**, não com senha.
- Desative o login direto do `root`.
- Proteja a chave privada com uma frase e nunca a coloque num repositório.

```bash
ssh-keygen -t ed25519          # cria o par
ssh-copy-id ana@servidor       # leva a pública
```

## VPN e confiança zero

A **VPN** cria um túnel cifrado até uma rede. Ela **não** deixa você anônimo: só troca quem vê seu tráfego, do provedor para a empresa da VPN.

O modelo antigo era um castelo: difícil entrar e, dentro, confiança total. Um notebook infectado passava pelo portão e circulava à vontade. A **confiança zero** (*zero trust*) verifica cada pedido, venha de onde vier.

## Segredos no lugar certo

```passos Onde guardar uma senha de banco de dados
no código
> Vai para o Git e fica no histórico para sempre, mesmo que você apague depois.
---
num arquivo .env fora do Git
> Bom para desenvolver. Ponha .env no .gitignore antes do primeiro commit.
---
num cofre de segredos do provedor
> Bom para produção: acesso controlado, registro de uso, troca automática.
---
vazou? troque a senha. Já.
> Apagar o commit não adianta: robôs copiam repositórios públicos em segundos.
```

## Registro e detecção

Você não pode reagir ao que não vê. Registre logins, falhas, mudanças de permissão e exclusões. **Não** registre senhas nem dados pessoais além do necessário. Guarde os registros em outro servidor, para o invasor não apagá-los.

```python rodar
eventos = [(1, "ana", "ok"), (2, "root", "falha"), (3, "root", "falha"), (4, "bia", "falha"), (5, "root", "falha"),
           (6, "root", "falha"), (7, "bia", "ok"), (8, "root", "falha"), (9, "root", "ok"), (500, "caio", "falha")]
janela, limite, alertas, falhas = 60, 5, [], {}
for t, quem, r in eventos:
    f = [x for x in falhas.get(quem, []) if t - x < janela]
    if r == "falha":
        f.append(t)
    elif len(f) >= limite:
        alertas.append("t=%d: %s ENTROU depois de %d falhas seguidas" % (t, quem, len(f)))
    falhas[quem] = f
print("\n".join(alertas))
```

Uma falha é um dedo torto; cinco falhas e um sucesso podem ser uma invasão. Bons alertas são **poucos e certeiros**.

## Quando acontecer

1. **Conter:** isole a máquina da rede. Não a desligue de cara: a memória tem pistas.
2. **Investigar:** o que foi acessado, desde quando?
3. **Erradicar e recuperar:** reinstale a partir do zero, restaure uma cópia limpa, troque **todas** as credenciais.
4. **Comunicar:** se dados pessoais vazaram com risco relevante, a LGPD exige avisar a ANPD e as pessoas.
5. **Aprender:** uma reunião sem culpados. Por que foi possível?

Tenha esse plano escrito, com telefones, **antes**.

?? Um servidor antigo não pode ser atualizado, porque o sistema de que a empresa depende só roda nele. O que fazer?
== Isolar: uma rede separada, só com a porta necessária, só para quem precisa, com vigilância reforçada.
== E um plano com data para substituí-lo. "Não pode ser atualizado" é uma dívida que rende juros.

? Qual é a melhor configuração inicial de um firewall?
+ Negar tudo e liberar só o necessário
- Liberar tudo e bloquear o que der problema
- Bloquear apenas a porta 80
- Deixar o banco de dados aberto à internet
= O que ninguém previu fica bloqueado.
? Uma senha foi enviada por engano a um repositório público. O que fazer primeiro?
+ Trocar a senha
- Apagar o commit
- Tornar o repositório privado
- Esperar para ver se alguém usou
= Robôs copiam em segundos. A senha deve ser considerada conhecida.
? Uma VPN comercial garante
+ um túnel cifrado até a empresa que a oferece
- anonimato completo
- proteção contra vírus
- que os sites visitados são confiáveis
= Dali em diante, quem vê o tráfego é ela. Escolha em quem confiar.

# Escrever código seguro
> Princípios, Autenticação, Conceitos
Segurança acrescentada no final é remendo. Nesta aula, ela entra no dia a dia de quem programa: do primeiro desenho à publicação.

## Um caso para revisar

Este código atende a um pedido de troca de senha. Leia e conte os problemas antes de seguir.

```python
def trocar_senha(pedido):
    usuario = pedido["usuario"]
    nova = pedido["nova"]
    sql = "UPDATE contas SET senha = '" + nova + "' WHERE nome = '" + usuario + "'"
    banco.executar(sql)
    print("senha de", usuario, "trocada para", nova)
    return "ok"
```

```passos Achando as falhas
usuario = pedido["usuario"]
> 1. Quem é o usuário vem do próprio pedido. Qualquer um troca a senha de qualquer um.
---
não pede a senha atual
> 2. Um celular esquecido desbloqueado basta para tomar a conta.
---
sql = "UPDATE ..." + nova + ...
> 3. Injeção de SQL.
---
senha = nova
> 4. Senha guardada em texto puro.
---
print("senha de", usuario, "trocada para", nova)
> 5. Senha escrita no registro.
---
return "ok"
> 6. As outras sessões continuam abertas, e a pessoa não é avisada.
```

Seis falhas em seis linhas, e o código **funciona**. Nenhum teste comum acusaria nada.

## A versão corrigida

```python rodar
import hashlib, binascii
def resumo(senha, sal):
    r = (sal + senha).encode()
    for i in range(500): r = hashlib.sha256(r).digest()   # em produção: Argon2id
    return binascii.hexlify(r).decode()

contas = {"ana": {"sal": "a1", "senha": resumo("antiga-senha-boa", "a1"), "sessoes": ["s1", "s2"]}}
COMUNS = {"123456789012", "senhasenhasenha"}

def trocar(sessao_de, sessao, atual, nova):
    c = contas.get(sessao_de)
    if c is None or sessao not in c["sessoes"]: return "401: entre de novo"
    if resumo(atual, c["sal"]) != c["senha"]: return "403: senha atual incorreta"
    if len(nova) < 12 or nova in COMUNS: return "400: escolha uma senha mais longa e menos comum"
    c["sal"] = "b7"
    c["senha"] = resumo(nova, c["sal"])
    c["sessoes"] = [sessao]
    return "200: trocada; as outras sessões foram encerradas"

print(trocar("ana", "falsa", "x", "y"))
print(trocar("ana", "s1", "errei", "nova-senha-comprida"))
print(trocar("ana", "s1", "antiga-senha-boa", "curta"))
print(trocar("ana", "s1", "antiga-senha-boa", "cavalo-azul-na-lua"))
print("sessões:", contas["ana"]["sessoes"])
```

Quem é a pessoa vem da **sessão**, e nunca do que ela digitou.

## Segurança em cada etapa

| Etapa | O que fazer |
|---|---|
| Projeto | STRIDE; que dados realmente preciso guardar? |
| Código | bibliotecas prontas para senha, sessão e cifra |
| Revisão | outra pessoa lê, com uma lista em mãos |
| Automação | análise estática, busca de segredos, dependências vulneráveis |
| Publicação | HTTPS, cabeçalhos de segurança, contas com privilégio mínimo |
| Operação | registros, atualizações, backup testado |

## A cadeia de suprimentos

Seu projeto usa 20 bibliotecas, que usam 800. Cada uma é código de estranhos, rodando com seus poderes.

- Fixe as versões, com o arquivo de trava (`package-lock.json`).
- Desconfie de nomes parecidos: `reqeusts` não é `requests`.
- Menos dependências. Uma biblioteca para 5 linhas raramente vale o risco.
- Em 2024, um colaborador paciente passou dois anos ganhando confiança num projeto chamado XZ para inserir uma porta dos fundos. Foi descoberto porque um engenheiro estranhou meio segundo de lentidão.

## Dados: o melhor é não ter

O dado que você não coleta não vaza. Precisa mesmo da data de nascimento, ou só saber se é maior de idade? Apague o que não usa mais. Isso é segurança e também é a LGPD.

## Lista de bolso

1. A identidade vem da sessão?
2. A permissão é conferida no servidor, para **este** item?
3. Toda consulta usa parâmetros?
4. Tudo o que é mostrado é escapado?
5. Há algum segredo no código ou no registro?
6. Os erros revelam detalhes internos?
7. Há limite de tentativas?
8. O que acontece se este serviço cair?

?? "Nosso site é pequeno, ninguém vai nos atacar." Como responder?
== Os ataques são automáticos. Robôs testam a internet inteira, sem saber nem querer saber quem é você.
== Um site pequeno serve para mandar spam, minerar moedas, atacar outros e testar as senhas dos seus usuários em lugares maiores.

? De onde o servidor deve tirar a identidade de quem fez o pedido?
+ Da sessão autenticada
- De um campo do formulário
- Do endereço da página
- De um texto escondido na tela
= Tudo o que vem no pedido pode ser alterado por quem o envia.
? Depois de uma troca de senha, é boa prática
+ encerrar as outras sessões e avisar a pessoa
- enviar a senha nova por e-mail
- gravar a senha no registro
- manter tudo como está
= Se a conta estava invadida, o intruso é desconectado.
? Por que evitar dependências desnecessárias?
+ Cada uma é código de terceiros que roda com os poderes do seu programa
- Porque a lei limita a quantidade
- Porque elas não funcionam juntas
- Um programa só pode usar um número limitado de bibliotecas de cada vez
= Quanto mais peças, mais lugares por onde algo malicioso pode entrar.

# Pensar como quem ataca: modelo de ameaças @11
Trancar a porta da frente com três cadeados e deixar a janela aberta. Acontece em casa e em software. Antes de escolher defesas, desenhe o sistema e pergunte: **quem** quer **o quê**, e **por onde** entraria?

## Quatro perguntas

O **modelo de ameaças** cabe em uma folha:

1. O que estamos construindo?
2. O que pode dar errado?
3. O que vamos fazer a respeito?
4. Ficou bom o bastante?

Faça **antes** de programar. Mudar um desenho custa uma borracha.

## Desenhar os limites de confiança

Marque no desenho cada lugar em que um dado passa de um lado **menos** confiável para um mais confiável: do navegador para o servidor, do servidor para o banco, de um serviço de fora para dentro. É ali que se confere tudo.

O erro mais comum: confiar no navegador. O botão está escondido, o campo está bloqueado, o preço veio da página. Tudo isso o usuário pode mudar com duas teclas.

## STRIDE: uma lista para não esquecer

A Microsoft organizou as ameaças em seis letras:

```ligar A ameaça e a defesa principal
fingir ser outro (S) = autenticação
alterar dados (T) = assinatura e controle de acesso
negar que fez (R) = registro confiável
vazar informação (I) = cifra e permissões
derrubar o serviço (D) = limites e folga
ganhar poderes (E) = autorização no servidor
```

Passe cada seta do desenho por essas seis perguntas. É chato e funciona.

## O que tratar primeiro

$ risco ≈ chance × estrago

```python rodar
ameacas = [("senha fraca de um administrador", 4, 5), ("aluno vê a nota de outro trocando o número no endereço", 5, 4),
           ("incêndio no servidor", 1, 5), ("alguém adivinha a cor favorita", 5, 1), ("biblioteca com falha conhecida", 4, 4)]
for nome, chance, dano in sorted(ameacas, key=lambda a: -a[1] * a[2]):
    r = chance * dano
    print("%2d %s %s" % (r, "TRATAR JÁ " if r >= 16 else "planejar  " if r >= 5 else "aceitar   ", nome))
```

A segunda linha tem nome: **referência direta insegura**. O endereço `/notas/1041` vira `/notas/1042`, e aparece a nota do colega. O servidor conferiu quem você é e **esqueceu** de conferir se aquilo é seu. É a falha mais comum da web, e nenhum firewall a percebe.

## Respostas possíveis

```classificar O que fizemos com o risco?
Reduzir: exigir dois fatores dos administradores; limitar tentativas de senha
Eliminar: parar de guardar o CPF, que ninguém usava; apagar a função de envio de arquivos que ninguém pede
Transferir: contratar um serviço de pagamento; fazer um seguro
Aceitar: registrar que o risco é pequeno e quem decidiu; rever no ano que vem
```

O segundo é o melhor de todos. Dado que você **não tem** não vaza.

## Camadas

Nenhuma defesa é perfeita. A **defesa em profundidade** supõe que a primeira vai falhar: senha forte, **e** segundo fator, **e** permissões mínimas, **e** registro, **e** alguém que olha o registro.

```ordenar texto Uma sessão de uma hora com a equipe
Desenhar o sistema em um quadro
Marcar os limites de confiança
Passar cada seta pelas seis letras
Dar nota de chance e estrago
Escolher as cinco maiores e um responsável para cada
Marcar a data para rever
```

?? Um sistema de provas on-line: o cronômetro roda no navegador, e o servidor aceita a hora que ele manda. Que ameaça é essa, e qual é a cura?
== Alterar dados: basta mudar o relógio ou o valor enviado.
== O servidor guarda a hora de **início** e compara com a sua hora ao receber. O cronômetro da tela é só um enfeite útil.

? Um limite de confiança é o ponto em que
+ um dado passa de uma parte menos confiável para outra mais confiável
- a senha expira
- o sistema é desligado
- termina o contrato
= É onde a conferência não pode faltar.
? Trocar o número no endereço e ver dados de outra pessoa mostra que faltou
+ conferir no servidor se a pessoa pode ver aquele item
- criptografar o disco
- uma senha mais longa
- um antivírus
= Autenticar não basta: é preciso autorizar cada acesso.
? A forma mais completa de tratar um risco com dados pessoais é
+ não coletar o que não é necessário
- escondê-los em outra pasta
- cobrar mais caro
- avisar no rodapé
= O que não existe não pode vazar.

# Investigar um incidente @12
São 3h, e o servidor está mandando dados para um endereço desconhecido. O instinto manda desligar tudo. Isso pode apagar as provas e avisar o invasor. Existe um roteiro para a pior noite do ano, e ele se escreve **antes** dela.

## As fases

```ordenar texto Resposta a incidentes
Preparar: contatos, cópias, registros e treino
Detectar: um alerta, uma reclamação, algo estranho
Conter: impedir que se espalhe
Erradicar: tirar o invasor e a porta por onde entrou
Recuperar: voltar ao normal, vigiando de perto
Aprender: uma reunião sem culpados
```

**Conter** não é formatar. É isolar a máquina da rede, trocar as senhas e chaves, e guardar uma **cópia** do disco e da memória para estudo.

## Ler os rastros

O registro (*log*) conta a história, se alguém o guardou fora da máquina invadida:

```python rodar
log = """02:11 187.4.2.9 login falhou ana
02:11 187.4.2.9 login falhou bruno
02:11 187.4.2.9 login falhou carla
02:12 187.4.2.9 login falhou davi
02:12 187.4.2.9 login ok elisa
02:14 187.4.2.9 baixou relatorio_alunos.csv
08:03 10.0.0.5 login falhou ana
08:03 10.0.0.5 login ok ana""".split("\n")
falhas, alvos = {}, {}
for l in log:
    hora, ip, acao, resto = l.split(" ", 3)
    if resto.startswith("falhou"):
        falhas[ip] = falhas.get(ip, 0) + 1
        alvos.setdefault(ip, set()).add(resto.split()[1])
    if resto.startswith("ok") and len(alvos.get(ip, ())) >= 3:
        print("ALERTA %s: %s tentou %d contas e entrou em '%s'" % (hora, ip, len(alvos[ip]), resto.split()[1]))
print("falhas por endereço:", sorted(falhas.items()))
```

Uma senha em **muitas** contas: isso é *password spraying*. Bloquear a conta depois de cinco erros não pega, porque cada conta errou uma vez só. É preciso olhar o conjunto.

A Ana, às 8h, só errou a digitação. Bons alertas distinguem os dois casos. Um que toca toda hora é desligado, e aí o próximo é o de verdade.

## Provas que valem

Se o caso for à polícia ou à justiça:

- trabalhe em uma **cópia**, nunca no original;
- calcule o **hash** do disco na hora e anote;
- registre quem pegou, quando e o que fez (cadeia de custódia).

```python rodar
import hashlib
def resumo(b):
    h = hashlib.sha256(b).digest()
    return "".join("%02x" % x for x in h)[:20]
original = b"conteudo do disco apreendido"
print("na apreensão:     ", resumo(original))
print("na perícia, igual:", resumo(b"conteudo do disco apreendido") == resumo(original))
print("mexeram em 1 byte:", resumo(b"conteudo do disco apreendidO"))
```

## Contar

Se vazaram dados pessoais com risco, a LGPD manda **comunicar** a autoridade (ANPD) e as pessoas, em prazo curto. Um bom aviso diz o que houve, que dados, o que você está fazendo e o que a pessoa deve fazer. Esconder custa mais: a notícia chega de qualquer jeito, e chega pior.

```classificar Fazer na hora ou evitar?
Fazer: isolar a máquina da rede; anotar cada ação com o horário; trocar as chaves de acesso
Evitar: formatar antes de copiar; discutir o caso no e-mail que pode estar invadido; pagar o resgate sem falar com ninguém
```

## Sequestro de dados

O **ransomware** cifra tudo e pede resgate. Pagar não garante a chave e financia o próximo golpe. Quem tem uma cópia **fora do alcance** da rede, testada, perde um dia. Quem não tem perde a empresa.

## Aprender sem caçar culpados

"O estagiário clicou no link" não é causa, é onde a história começa. Por que um clique bastou? Por que aquela conta tinha tanto poder? Por que demoramos seis horas para perceber? As respostas viram tarefas com dono e prazo.

```ligar O que se mede e o que revela
tempo até detectar = se alguém está olhando
tempo até conter = se há plano e contatos
quantas máquinas foram alcançadas = se a rede está dividida
mesmo erro duas vezes = se a reunião serviu para algo
```

?? A equipe achou o invasor, tirou o programa malicioso e voltou ao ar. Dois dias depois, ele estava lá de novo. O que faltou?
== Fechar a **porta**: a falha de entrada, ou uma senha roubada que continuou valendo.
== Procure também contas novas, tarefas agendadas e chaves deixadas para voltar.

? Conter um incidente significa, em primeiro lugar,
+ impedir que ele se espalhe, preservando as provas
- formatar todas as máquinas
- publicar nas redes sociais
- demitir o responsável
= A erradicação vem depois.
? Uma mesma origem que erra uma vez em centenas de contas diferentes sugere
+ tentativa de uma senha comum em muitas contas
- um usuário distraído
- um defeito no teclado
- uma cópia de segurança
= O bloqueio por conta não percebe; é preciso olhar por origem.
? O hash calculado na apreensão do disco serve para
+ provar que ele não foi alterado depois
- acelerar a leitura
- recuperar arquivos apagados
- descobrir a senha
= Qualquer mudança produz outro resumo.

# Privacidade por dentro da técnica @13
Uma empresa publicou dados "anônimos" de saúde, sem nomes. Uma pesquisadora, Latanya Sweeney, cruzou com a lista de eleitores e achou o prontuário do **governador** do estado. Bastaram três coisas: CEP, data de nascimento e sexo. Tirar o nome não é anonimizar.

## Quem é único

Sweeney estimou que esses três dados identificam a maioria da população dos Estados Unidos. Veja como a combinação estreita:

```python rodar
pessoas = [("49000", 1990, "F"), ("49000", 1990, "F"), ("49000", 1984, "M"), ("49010", 1984, "M"), ("49010", 1984, "M"),
           ("49010", 1971, "F"), ("49000", 1992, "F"), ("49020", 1988, "M"), ("49020", 1981, "M"), ("49010", 1975, "F")]
def menor_grupo(chave):
    c = {}
    for p in pessoas: c[chave(p)] = c.get(chave(p), 0) + 1
    return min(c.values()), sum(1 for v in c.values() if v == 1)
def mostrar(nome, chave): print("%s menor grupo %d, pessoas únicas %d" % ((nome + " " * (34 - len(nome)),) + menor_grupo(chave)))
mostrar("só o sexo", lambda p: p[2])
mostrar("CEP e sexo", lambda p: (p[0], p[2]))
mostrar("CEP, ano e sexo", lambda p: p)
mostrar("região, década e sexo", lambda p: (p[0][:3], p[1] // 10 if p[1] >= 1980 else "antes", p[2]))
```

A última linha **generaliza**: CEP vira região, ano vira década. Uma tabela é **k-anônima** se cada pessoa se confunde com ao menos outras k − 1. Mesmo assim, se todos do grupo têm a mesma doença, o segredo vazou.

## Os nomes certos

```ligar O termo e o que significa
anonimizar = não há mais como voltar à pessoa
pseudonimizar = trocar o nome por um código, com a chave guardada
generalizar = trocar 37 anos por "30 a 39"
suprimir = apagar as linhas raras demais
minimizar = nem coletar
```

Para a LGPD, o pseudônimo **ainda é** dado pessoal. E o hash do CPF também: são só 100 bilhões de possibilidades, e uma placa de vídeo testa todas em pouco tempo.

## Privacidade diferencial

A ideia mais forte: somar um **ruído** calculado, de forma que a presença ou a ausência de **uma** pessoa quase não mude o resultado. É usada no censo dos Estados Unidos e em celulares.

Uma versão que dá para fazer com uma moeda. Pergunta delicada: "você já colou em prova?".

```passos A resposta com moeda
jogue a moeda em segredo: deu cara? Diga a verdade.
> Metade das respostas é sincera.
---
deu coroa? Jogue de novo: cara diz SIM, coroa diz NÃO.
> A outra metade é puro acaso.
---
alguém respondeu SIM
> Pode ter sido a moeda. Ninguém pode acusá-lo.
---
total de SIM = metade da verdade + um quarto
> Com muita gente, a conta desfaz o ruído.
```

```python rodar
import random
random.seed(10)
def pesquisa(n, verdade=0.30):
    sim = 0
    for _ in range(n):
        colou = random.random() < verdade
        sim += colou if random.random() < 0.5 else random.random() < 0.5
    return 2 * (sim / n - 0.25)
for n in [50, 1000, 20000]: print("com %5d pessoas, estimo %.0f%% (a verdade é 30%%)" % (n, 100 * pesquisa(n)))
```

Cada resposta é inútil sozinha, e o **conjunto** é preciso. Com 50 pessoas, não funciona: privacidade custa quantidade.

## Rastros que ninguém vê

A foto leva o local e o aparelho. O navegador tem uma combinação de tela, fontes e versão que costuma ser única. Um arquivo do Word guarda o autor.

```classificar É dado pessoal?
Sim: o endereço IP ligado a uma conta; a placa do carro; a gravação da voz; o código que substitui o nome
Não: a média de idade da cidade; quantas pessoas visitaram o site no mês; a temperatura da sala
```

## Projetar com privacidade

Padrão de fábrica **fechado**; prazo para apagar; cada pessoa pode ver, corrigir, levar e excluir o que é seu; quem acessa fica registrado. E a pergunta que poupa trabalho: **para que** precisamos disto?

?? A escola quer publicar as notas por número de matrícula, "para proteger os nomes". Protege?
== Não. Os colegas conhecem as matrículas, e a ordem costuma ser alfabética.
== Cada aluno deve ver só a sua, entrando com a própria conta. Para o público, a média e a distribuição da turma.

? Trocar os nomes por códigos, guardando a tabela de correspondência, é
+ pseudonimizar, e os dados continuam pessoais
- anonimizar
- criptografar a internet
- apagar os dados
= Quem tem a tabela volta à pessoa.
? Uma tabela k-anônima com k = 5 garante que
+ cada pessoa se confunde com pelo menos outras quatro
- há cinco colunas
- só cinco pessoas foram ouvidas
- ninguém sabe a senha
= Considerando as colunas que poderiam identificá-la.
? A privacidade diferencial protege as pessoas
+ acrescentando um ruído controlado aos resultados
- escondendo o banco de dados
- proibindo estatísticas
- usando senhas maiores
= A participação de uma pessoa quase não altera o que se publica.

# Desafio final: uma investigação
> Ataques, Hash, Criptografia, Conceitos
Hora de juntar tudo num caso fictício. Você é chamado porque "algo estranho aconteceu" no sistema de uma escola. Resolva por etapas, tentando responder antes de ler.

## A cena

Segunda-feira, 8h. Três alunos têm notas 10 que os professores não deram. O sistema é um site com banco de dados. Você recebe o registro.

```python rodar
log = """02:11:04 203.0.113.9 GET /login 200
02:11:05 203.0.113.9 POST /login user=prof.lima 401
02:11:05 203.0.113.9 POST /login user=prof.souza 401
02:11:06 203.0.113.9 POST /login user=prof.alves 200
02:11:30 203.0.113.9 GET /nota?id=310 200
02:11:31 203.0.113.9 GET /nota?id=311 200
02:11:32 203.0.113.9 GET /nota?id=312 200
02:12:10 203.0.113.9 POST /nota?id=311 200
02:12:15 203.0.113.9 POST /nota?id=350 200
02:12:21 203.0.113.9 POST /nota?id=377 200
07:40:00 198.51.100.4 POST /login user=prof.alves 200
07:41:12 198.51.100.4 POST /nota?id=120 200"""

turma_do_alves = set(range(100, 150))
por_ip = {}
for l in log.split("\n"):
    h, ip, metodo, rota = l.split(" ")[:4]
    por_ip.setdefault(ip, []).append((h, metodo, rota, l.split(" ")[-1]))
for ip in sorted(por_ip):
    ev = por_ip[ip]
    fora = [r for h, m, r, c in ev if "id=" in r and int(r.split("=")[1]) not in turma_do_alves and m == "POST"]
    print(ip, "| de", ev[0][0], "a", ev[-1][0], "|", len(ev), "ações | notas alteradas fora da turma:", fora)
```

## Etapa 1: o que aconteceu?

Um endereço tentou **três contas, uma vez cada**, com um segundo entre elas. Na terceira, entrou. É pulverização de senha: uma senha comum em muitas contas.

## Etapa 2: que falhas permitiram?

```passos A corrente de falhas
1. senha fraca do prof. Alves
> A porta de entrada.
---
1 + 2. sem segundo fator
> Uma senha descoberta bastou.
---
1 + 2 + 3. sem limite de tentativas por endereço
> Três contas em dois segundos, às 2 da manhã, e nenhum alarme.
---
1 + 2 + 3 + 4. o sistema deixou o professor alterar notas de OUTRA turma
> Quebra de controle de acesso. Com a conferência, o estrago pararia nas turmas dele.
```

Incidentes quase nunca têm uma causa. Têm uma corrente, e **quebrar qualquer elo** teria evitado ou reduzido o dano.

## Etapa 3: as notas são só essas três?

Você não pode confiar no banco, que foi alterado. Mas a escola guarda, toda noite, um arquivo com resumos encadeados. Cada linha inclui o resumo da anterior.

```python rodar
import hashlib, binascii
def h(t): return binascii.hexlify(hashlib.sha256(t.encode()).digest()).decode()[:12]
def encadear(linhas):
    r, saida = "inicio", []
    for l in linhas:
        r = h(r + "|" + l)
        saida.append(r)
    return saida

domingo = ["310:7.0", "311:4.5", "312:8.0", "350:3.0", "377:5.5"]
selo = encadear(domingo)
hoje = ["310:7.0", "311:10", "312:8.0", "350:10", "377:10"]
agora = encadear(hoje)
primeira = [i for i in range(5) if agora[i] != selo[i]][0]
print("a cadeia quebra a partir de:", hoje[primeira])
print("alteradas:", [b for a, b in zip(domingo, hoje) if a != b])
```

Mudar uma linha muda todos os resumos seguintes. Para esconder a fraude, seria preciso refazer a cadeia e trocar a cópia guardada fora dali. É a ideia central de uma *blockchain*, sem moeda nenhuma.

## Etapa 4: responder

1. **Conter:** encerrar as sessões do professor, bloquear o endereço, congelar alterações de notas.
2. **Preservar:** copiar registros e banco antes de mexer.
3. **Corrigir os dados** a partir da cópia íntegra, com a confirmação dos professores.
4. **Corrigir as causas:** as quatro, não só a senha.
5. **Comunicar:** direção, professores, famílias dos alunos afetados. Houve acesso a dados pessoais de menores: avaliar o aviso à ANPD.

Um cuidado: os três alunos beneficiados **não** são automaticamente culpados. Alguém pode ter querido prejudicá-los, ou disfarçar uma única nota entre três. O registro mostra o que um **endereço** fez, não uma pessoa.

## Etapa 5: evitar o próximo

| Medida | Elo que quebra | Esforço |
|---|---|---|
| Segundo fator para professores | 2 | baixo |
| Conferir a turma no servidor | 4 | baixo |
| Limite por endereço e alerta noturno | 3 | médio |
| Bloquear senhas comuns no cadastro | 1 | baixo |
| Aviso ao professor a cada nota alterada | detecção | médio |

## Continue praticando

Faça o OWASP Juice Shop no seu computador, participe de um CTF (há vários para iniciantes, como o picoCTF) e leia relatórios públicos de incidentes. Quem só estuda ataques vira turista; quem corrige, vira profissional.

?? O diretor quer publicar os nomes dos três alunos como suspeitos. O que você recomenda?
== Não. Não há prova contra eles, são menores, e a exposição causaria um dano real e ilegal.
== Entregue os fatos a quem deve apurar, com os registros preservados. Investigar é separar o que se **sabe** do que se **supõe**.

? Testar uma mesma senha comum em muitas contas chama-se
+ pulverização de senhas
- injeção de SQL
- força bruta em uma conta
- negação de serviço
= Escapa do limite por conta, porque cada uma recebe poucas tentativas.
? Por que resumos encadeados ajudam a detectar alterações?
+ Mudar um registro altera todos os resumos seguintes
- Eles cifram as notas
- Eles impedem o acesso ao banco
- Eles corrigem os valores sozinhos
= Comparando com uma cópia guardada fora, vê-se onde a cadeia quebra.
? Antes de corrigir o sistema invadido, deve-se
+ preservar cópias dos registros e dos dados
- apagar os registros antigos para liberar espaço
- publicar os nomes dos suspeitos
- reiniciar tudo imediatamente
= Sem evidências, não se descobre a causa, e ela pode se repetir.
