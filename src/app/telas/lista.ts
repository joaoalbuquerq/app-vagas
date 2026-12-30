import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Armazenamento } from '../dados/armazenamento';
import { comHora, dias, relativa } from '../dados/datas';
import { vagasDeExemplo } from '../dados/exemplos';
import {
  Coluna,
  Filtro,
  Ordem,
  SEM_FILTRO,
  SITUACOES,
  Situacao,
  VagaAcompanhada,
  filtrar,
  iniciais,
  ordenar,
} from '../dados/vaga';

/** Ordem das páginas do álbum: primeiro o que pede atenção, por último o que acabou. */
const PAGINAS: Situacao[] = [
  'aguardando',
  'entrevista',
  'candidatura',
  'proposta',
  'nao-aprovado',
  'desisti',
];

/** Tela inicial: um álbum com uma página por etapa e uma figurinha por vaga. */
@Component({
  imports: [RouterLink],
  selector: 'app-lista',
  styleUrl: './lista.css',
  templateUrl: './lista.html',
})
export class Lista {
  /** Há uma tela aberta por cima; as figurinhas só são coladas quando ela fecha. */
  readonly coberta = input(false);

  protected readonly dados = inject(Armazenamento);
  private readonly router = inject(Router);

  protected readonly situacoes = SITUACOES;
  protected readonly iniciais = iniciais;
  protected readonly filtro = signal<Filtro>(SEM_FILTRO);
  protected readonly ordem = signal<Ordem>(null);

  protected readonly semColadas: ReadonlySet<string> = new Set();
  protected readonly coladas = signal(this.semColadas);
  private antes: Map<string, Situacao> | null = null;

  protected readonly totais = computed(() => {
    const t: Partial<Record<Situacao, number>> = {};
    for (const a of this.dados.acompanhadas()) t[a.situacao] = (t[a.situacao] ?? 0) + 1;
    return t;
  });

  protected readonly lista = computed(() =>
    ordenar(filtrar(this.dados.acompanhadas(), this.filtro()), this.ordem()),
  );

  /** Sem filtro, as etapas em andamento aparecem mesmo vazias. */
  protected readonly paginas = computed(() => {
    const f = this.filtro();
    const filtrando = !!f.busca.trim() || !!f.situacao || f.soCobrar;
    return PAGINAS.map((id) => {
      const vagas = this.lista().filter((a) => a.situacao === id);
      return {
        id,
        nome: SITUACOES.find((s) => s.id === id)!.nome,
        vagas,
        peso: Math.min(6, Math.max(1, vagas.length)),
      };
    }).filter(
      (p) => p.vagas.length || (!filtrando && p.id !== 'nao-aprovado' && p.id !== 'desisti'),
    );
  });

  protected readonly titulo = computed(() => {
    const cobrar = this.dados.paraCobrar();
    if (cobrar.length === 1) return `Cobre um retorno da ${cobrar[0].vaga.empresa}`;
    if (cobrar.length) return `Cobre um retorno de ${cobrar.length} empresas`;
    return this.dados.acompanhadas().length
      ? 'Nenhum retorno para cobrar hoje'
      : 'Acompanhe cada vaga até a resposta';
  });

  constructor() {
    effect(() => {
      const agora = new Map(this.dados.acompanhadas().map((a) => [a.vaga.id, a.situacao]));
      if (this.coberta()) return;
      const antes = this.antes;
      this.antes = agora;
      if (!antes) return;
      const mudaram = [...agora].filter(([id, s]) => antes.get(id) !== s).map(([id]) => id);
      if (mudaram.length) this.coladas.set(new Set(mudaram));
    });
  }

  /** Texto da tarja: o prazo ou a data que importa nesta etapa. */
  protected tarja(a: VagaAcompanhada) {
    if (a.cobrar) return `Cobrar: ${dias(a.silencio)}`;
    if (a.esperando) return `${a.silencio ? dias(a.silencio) : 'Menos de 1 dia'} sem retorno`;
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
