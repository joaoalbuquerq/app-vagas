import { NgTemplateOutlet, DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { ambiente } from '../ambiente';
import { Armazenamento } from './dados/armazenamento';
import { dias } from './dados/datas';
import { vagasDeExemplo } from './dados/exemplos';
import {
  Coluna,
  Filtro,
  Ordem,
  SEM_FILTRO,
  SITUACOES,
  Situacao,
  filtrar,
  nomeSituacao,
  ordenar,
} from './dados/vaga';

@Component({
  imports: [NgTemplateOutlet, RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly dados = inject(Armazenamento);
  private readonly router = inject(Router);
  private readonly janela = inject(DOCUMENT).defaultView!;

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
  protected readonly painelAberto = signal(false);
  private noFundo = false;
  private readonly painel = viewChild.required<ElementRef<HTMLDialogElement>>('painel');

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

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      if (e.urlAfterRedirects.split('?')[0] !== '/') return;
      this.painelAberto.set(false);
      this.painel().nativeElement.close();
    });

    if (ambiente.previa && !this.dados.acompanhadas().length) this.carregarExemplos();

    const sw = inject(SwUpdate);
    if (sw.isEnabled) {
      sw.versionUpdates.pipe(filter((e) => e.type === 'VERSION_READY')).subscribe(() =>
        this.dados.aviso.set({
          texto: 'Há uma versão nova do app',
          acao: { nome: 'Atualizar', fazer: () => this.janela.location.reload() },
        }),
      );
    }

    effect((limpar) => {
      const aviso = this.dados.aviso();
      if (!aviso) return;
      const t = setTimeout(() => untracked(() => this.dados.aviso.set(null)), 8000);
      limpar(() => clearTimeout(t));
    });
  }

  protected carregarExemplos() {
    this.dados.usarExemplos(vagasDeExemplo(this.dados.hoje()));
  }

  protected async apagarExemplos() {
    if ((await this.router.navigateByUrl('/')) === false) return;
    this.dados.apagarExemplos();
  }

  /** Abre antes de a tela desenhar, para que ela possa receber o foco. */
  protected abrirPainel(painel: HTMLDialogElement) {
    this.painelAberto.set(true);
    if (!painel.open) painel.showModal();
  }

  /** Volta para a lista; o formulário pode recusar se houver mudanças não salvas. */
  protected async fecharPainel(e?: Event) {
    // O seletor de arquivos também emite "cancel", que sobe até aqui.
    if (e && e.target !== e.currentTarget) return;
    // Se o navegador vai fechar de qualquer jeito, o evento "close" vem logo depois.
    if (e?.type === 'cancel' && !e.cancelable) return;
    e?.preventDefault();
    if (!this.painelAberto()) return;
    // Com Esc repetido o navegador fecha o popup à força. Ele reabre antes de sair,
    // porque o formulário mostra dentro dele a pergunta sobre mudanças não salvas.
    this.abrirPainel(this.painel().nativeElement);
    await this.router.navigateByUrl('/');
  }

  protected marcarInicio(e: Event) {
    this.noFundo = e.target === e.currentTarget;
  }

  // Sem devolver valor: um `false` aqui faria o Angular cancelar o clique dos botões.
  protected clicouNoFundo(e: Event) {
    if (this.noFundo && e.target === e.currentTarget) void this.fecharPainel();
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
