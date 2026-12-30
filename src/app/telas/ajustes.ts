import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Armazenamento } from '../dados/armazenamento';

@Component({
  imports: [RouterLink],
  styles: `
    .curto {
      width: 7rem;
    }
  `,
  template: `
    <article class="estreita">
      <div class="painel-topo"><a class="fechar" routerLink="/">Fechar</a></div>
      <h2 #titulo tabindex="-1">Backup e ajustes</h2>

      <section>
        <h3>Quando cobrar</h3>
        <label class="campo">
          <span>Dias sem resposta até o aviso</span>
          <input
            id="prazo"
            class="curto"
            type="number"
            inputmode="numeric"
            min="1"
            max="60"
            [value]="dados.prazo()"
            (change)="mudarPrazo($event)"
          />
          <small>Vale para as vagas sem data de retorno prometida. De 1 a 60 dias.</small>
        </label>
      </section>

      <section>
        <h3>Backup</h3>
        <p>
          As vagas ficam só neste navegador. Baixe um backup antes de trocar de aparelho ou limpar
          os dados do navegador.
        </p>
        <div class="acoes">
          <button type="button" class="botao" (click)="baixar()">Baixar backup</button>
          <button type="button" class="botao claro" (click)="copiar()">
            {{ copiado() ? 'Backup copiado' : 'Copiar backup' }}
          </button>
        </div>
      </section>

      <section>
        <h3>Restaurar</h3>
        <label class="campo">
          <span>Arquivo de backup</span>
          <input
            id="arquivo"
            type="file"
            accept=".json,application/json"
            (change)="restaurar($event)"
          />
          <small>O backup substitui todas as vagas que estão aqui.</small>
        </label>
        @if (erro()) {
          <p class="erro" role="alert">{{ erro() }}</p>
        }
      </section>
    </article>
  `,
})
export class Ajustes {
  protected readonly dados = inject(Armazenamento);
  protected readonly copiado = signal(false);
  protected readonly erro = signal('');
  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('titulo');

  constructor() {
    afterNextRender(() => this.titulo().nativeElement.focus());
  }

  protected mudarPrazo(e: Event) {
    const campo = e.target as HTMLInputElement;
    const n = Math.min(60, Math.max(1, Math.round(campo.valueAsNumber) || this.dados.prazo()));
    this.dados.definirPrazo(n);
    campo.value = String(n);
  }

  protected baixar() {
    const url = URL.createObjectURL(
      new Blob([this.dados.exportar()], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `vagas-${this.dados.hoje()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  protected async copiar() {
    try {
      await navigator.clipboard.writeText(this.dados.exportar());
      this.copiado.set(true);
    } catch {
      this.erro.set('O navegador bloqueou a cópia. Use “Baixar backup”.');
    }
  }

  protected async restaurar(e: Event) {
    const campo = e.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    if (!arquivo) return;
    const ok = this.dados.importar(await arquivo.text());
    this.erro.set(
      ok ? '' : 'Esse arquivo não é um backup deste app. Escolha o .json baixado em “Backup”.',
    );
    campo.value = '';
  }
}
