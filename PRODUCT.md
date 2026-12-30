# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Uma única pessoa: quem criou o app, desenvolvedor(a), acompanhando a própria busca de emprego no Brasil. Usa no computador e no celular.

## Product Purpose

Acompanhar candidaturas, entrevistas e retornos em um só lugar. Ao abrir, a primeira necessidade é ver o panorama: em que etapa está cada candidatura. Em seguida, saber quem cobrar e o que vem pela frente.

## Positioning

O app conta os dias desde o último sinal da empresa e avisa quando é hora de cobrar um retorno, com a mensagem pronta.

## Operating Context

Consultas curtas e frequentes, entre candidaturas e entrevistas. A cobrança sai pelo WhatsApp, pelo e-mail ou por cópia da mensagem.

## Capabilities and Constraints

- PWA em Angular, funciona offline, sem conta e sem servidor. Publicado no GitHub Pages com rotas em `#`.
- Os dados ficam só no navegador, na chave `vagas:v1`. O formato salvo e o backup em JSON precisam continuar compatíveis.
- Situações: Candidatura enviada, Entrevista marcada, Aguardando retorno, Proposta recebida, Não aprovado, Desisti.
- Regras de cobrança em `src/app/dados/vaga.ts`: prazo ajustável de 1 a 60 dias, ou o dia seguinte à data de retorno prometida.
- Funções a preservar: busca, filtros, ordenação, registrar cobrança e resposta, histórico, desfazer, backup e restauração.

## Brand Commitments

- Nome: Minhas vagas.
- Textos em português do Brasil, diretos e em linguagem comum.
- Nenhum compromisso visual: cores, ícone, fonte e organização das telas podem mudar.

## Evidence on Hand

Oito vagas fictícias em `src/app/dados/exemplos.ts`, sempre identificadas como exemplos.

## Product Principles

- O panorama vem primeiro; o detalhe fica a um toque.
- O app mostra o que fazer agora, sem exigir que a pessoa calcule datas.
- Nada se perde: mudanças podem ser desfeitas e o backup fica à mão.
