# Minhas vagas

PWA em Angular para acompanhar candidaturas, entrevistas e retornos. Funciona offline e guarda tudo
no próprio navegador, sem conta e sem servidor.

## Rodar

Precisa do Node 22.22.3 ou mais novo.

```bash
npm install
npm start          # http://localhost:4200
npm test
```

O modo offline e a instalação só existem na versão de produção:

```bash
npm run build
npx http-server dist/app-vagas/browser -p 8080
```

## Publicar

Envie o conteúdo de `dist/app-vagas/browser` para qualquer hospedagem estática com HTTPS (GitHub
Pages, Netlify, Vercel, Cloudflare Pages). As rotas usam `#`, então não é preciso configurar
redirecionamento. Depois de publicado, o navegador oferece "Instalar app".

## Como o app decide quando cobrar

- Conta os dias desde o último sinal da empresa: candidatura, entrevista feita ou resposta.
- Avisa após 7 dias (ajustável em "Backup e ajustes") ou no dia seguinte à data de retorno prometida.
- Registrar uma cobrança adia o próximo aviso, mas não zera os dias sem resposta.
- Quando a data da entrevista passa, a vaga muda sozinha para "Aguardando retorno".

## Onde mexer

- `src/app/dados/vaga.ts`: situações, regras de cobrança, filtros e mensagem sugerida
- `src/app/dados/armazenamento.ts`: gravação, backup e desfazer
- `src/app/telas/`: detalhe, formulário e ajustes
- `src/styles.css`: cores e tipografia
