import {
  Component,
  ElementRef,
  HostListener,
  OnInit,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormArray, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Armazenamento, novoId } from '../dados/armazenamento';
import { Entrevista, Modelo, SITUACOES, Situacao, Vaga, jaPassou } from '../dados/vaga';

const preenchido = [Validators.required, Validators.pattern(/\S/)];

@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './formulario.html',
  styleUrl: './formulario.css',
})
export class Formulario implements OnInit {
  readonly id = input<string>();
  readonly etapa = input<string>();

  protected readonly dados = inject(Armazenamento);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly elemento: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly descarte = viewChild.required<ElementRef<HTMLDialogElement>>('descarte');

  protected readonly situacoes = SITUACOES;
  protected readonly tentouSalvar = signal(false);
  private original: Vaga | null = null;
  private salvo = false;

  protected readonly form = this.fb.group({
    empresa: ['', preenchido],
    cargo: ['', preenchido],
    dataCandidatura: ['', Validators.required],
    situacao: this.fb.control<Situacao>('candidatura'),
    link: '',
    local: '',
    modelo: this.fb.control<Modelo>(''),
    salario: '',
    contatoNome: '',
    contatoEmail: ['', Validators.email],
    contatoTelefone: '',
    retornoPrevisto: '',
    anotacoes: '',
    entrevistas: this.fb.array<ReturnType<Formulario['linha']>>([]),
  });

  constructor() {
    afterNextRender(() => {
      const alvo = this.etapa()
        ? '.entrevista:last-of-type input[type=date]'
        : this.id()
          ? 'h2'
          : '#empresa';
      this.elemento.nativeElement.querySelector<HTMLElement>(alvo)?.focus();
    });
  }

  ngOnInit() {
    const atual = this.id() ? this.dados.buscar(this.id()!) : null;
    this.original = atual?.vaga ?? null;
    if (!atual) {
      this.form.controls.dataCandidatura.setValue(this.dados.hoje());
      return;
    }
    const { entrevistas, ...campos } = atual.vaga;
    this.form.patchValue({ ...campos, situacao: atual.situacao });
    entrevistas.forEach((e) => this.entrevistas.push(this.linha(e)));
    if (this.etapa()) this.entrevistas.push(this.linha());
  }

  protected get entrevistas(): FormArray<ReturnType<Formulario['linha']>> {
    return this.form.controls.entrevistas;
  }

  private linha(e: Entrevista = { id: novoId(), data: '', hora: '', etapa: '' }) {
    return this.fb.group({
      id: e.id,
      data: [e.data, Validators.required],
      hora: e.hora,
      etapa: e.etapa,
    });
  }

  protected adicionarEntrevista() {
    this.entrevistas.push(this.linha());
    this.form.markAsDirty();
    setTimeout(() =>
      this.elemento.nativeElement
        .querySelector<HTMLElement>('.entrevista:last-of-type input')
        ?.focus(),
    );
  }

  protected removerEntrevista(i: number) {
    this.entrevistas.removeAt(i);
    this.form.markAsDirty();
  }

  /** Marcar uma entrevista futura já atualiza a situação da vaga. */
  protected aoMudarData() {
    const s = this.form.controls.situacao;
    if (s.value !== 'candidatura' && s.value !== 'aguardando') return;
    const futura = this.entrevistas
      .getRawValue()
      .some((e) => e.data && !jaPassou(e, this.dados.hoje(), this.dados.hora()));
    if (futura) s.setValue('entrevista');
  }

  protected erro(campo: 'empresa' | 'cargo' | 'dataCandidatura' | 'contatoEmail') {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || this.tentouSalvar());
  }

  protected faltaEntrevista() {
    return this.form.controls.situacao.value === 'entrevista' && !this.entrevistas.length;
  }

  protected async salvar() {
    this.tentouSalvar.set(true);
    if (this.form.invalid || this.faltaEntrevista()) {
      setTimeout(() =>
        this.elemento.nativeElement
          .querySelector<HTMLElement>('[aria-invalid=true], .falta-entrevista button')
          ?.focus(),
      );
      return;
    }
    const v = this.form.getRawValue();
    const link = v.link.trim();
    const vaga: Vaga = {
      ...v,
      id: this.original?.id ?? novoId(),
      // Se a vaga recebeu um contato em outra aba, ele é mantido.
      contatos: (this.original && this.dados.buscar(this.original.id)?.vaga.contatos) ?? [],
      empresa: v.empresa.trim(),
      cargo: v.cargo.trim(),
      link: link && !/^https?:\/\//i.test(link) ? `https://${link}` : link,
    };
    this.dados.salvar(vaga, this.original ? 'Vaga salva' : 'Vaga adicionada');
    this.salvo = true;
    await this.router.navigate(['/vaga', vaga.id], { replaceUrl: true });
  }

  protected cancelar() {
    void this.router.navigate(this.original ? ['/vaga', this.original.id] : ['/']);
  }

  /** Usado pela rota: pergunta antes de perder o que foi digitado. */
  podeSair(): boolean | Promise<boolean> {
    if (this.salvo || !this.form.dirty) return true;
    const d = this.descarte().nativeElement;
    d.returnValue = '';
    if (!d.open) d.showModal();
    return new Promise((ok) =>
      d.addEventListener('close', () => ok(d.returnValue === 'descartar'), { once: true }),
    );
  }

  @HostListener('window:beforeunload', ['$event'])
  protected aoFecharPagina(e: BeforeUnloadEvent) {
    if (this.form.dirty && !this.salvo) e.preventDefault();
  }
}
