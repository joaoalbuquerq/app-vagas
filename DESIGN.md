---
name: Minhas vagas
description: Um álbum de figurinhas para acompanhar a busca de emprego.
colors:
  noite: "#1b1464"
  amarelo: "#ffc61a"
  coral: "#ff5a36"
  azul: "#2b63f0"
  verde: "#00854b"
  lilas: "#cfcde6"
  alerta: "#b3240a"
  papel: "#ffffff"
  folha: "#eceaf8"
  tinta-suave: "#4f4a80"
typography:
  display:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "5rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 900
    lineHeight: 1.15
  body:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  foto: "5px"
  controle: "8px"
  figurinha: "10px"
components:
  button-primary:
    backgroundColor: "{colors.noite}"
    textColor: "{colors.papel}"
    rounded: "{rounded.controle}"
  button-add:
    backgroundColor: "{colors.amarelo}"
    textColor: "{colors.noite}"
    rounded: "{rounded.controle}"
  figurinha:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.noite}"
    rounded: "{rounded.figurinha}"
---

# Design System: Minhas vagas

## Overview

**Creative North Star: "Álbum de figurinhas"**

Cada empresa é uma figurinha colada na página colorida da sua etapa. A cor diz em que etapa a vaga está antes de qualquer leitura. Os controles são os comuns da web: busca, seletores, botões e links.

**Key Characteristics:**

- Um campo inteiro de cor por etapa, sem bordas entre eles.
- Moldura branca e iniciais enormes.
- Uma barra azul-noite para tudo o que comanda a tela.

## Colors

Os valores vivem em `src/styles.css`, com a versão do tema escuro em `light-dark()`.

- **Aguardando retorno:** coral. **Entrevista marcada:** amarelo. **Candidatura enviada:** azul. **Proposta recebida:** verde. **Não aprovado e Desisti:** lilás.
- `[data-situacao]` define `--campo`, `--sobre-campo`, `--foto` e `--letra`; use esses nomes, não a cor direta.

**The Cor é Etapa Rule.** Uma cor de etapa nunca é usada como enfeite. O vermelho de alerta significa só "cobrar" ou uma ação destrutiva.

## Typography

Só Rubik. Peso 900 nas iniciais, no nome do app e no título de cada página do álbum; 500 a 700 nos demais títulos, nomes e botões; 400 no texto.

## Layout

As páginas do álbum se distribuem por `flex`, com largura proporcional à quantidade de vagas, e preenchem a tela. Acima de 12 vagas, ou abaixo de 720px, a figurinha deita e ocupa menos altura. No celular as páginas ficam uma sob a outra.

## Elevation & Depth

Plano. Só o popup tem sombra, e a figurinha no instante em que é colada.

## Shapes

Raio de 10px na figurinha, 8px nos controles, 5px na área de cor e na tarja.

## Components

- **Figurinha:** iniciais, empresa, cargo e tarja com o prazo ou a data. A figurinha inteira abre a vaga.
- **Tarja:** lilás-claro para informação, vermelha para cobrar.
- **Espaço vazio:** contorno tracejado na cor do texto da página.
- **Topo do detalhe:** campo na cor da etapa com a figurinha pequena.
- **Colar:** a figurinha que mudou de etapa assenta na página nova em 420ms; sem animação para quem prefere menos movimento.

## Do's and Don'ts

- Do: manter todas as figurinhas de uma página do mesmo tamanho.
- Do: conferir contraste nos dois temas ao mexer em `--campo`.
- Don't: criar cartões cinza ou bordas entre as páginas do álbum.
- Don't: usar uma segunda família de letra.
