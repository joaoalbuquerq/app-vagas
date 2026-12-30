import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Armazenamento } from '../dados/armazenamento';
import { comHora, dias, relativa } from '../dados/datas';
import { vagasDeExemplo } from '../dados/exemplos';
import {
  Coluna,
  Entrevista,
  Filtro,
  Ordem,
  SEM_FILTRO,
  SITUACOES,
  Situacao,
  filtrar,
  nomeSituacao,
  ordenar,
} from '../dados/vaga';

/** Página principal: o que cobrar hoje, filtros e tabela de vagas. */
@Component({
  imports: [RouterLink],
  selector: 'app-lista',
  styleUrl: './lista.css',
  templateUrl: './lista.html',
})
export class Lista {
  protected readonly dados = inject(Armazenamento);
  private readonly router = inject(Router);

  protected readonly nomeSituacao = nomeSituacao;
  protected readonly situacoes = SITUACOES;
  protected readonly dias = dias;
  protected readonly colunas: { id: Coluna; nome: string }[] = [
    { id: 'empresa', nome: 'Empresa' },
    { id: 'cargo', nome: 'Cargo' },
    { id: 'silencio', nome: 'Sem retorno há' },
    { id: 'situacao', nome: 'Situação' },
  ];

  protected readonly filtro = signal<Filtro>(SEM_FILTRO);
  protected readonly ordem = signal<Ordem>(null);

  protected readonly totais = computed(() => {
    const t: Partial<Record<Situacao, number>> = {};
    for (const a of this.dados.acompanhadas()) t[a.situacao] = (t[a.situacao] ?? 0) + 1;
    return t;
  });

  protected readonly lista = computed(() =>
    ordenar(filtrar(this.dados.acompanhadas(), this.filtro()), this.ordem()),
  );

  protected readonly titulo = computed(() => {
    const cobrar = this.dados.paraCobrar();
    if (cobrar.length === 1) return `Cobre um retorno da ${cobrar[0].vaga.empresa}`;
    if (cobrar.length) return `Cobre um retorno de ${cobrar.length} empresas`;
    return this.dados.acompanhadas().length
      ? 'Nenhum retorno para cobrar hoje'
      : 'Acompanhe cada vaga até a resposta';
  });

  protected carregarExemplos() {
    this.dados.usarExemplos(vagasDeExemplo(this.dados.hoje()));
  }

  protected async apagarExemplos() {
    if ((await this.router.navigateByUrl('/')) === false) return;
    this.dados.apagarExemplos();
  }

  protected quando(e: Entrevista) {
    return comHora(relativa(e.data, this.dados.hoje()), e.hora);
  }

  protected filtrarPor(f: Partial<Filtro>) {
    this.filtro.update((atual) => ({ ...atual, ...f }));
  }

  protected limparFiltros() {
    this.filtro.set(SEM_FILTRO);
  }

  /** Primeiro clique ordena, o segundo inverte e o terceiro volta à ordem padrão. */
  protected ordenarPor(coluna: Coluna) {
    // Na coluna de dias, interessa ver antes quem está há mais tempo sem responder.
    const inicio = coluna === 'silencio';
    this.ordem.update((o) =>
      o?.coluna !== coluna
        ? { coluna, desc: inicio }
        : o.desc === inicio
          ? { coluna, desc: !inicio }
          : null,
    );
  }

  protected sentido(coluna: Coluna) {
    const o = this.ordem();
    return o?.coluna !== coluna ? null : o.desc ? 'descending' : 'ascending';
  }

  protected valor(e: Event) {
    return (e.target as HTMLInputElement).value;
  }
}
