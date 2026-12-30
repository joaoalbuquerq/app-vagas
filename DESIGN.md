---
name: Minhas vagas
description: Um painel de rodoviária para acompanhar a busca de emprego.
colors:
  painel: "#07452f"
  painel-claro: "#0b5c3f"
  painel-linha: "#1f6b4e"
  painel-suave: "#c4e3d5"
  painel-apagado: "#9cc7b5"
  amarelo: "#ffd21f"
  mata: "#07301f"
  branco: "#ffffff"
  folha: "#e6f1ec"
  alerta: "#b3240a"
typography:
  numero:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 700
    lineHeight: 1
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.1
  linha:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.1
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  controle: "4px"
  popup: "6px"
components:
  button-primary:
    backgroundColor: "{colors.amarelo}"
    textColor: "{colors.mata}"
    rounded: "{rounded.controle}"
  button-add:
    backgroundColor: "{colors.mata}"
    textColor: "{colors.branco}"
    rounded: "{rounded.controle}"
---

# Design System: Minhas vagas

## Overview

**Creative North Star: "Painel de rodoviária"**

A tela inicial é um painel de partidas: uma linha grande por vaga, com o que vem primeiro no topo. O verde e o amarelo vêm das placas de estrada do Brasil. A maquete de origem é a opção "Painel de rodoviária" do impeccable.

**Key Characteristics:**

- Faixa amarela com o nome, a busca e as ações.
- Contagem por etapa em números grandes, que também é o filtro.
- Uma linha por vaga: empresa e cargo, etapa, prazo ou data, e o botão de cobrar.

## Colors

Os valores vivem em `src/styles.css`. O painel é igual nos temas claro e escuro; só o popup muda, com `light-dark()`.

**The Amarelo é Ação Rule.** Dentro do painel, o amarelo marca apenas o que pede ação: o prazo vencido e o botão de cobrar. O vermelho aparece só no popup, para recusa, erro ou exclusão, e na faixa de falha ao salvar.

`app-lista` redefine `--acao`, `--tinta` e `--folha` para o fundo verde, e `.capa` para o fundo amarelo. Use esses nomes nos componentes, não a cor direta.

## Typography

Barlow Condensed nos títulos, nos números e nas linhas do painel. Barlow no cargo, nos controles e no texto corrido.

## Layout

Tabela de quatro colunas no computador. Até 860px, cada vaga vira um bloco: empresa e prazo em cima, etapa e botão embaixo. Até 1100px, a contagem ocupa duas linhas de três. Acima de 12 vagas, as linhas ficam mais baixas.

## Elevation & Depth

Plano. Só o popup tem sombra.

## Shapes

Raio de 4px nos controles e 6px no popup. O painel não tem cantos arredondados.

## Components

- **Linha:** a linha inteira abre a vaga. Encerradas ficam apagadas, no fim.
- **Contagem:** a etapa escolhida fica branca. "Encerradas" junta "Não aprovado" e "Desisti".
- **Virar:** quando a vaga muda de etapa, os textos da linha giram como as palhetas do painel, em 480ms, depois que o popup fecha. Sem animação para quem prefere menos movimento.
- **Topo do detalhe:** repete a linha do painel em tamanho maior.

## Do's and Don'ts

- Do: manter uma vaga por linha e a urgência no topo.
- Do: conferir contraste nos dois temas ao mexer nas cores do popup.
- Don't: dar uma cor para cada etapa.
- Don't: usar amarelo como enfeite dentro do painel.
