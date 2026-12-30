import { NgTemplateOutlet, DOCUMENT } from '@angular/common';
import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { ambiente } from '../ambiente';
import { Armazenamento } from './dados/armazenamento';
import { vagasDeExemplo } from './dados/exemplos';
import { Lista } from './telas/lista';

@Component({
  imports: [Lista, NgTemplateOutlet, RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly dados = inject(Armazenamento);
  private readonly router = inject(Router);
  private readonly janela = inject(DOCUMENT).defaultView!;

  protected readonly painelAberto = signal(false);
  private noFundo = false;
  private readonly painel = viewChild.required<ElementRef<HTMLDialogElement>>('painel');

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      if (e.urlAfterRedirects.split('?')[0] !== '/') return;
      this.painelAberto.set(false);
      this.painel().nativeElement.close();
    });

    if (ambiente.previa && !this.dados.acompanhadas().length)
      this.dados.usarExemplos(vagasDeExemplo(this.dados.hoje()));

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
}
