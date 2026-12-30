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

Cada push na `main` testa, compila e publica o app no GitHub Pages
(`.github/workflows/publicar.yml`). Em Settings > Pages, a opção Source precisa estar em
"GitHub Actions"; com "Deploy from a branch", o site mostra este README.

Em outra hospedagem, envie o conteúdo de `dist/app-vagas/browser`. As rotas usam `#`, então não é
preciso configurar redirecionamento. Se o app ficar em uma subpasta, compile com
`npm run build -- --base-href /subpasta/`; sem isso, o modo offline não funciona.

## Como o app decide quando cobrar

- Conta os dias desde o último sinal da empresa: candidatura, entrevista feita ou resposta.
- Avisa após 7 dias (ajustável em "Backup e ajustes") ou no dia seguinte à data de retorno prometida.
- Registrar uma cobrança adia o próximo aviso, mas não zera os dias sem resposta.
- Quando a data da entrevista passa, a vaga muda sozinha para "Aguardando retorno".

## Onde mexer

- `src/app/dados/vaga.ts`: situações, regras de cobrança, filtros, iniciais e mensagem sugerida
- `src/app/dados/armazenamento.ts`: gravação, backup e desfazer
- `src/app/telas/`: lista, detalhe, formulário e ajustes
- `src/app/app.ts`: cabeçalho, popup e avisos
- `src/styles.css`: tipografia e a cor de cada etapa. As decisões visuais estão em `DESIGN.md`
