# Amigo Secreto 🎄

Site estático de amigo secreto. Cada pessoa recebe um link que mostra só quem ela tirou, com contagem regressiva e explosão. Não usa banco de dados, servidor, CDN nem serviço externo; até a música é sintetizada no navegador.

## Publicar (uma vez)

1. No plano gratuito do GitHub, o Pages só funciona em repositório **público** (Settings → General → Change visibility). No plano Pro, pode continuar privado.
2. Settings → Pages → Source: **GitHub Actions**.
3. Coloque o código na `main`. A partir daí, todo commit na `main` republica o site.

## Usar

1. Abra a página de administração e entre com a senha.
2. Aperte **Sortear** e copie a mensagem de cada pessoa.
3. Para oficializar, edite `sorteioOficial` em [`site/config.js`](site/config.js) com o número do sorteio e faça o commit. Os links dos outros sorteios param de abrir. O texto das mensagens também fica nesse arquivo.

Para ver o show sem descobrir nada, abra o site com `#teste` no final. Abrir um link de verdade mostra um resultado de verdade: se testar assim, use outro sorteio na hora de valer.

## Como o segredo é guardado

- `site/dados.js` tem 180 bilhetes cifrados com AES-256-GCM, todos do mesmo tamanho e fora de ordem. A chave de cada um só existe no link da pessoa, depois do `#`, parte que o navegador não envia ao servidor.
- A senha do admin não está escrita em lugar nenhum. Ela abre um cofre cifrado (PBKDF2, 1 milhão de voltas) com os códigos dos links. **Não coloque a senha neste repositório.**
- Quem tiver a senha ou o link de alguém consegue ver o resultado. O cofre é público, então dá para tentar adivinhar a senha offline: quanto mais longa, melhor.

## Gerar sorteios novos ou trocar pessoas

Precisa do Node 20 ou mais novo. Os links antigos param de funcionar.

```sh
# opcional: participantes.txt com um nome por linha (fica fora do git).
# Sem ele, os nomes atuais são reaproveitados.
SENHA='sua senha' node ferramentas/sorteio.mjs gerar
SENHA='sua senha' node ferramentas/sorteio.mjs conferir
```

Para trocar a senha, crie o `participantes.txt` e gere com a senha nova. Cada sorteio é uma roda única com todo mundo: ninguém tira a si mesmo e a revelação não fecha antes da última pessoa.
