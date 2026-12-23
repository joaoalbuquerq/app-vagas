import { Injectable, computed, effect, inject, signal, DOCUMENT } from '@angular/core';
import { ehData, paraData, paraHora } from './datas';
import { Contato, Entrevista, SITUACOES, Vaga, acompanhar } from './vaga';

const CHAVE = 'vagas:v1';

interface Conteudo {
  vagas: Vaga[];
  prazo: number;
  exemplo: boolean;
}

export const novoId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const objetos = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x) => x !== null && typeof x === 'object') : [];

/** Lê dados salvos ou importados, descartando o que não for uma vaga válida. */
export function lerConteudo(bruto: unknown): Conteudo | null {
  if (bruto === null || typeof bruto !== 'object') return null;
  const c = bruto as Record<string, unknown>;
  if (!Array.isArray(c['vagas'])) return null;

  const vagas = objetos(c['vagas'])
    .filter((v) => texto(v['empresa']) && texto(v['cargo']) && ehData(v['dataCandidatura']))
    .map((v): Vaga => ({
      id: texto(v['id']) || novoId(),
      empresa: texto(v['empresa']),
      cargo: texto(v['cargo']),
      situacao: SITUACOES.find((s) => s.id === v['situacao'])?.id ?? 'candidatura',
      dataCandidatura: texto(v['dataCandidatura']),
      link: texto(v['link']),
      local: texto(v['local']),
      modelo: (['Remoto', 'Híbrido', 'Presencial'] as const).find((m) => m === v['modelo']) ?? '',
      salario: texto(v['salario']),
      contatoNome: texto(v['contatoNome']),
      contatoEmail: texto(v['contatoEmail']),
      contatoTelefone: texto(v['contatoTelefone']),
      retornoPrevisto: ehData(v['retornoPrevisto']) ? v['retornoPrevisto'] : '',
      anotacoes: texto(v['anotacoes']),
      entrevistas: objetos(v['entrevistas'])
        .filter((e) => ehData(e['data']))
        .map((e): Entrevista => ({
          id: texto(e['id']) || novoId(),
          data: texto(e['data']),
          hora: /^\d{2}:\d{2}$/.test(texto(e['hora'])) ? texto(e['hora']) : '',
          etapa: texto(e['etapa']),
        })),
      contatos: objetos(v['contatos'])
        .filter((e) => ehData(e['data']))
        .map((e): Contato => ({
          id: texto(e['id']) || novoId(),
          data: texto(e['data']),
          tipo: e['tipo'] === 'retorno' ? 'retorno' : 'cobranca',
          texto: texto(e['texto']),
        })),
    }));

  const prazo = Number(c['prazo']);
  return {
    vagas,
    prazo: Number.isInteger(prazo) && prazo >= 1 && prazo <= 60 ? prazo : 7,
    exemplo: c['exemplo'] === true,
  };
}

@Injectable({ providedIn: 'root' })
export class Armazenamento {
  private readonly janela = inject(DOCUMENT).defaultView!;
  private readonly conteudo = signal<Conteudo>(this.carregar());
  private readonly agora = signal(new Date());

  readonly falhaAoSalvar = signal(false);
  readonly aviso = signal<{ texto: string; acao?: { nome: string; fazer: () => void } } | null>(
    null,
  );

  readonly hoje = computed(() => paraData(this.agora()));
  readonly hora = computed(() => paraHora(this.agora()));
  readonly prazo = computed(() => this.conteudo().prazo);
  readonly exemplo = computed(() => this.conteudo().exemplo);
  readonly acompanhadas = computed(() =>
    this.conteudo().vagas.map((v) => acompanhar(v, this.hoje(), this.hora(), this.prazo())),
  );
  readonly paraCobrar = computed(() => this.acompanhadas().filter((a) => a.cobrar));

  constructor() {
    const atualizar = () => this.agora.set(new Date());
    this.janela.setInterval(atualizar, 60_000);
    this.janela.document.addEventListener('visibilitychange', atualizar);
    // Outra aba aberta alterou os dados.
    this.janela.addEventListener('storage', (e) => {
      if (e.key === CHAVE) this.conteudo.set(this.carregar());
    });

    // Número no ícone do app instalado, onde o sistema permite.
    effect(() => {
      const n = this.paraCobrar().length;
      this.janela.navigator.setAppBadge?.(n)?.catch(() => undefined);
    });
  }

  buscar(id: string) {
    return this.acompanhadas().find((a) => a.vaga.id === id) ?? null;
  }

  salvar(vaga: Vaga, mensagem: string) {
    this.mudar(mensagem, (c) => ({
      ...c,
      vagas: c.vagas.some((v) => v.id === vaga.id)
        ? c.vagas.map((v) => (v.id === vaga.id ? vaga : v))
        : [vaga, ...c.vagas],
    }));
  }

  registrar(vaga: Vaga, contato: Omit<Contato, 'id' | 'data'>, mudancas: Partial<Vaga> = {}) {
    this.salvar(
      {
        ...vaga,
        ...mudancas,
        contatos: [...vaga.contatos, { ...contato, id: novoId(), data: this.hoje() }],
      },
      contato.tipo === 'cobranca' ? 'Cobrança registrada' : 'Retorno registrado',
    );
  }

  excluir(vaga: Vaga) {
    this.mudar(`Vaga da ${vaga.empresa} excluída`, (c) => ({
      ...c,
      vagas: c.vagas.filter((v) => v.id !== vaga.id),
    }));
  }

  definirPrazo(prazo: number) {
    this.mudar(null, (c) => ({ ...c, prazo }));
  }

  usarExemplos(vagas: Vaga[]) {
    this.mudar(null, (c) => ({ ...c, vagas, exemplo: true }));
  }

  apagarExemplos() {
    this.mudar('Exemplos apagados', (c) => ({ ...c, vagas: [], exemplo: false }));
  }

  exportar() {
    return JSON.stringify(this.conteudo(), null, 2);
  }

  /** Substitui tudo pelo backup. Devolve `false` se o arquivo não servir. */
  importar(json: string) {
    let lido: Conteudo | null = null;
    try {
      lido = lerConteudo(JSON.parse(json));
    } catch {
      /* não é JSON */
    }
    if (!lido?.vagas.length) return false;
    const n = lido.vagas.length;
    this.mudar(n === 1 ? '1 vaga restaurada' : `${n} vagas restauradas`, () => lido);
    return true;
  }

  private mudar(mensagem: string | null, f: (c: Conteudo) => Conteudo) {
    const antes = this.conteudo();
    this.gravar(f(antes));
    if (mensagem && !this.falhaAoSalvar()) {
      this.aviso.set({
        texto: mensagem,
        acao: {
          nome: 'Desfazer',
          fazer: () => {
            this.gravar(antes);
            this.aviso.set(null);
          },
        },
      });
    }
  }

  private gravar(c: Conteudo) {
    this.conteudo.set(c);
    try {
      this.janela.localStorage.setItem(CHAVE, JSON.stringify(c));
      this.falhaAoSalvar.set(false);
      // Pede ao navegador para não descartar os dados quando faltar espaço.
      this.janela.navigator.storage?.persist?.().catch(() => undefined);
    } catch {
      this.falhaAoSalvar.set(true);
    }
  }

  private carregar(): Conteudo {
    try {
      const salvo = lerConteudo(JSON.parse(this.janela.localStorage.getItem(CHAVE) ?? 'null'));
      if (salvo) return salvo;
    } catch {
      /* sem acesso ao armazenamento ou dados ilegíveis: começa vazio */
    }
    return { vagas: [], prazo: 7, exemplo: false };
  }
}
