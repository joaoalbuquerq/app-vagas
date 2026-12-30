import { diasEntre, somarDias } from './datas';

export type Situacao =
  'candidatura' | 'entrevista' | 'aguardando' | 'proposta' | 'nao-aprovado' | 'desisti';

export const SITUACOES: { id: Situacao; nome: string }[] = [
  { id: 'candidatura', nome: 'Candidatura enviada' },
  { id: 'entrevista', nome: 'Entrevista marcada' },
  { id: 'aguardando', nome: 'Aguardando retorno' },
  { id: 'proposta', nome: 'Proposta recebida' },
  { id: 'nao-aprovado', nome: 'Não aprovado' },
  { id: 'desisti', nome: 'Desisti' },
];

export const nomeSituacao = (s: Situacao) => SITUACOES.find((x) => x.id === s)!.nome;

/** "Rota Norte Logística" vira "RN"; "Banco do Nordeste", "BN"; "Nubank", "NU". */
export function iniciais(empresa: string) {
  const palavras = empresa.match(/[\p{L}\p{N}]+/gu) ?? [];
  const fortes = palavras.filter((p) => !/^(d[aeo]s?|e)$/i.test(p));
  const [a = '', b] = fortes.length ? fortes : palavras;
  return (b ? [...a][0] + [...b][0] : [...a].slice(0, 2).join('')).toUpperCase();
}

export type Modelo = '' | 'Remoto' | 'Híbrido' | 'Presencial';

export interface Entrevista {
  id: string;
  /** AAAA-MM-DD */
  data: string;
  /** HH:MM, ou vazio quando o horário ainda não foi definido */
  hora: string;
  etapa: string;
}

/** Contato que aconteceu entre a pessoa e a empresa. */
export interface Contato {
  id: string;
  data: string;
  /** `cobranca`: você procurou a empresa. `retorno`: a empresa respondeu. */
  tipo: 'cobranca' | 'retorno';
  texto: string;
}

export interface Vaga {
  id: string;
  empresa: string;
  cargo: string;
  situacao: Situacao;
  dataCandidatura: string;
  link: string;
  local: string;
  modelo: Modelo;
  salario: string;
  contatoNome: string;
  contatoEmail: string;
  contatoTelefone: string;
  /** Data até a qual a empresa prometeu responder. */
  retornoPrevisto: string;
  anotacoes: string;
  entrevistas: Entrevista[];
  contatos: Contato[];
}

/** Vaga com tudo o que depende da data de hoje já calculado. */
export interface VagaAcompanhada {
  vaga: Vaga;
  situacao: Situacao;
  encerrada: boolean;
  /** Você depende de uma resposta da empresa. */
  esperando: boolean;
  /** Dias desde o último sinal da empresa (ou desde a candidatura). */
  silencio: number;
  /** Dia em que vale a pena cobrar um retorno. */
  cobrarEm: string;
  /** Dias passados desde `cobrarEm`; negativo quando ainda falta. */
  atraso: number;
  cobrar: boolean;
  proxima: Entrevista | null;
  ultimaEntrevista: Entrevista | null;
}

const maior = (datas: string[]) => datas.reduce((a, b) => (b > a ? b : a), '');

const porData = (a: Entrevista, b: Entrevista) => (a.data + a.hora).localeCompare(b.data + b.hora);

/** Sem horário definido, a entrevista só passa quando o dia termina. */
export const jaPassou = (e: Entrevista, hoje: string, hora: string) =>
  e.data < hoje || (e.data === hoje && e.hora !== '' && e.hora < hora);

export function acompanhar(vaga: Vaga, hoje: string, hora: string, prazo: number): VagaAcompanhada {
  const entrevistas = [...vaga.entrevistas].sort(porData);
  const passadas = entrevistas.filter((e) => jaPassou(e, hoje, hora));
  const futuras = entrevistas.filter((e) => !jaPassou(e, hoje, hora));

  // Depois que a entrevista acontece, a vaga passa sozinha a aguardar retorno.
  const situacao: Situacao =
    vaga.situacao === 'entrevista' && !futuras.length && passadas.length
      ? 'aguardando'
      : vaga.situacao;

  const encerrada = situacao === 'nao-aprovado' || situacao === 'desisti';
  const esperando = situacao === 'candidatura' || situacao === 'aguardando';

  const ultimoSinal = maior([
    vaga.dataCandidatura,
    ...passadas.map((e) => e.data),
    ...vaga.contatos.filter((c) => c.tipo === 'retorno').map((c) => c.data),
  ]);
  const cobrancas = vaga.contatos.filter((c) => c.tipo === 'cobranca' && c.data >= ultimoSinal);
  const ultimoMovimento = maior([ultimoSinal, ...cobrancas.map((c) => c.data)]);

  const cobrarEm =
    vaga.retornoPrevisto > ultimoMovimento
      ? somarDias(vaga.retornoPrevisto, 1)
      : somarDias(ultimoMovimento, prazo);
  const atraso = diasEntre(cobrarEm, hoje);

  return {
    vaga,
    situacao,
    encerrada,
    esperando,
    silencio: Math.max(0, diasEntre(ultimoSinal, hoje)),
    cobrarEm,
    atraso,
    cobrar: esperando && atraso >= 0,
    proxima: encerrada ? null : (futuras[0] ?? null),
    ultimaEntrevista: passadas.at(-1) ?? null,
  };
}

export interface Filtro {
  busca: string;
  situacao: Situacao | '';
  soCobrar: boolean;
}

export const SEM_FILTRO: Filtro = { busca: '', situacao: '', soCobrar: false };

export type Coluna = 'empresa' | 'cargo' | 'silencio';
/** `null` é a ordem padrão: o que fazer primeiro. */
export type Ordem = { coluna: Coluna; desc: boolean } | null;

const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function filtrar(lista: VagaAcompanhada[], { busca, situacao, soCobrar }: Filtro) {
  const termo = normalizar(busca.trim());
  return lista.filter(
    (a) =>
      (!soCobrar || a.cobrar) &&
      (!situacao || a.situacao === situacao) &&
      (!termo ||
        normalizar(
          [a.vaga.empresa, a.vaga.cargo, a.vaga.contatoNome, a.vaga.local].join(' '),
        ).includes(termo)),
  );
}

/** Cobranças primeiro, depois entrevistas, propostas, esperas e encerradas. */
function grupo(a: VagaAcompanhada) {
  if (a.cobrar) return 0;
  if (a.encerrada) return 4;
  if (a.proxima) return 1;
  return a.situacao === 'proposta' ? 2 : 3;
}

const texto = (x: string, y: string) => x.localeCompare(y, 'pt-BR');

const COMPARAR: Record<Coluna, (a: VagaAcompanhada, b: VagaAcompanhada) => number> = {
  empresa: (a, b) => texto(a.vaga.empresa, b.vaga.empresa),
  cargo: (a, b) => texto(a.vaga.cargo, b.vaga.cargo),
  silencio: (a, b) => a.silencio - b.silencio,
};

function prioridade(a: VagaAcompanhada, b: VagaAcompanhada) {
  const g = grupo(a);
  if (g !== grupo(b)) return g - grupo(b);
  if (g === 1) return porData(a.proxima!, b.proxima!);
  if (g === 0) return b.silencio - a.silencio;
  if (g === 3) return b.atraso - a.atraso || b.silencio - a.silencio;
  return texto(b.vaga.dataCandidatura, a.vaga.dataCandidatura);
}

export function ordenar(lista: VagaAcompanhada[], ordem: Ordem) {
  return [...lista].sort((a, b) => {
    if (!ordem) return prioridade(a, b);
    // Quem não espera resposta não tem dias para comparar: fica sempre no fim.
    if (ordem.coluna === 'silencio' && a.esperando !== b.esperando) return a.esperando ? -1 : 1;
    const c = COMPARAR[ordem.coluna](a, b);
    return (ordem.desc ? -c : c) || prioridade(a, b);
  });
}

/** Mensagem sugerida para pedir um retorno. */
export function mensagemDeCobranca(a: VagaAcompanhada, dataPorExtenso: (d: string) => string) {
  const { vaga, ultimaEntrevista } = a;
  const nome = vaga.contatoNome.trim().split(/\s+/)[0];
  const contexto = ultimaEntrevista
    ? `Conversamos em ${dataPorExtenso(ultimaEntrevista.data)} sobre a vaga de ${vaga.cargo} na ${vaga.empresa}.`
    : `Eu me candidatei à vaga de ${vaga.cargo} na ${vaga.empresa} em ${dataPorExtenso(vaga.dataCandidatura)}.`;
  return `Olá${nome ? `, ${nome}` : ''}! Tudo bem?\n\n${contexto} Continuo com bastante interesse e queria saber se já há alguma novidade sobre o processo.\n\nAgradeço desde já!`;
}

/** Número pronto para wa.me; assume Brasil quando vem só DDD e número. */
export function numeroWhatsApp(telefone: string) {
  const n = telefone.replace(/\D/g, '').replace(/^0+/, '');
  if (n.length < 10) return '';
  return n.length <= 11 && !telefone.trim().startsWith('+') ? `55${n}` : n;
}
