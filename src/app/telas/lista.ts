import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Armazenamento } from '../dados/armazenamento';
import { comHora, dias, relativa } from '../dados/datas';
import { vagasDeExemplo } from '../dados/exemplos';
import {
  Coluna,
  Etapa,
  Filtro,
  Ordem,
  SEM_FILTRO,
  Situacao,
  VagaAcompanhada,
  filtrar,
  naEtapa,
  nomeSituacao,
  ordenar,
} from '../dados/vaga';

const ETAPAS: { id: Etapa; nome: string }[] = [
  { id: '', nome: 'Todas' },
  ...(['candidatura', 'aguardando', 'entrevista', 'proposta'] as const).map((id) => ({
    id,
    nome: nomeSituacao(id),
  })),
  { id: 'encerradas', nome: 'Encerradas' },
];

/** Tela inicial: um painel de partidas, com a contagem por etapa e uma linha por vaga. */
@Component({
  imports: [RouterLink],
  selector: 'app-lista',
  styleUrl: './lista.css',
  templateUrl: './lista.html',
})
export class Lista {
  /** Há uma tela aberta por cima; as linhas só viram quando ela fecha. */
  readonly coberta = input(false);

  protected readonly dados = inject(Armazenamento);
  private readonly router = inject(Router);

  protected readonly nomeSituacao = nomeSituacao;
  protected readonly filtro = signal<Filtro>(SEM_FILTRO);
  protected readonly ordem = signal<Ordem>(null);

  protected readonly semViradas: ReadonlySet<string> = new Set();
  protected readonly viradas = signal(this.semViradas);
  private antes: Map<string, Situacao> | null = null;

  protected readonly etapas = computed(() =>
    ETAPAS.map((e) => ({
      ...e,
      total: this.dados.acompanhadas().filter((a) => naEtapa(a, e.id)).length,
    })),
  );

  protected readonly lista = computed(() =>
    ordenar(filtrar(this.dados.acompanhadas(), this.filtro()), this.ordem()),
  );

  protected readonly titulo = computed(() => {
    const cobrar = this.dados.paraCobrar();
    if (cobrar.length === 1) return `Cobre um retorno da ${cobrar[0].vaga.empresa}`;
    if (cobrar.length) return `Cobre um retorno de ${cobrar.length} empresas`;
    return 'Nenhum retorno para cobrar hoje';
  });

  constructor() {
    effect(() => {
      const agora = new Map(this.dados.acompanhadas().map((a) => [a.vaga.id, a.situacao]));
      if (this.coberta()) return;
      const antes = this.antes;
      this.antes = agora;
      if (!antes) return;
      const mudaram = [...agora].filter(([id, s]) => antes.get(id) !== s).map(([id]) => id);
      if (mudaram.length) this.viradas.set(new Set(mudaram));
    });
  }

  /** O prazo ou a data que importa nesta etapa. */
  protected quando(a: VagaAcompanhada) {
    if (a.esperando) return a.silencio ? dias(a.silencio) : 'Menos de 1 dia';
    if (a.proxima) return comHora(relativa(a.proxima.data, this.dados.hoje()), a.proxima.hora);
    if (a.situacao === 'entrevista') return 'Falta a data';
    return a.situacao === 'proposta' ? a.vaga.salario : 'Encerrada';
  }

  protected carregarExemplos() {
    this.dados.usarExemplos(vagasDeExemplo(this.dados.hoje()));
  }

  protected async apagarExemplos() {
    if ((await this.router.navigateByUrl('/')) === false) return;
    this.dados.apagarExemplos();
  }

  protected filtrarPor(f: Partial<Filtro>) {
    this.filtro.update((atual) => ({ ...atual, ...f }));
  }

  protected limparFiltros() {
    this.filtro.set(SEM_FILTRO);
  }

  protected ordenarPor(coluna: Coluna | '') {
    // Nos dias sem retorno, interessa ver antes quem está há mais tempo sem responder.
    this.ordem.set(coluna ? { coluna, desc: coluna === 'silencio' } : null);
  }

  protected valor(e: Event) {
    return (e.target as HTMLInputElement).value;
  }
}
