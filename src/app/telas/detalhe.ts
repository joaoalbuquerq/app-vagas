import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Armazenamento } from '../dados/armazenamento';
import { comHora, curta, dias, extensa, relativa, somarDias } from '../dados/datas';
import {
  Vaga,
  iniciais,
  jaPassou,
  mensagemDeCobranca,
  nomeSituacao,
  numeroWhatsApp,
} from '../dados/vaga';

@Component({
  imports: [RouterLink],
  templateUrl: './detalhe.html',
  styleUrl: './detalhe.css',
})
export class Detalhe {
  readonly id = input.required<string>();

  protected readonly dados = inject(Armazenamento);
  private readonly router = inject(Router);
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');

  protected readonly item = computed(() => this.dados.buscar(this.id()));
  protected readonly mensagem = signal('');
  protected readonly copia = signal<'' | 'copiada' | 'falhou'>('');

  protected readonly nomeSituacao = nomeSituacao;
  protected readonly iniciais = iniciais;

  protected readonly estado = computed(() => {
    const a = this.item();
    if (!a) return '';
    const hoje = this.dados.hoje();
    if (a.cobrar) {
      return a.vaga.retornoPrevisto && a.cobrarEm === somarDias(a.vaga.retornoPrevisto, 1)
        ? `Sem resposta há ${dias(a.silencio)}. O retorno era esperado até ${extensa(a.vaga.retornoPrevisto)}.`
        : `Sem resposta há ${dias(a.silencio)}.`;
    }
    if (a.proxima) {
      return '';
    }
    if (a.esperando) return `Se não responderem, cobre ${relativa(a.cobrarEm, hoje)}.`;
    if (a.situacao === 'entrevista') return 'Falta informar a data da entrevista.';
    return '';
  });

  protected readonly whatsapp = computed(() => {
    const n = numeroWhatsApp(this.item()?.vaga.contatoTelefone ?? '');
    return n ? `https://wa.me/${n}?text=${encodeURIComponent(this.mensagem())}` : '';
  });

  protected readonly email = computed(() => {
    const v = this.item()?.vaga;
    if (!v?.contatoEmail) return '';
    const assunto = encodeURIComponent(`Processo seletivo: ${v.cargo}`);
    return `mailto:${encodeURIComponent(v.contatoEmail)}?subject=${assunto}&body=${encodeURIComponent(this.mensagem())}`;
  });

  protected readonly informacoes = computed(() => {
    const a = this.item();
    if (!a) return [];
    const { vaga, proxima } = a;
    return [
      {
        nome: 'Próxima entrevista',
        valor: proxima
          ? [comHora(relativa(proxima.data, this.dados.hoje()), proxima.hora), proxima.etapa]
              .filter(Boolean)
              .join(', ')
          : '',
      },
      { nome: 'Candidatura', valor: extensa(vaga.dataCandidatura) },
      { nome: 'Local', valor: [vaga.modelo, vaga.local].filter(Boolean).join(', ') },
      { nome: 'Salário', valor: vaga.salario },
      { nome: 'Contato', valor: vaga.contatoNome },
      { nome: 'E-mail', valor: vaga.contatoEmail },
      { nome: 'WhatsApp', valor: vaga.contatoTelefone },
    ].filter((i) => i.valor);
  });

  /** Tudo o que já aconteceu ou está marcado, do mais novo para o mais antigo. */
  protected readonly historico = computed(() => {
    const a = this.item();
    if (!a) return [];
    const { vaga } = a;
    return [
      {
        data: vaga.dataCandidatura,
        hora: '',
        texto: 'Candidatura enviada',
        futuro: false,
        peso: 0,
      },
      ...vaga.entrevistas.map((e) => ({
        data: e.data,
        hora: e.hora,
        texto: e.etapa || 'Entrevista',
        futuro: !jaPassou(e, this.dados.hoje(), this.dados.hora()),
        peso: 1,
      })),
      ...vaga.contatos.map((c, i) => ({
        data: c.data,
        hora: '',
        texto:
          c.tipo === 'cobranca'
            ? 'Você cobrou um retorno'
            : `A empresa respondeu${c.texto ? `: ${c.texto}` : ''}`,
        futuro: false,
        peso: 2 + i,
      })),
    ]
      .sort((x, y) => y.data.localeCompare(x.data) || y.peso - x.peso)
      .map((h) => ({ ...h, quando: comHora(curta(h.data), h.hora) }));
  });

  constructor() {
    let anterior = '';
    effect(() => {
      const a = this.item();
      // Na primeira execução o título ainda não existe; o efeito roda de novo quando ele aparece.
      const titulo = this.titulo();
      if (!a || !titulo || a.vaga.id === anterior) return;
      anterior = a.vaga.id;
      this.mensagem.set(mensagemDeCobranca(a, extensa));
      this.copia.set('');
      titulo.nativeElement.focus();
    });
  }

  protected valor(e: Event) {
    return (e.target as HTMLTextAreaElement).value;
  }

  protected async copiar(campo: HTMLTextAreaElement) {
    try {
      await navigator.clipboard.writeText(this.mensagem());
      this.copia.set('copiada');
    } catch {
      campo.select();
      this.copia.set('falhou');
    }
  }

  protected cobrei(vaga: Vaga) {
    this.dados.registrar(vaga, { tipo: 'cobranca', texto: '' });
  }

  protected proximaEtapa(vaga: Vaga) {
    this.dados.registrar(
      vaga,
      { tipo: 'retorno', texto: 'passei para a próxima etapa' },
      { situacao: 'aguardando', retornoPrevisto: '' },
    );
    void this.router.navigate(['/vaga', vaga.id, 'editar'], { queryParams: { etapa: 'nova' } });
  }

  protected proposta(vaga: Vaga) {
    this.dados.registrar(
      vaga,
      { tipo: 'retorno', texto: 'proposta recebida' },
      { situacao: 'proposta', retornoPrevisto: '' },
    );
  }

  protected naoAprovado(vaga: Vaga) {
    this.dados.registrar(
      vaga,
      { tipo: 'retorno', texto: 'não aprovado' },
      { situacao: 'nao-aprovado', retornoPrevisto: '' },
    );
  }

  protected semDefinicao(vaga: Vaga) {
    this.dados.registrar(
      vaga,
      { tipo: 'retorno', texto: 'ainda sem definição' },
      { retornoPrevisto: '' },
    );
  }

  protected async excluir(vaga: Vaga) {
    await this.router.navigateByUrl('/');
    this.dados.excluir(vaga);
  }
}
