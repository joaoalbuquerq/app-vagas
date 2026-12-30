import { vagasDeExemplo } from './exemplos';
import {
  SEM_FILTRO,
  Vaga,
  acompanhar,
  filtrar,
  mensagemDeCobranca,
  numeroWhatsApp,
  ordenar,
} from './vaga';
import { diasEntre, relativa, somarDias } from './datas';

const HOJE = '2026-12-23';
const vaga = (m: Partial<Vaga> = {}): Vaga => ({
  ...vagasDeExemplo(HOJE)[2],
  dataCandidatura: '2026-12-20',
  situacao: 'candidatura',
  ...m,
});
const ver = (m: Partial<Vaga>, hora = '12:00') => acompanhar(vaga(m), HOJE, hora, 7);

describe('datas', () => {
  it('conta dias na virada do ano', () => {
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(relativa('2026-12-24', HOJE)).toBe('amanhã');
  });
});

describe('acompanhar', () => {
  it('avisa quando o prazo sem resposta chega, não antes', () => {
    expect(ver({ dataCandidatura: '2026-12-17' }).cobrar).toBe(false);
    expect(ver({ dataCandidatura: '2026-12-16' }).cobrar).toBe(true);
  });

  it('passa a aguardar retorno depois que a entrevista acontece', () => {
    const entrevistas = [{ id: 'a', data: HOJE, hora: '14:00', etapa: '' }];
    expect(ver({ situacao: 'entrevista', entrevistas }, '13:00').situacao).toBe('entrevista');
    const depois = ver({ situacao: 'entrevista', entrevistas }, '15:00');
    expect(depois.situacao).toBe('aguardando');
    expect(depois.silencio).toBe(0);
  });

  it('respeita a data de retorno prometida', () => {
    const m = { dataCandidatura: '2026-12-01', situacao: 'aguardando' as const };
    expect(ver({ ...m, retornoPrevisto: HOJE }).cobrar).toBe(false);
    expect(ver({ ...m, retornoPrevisto: '2026-12-22' }).cobrar).toBe(true);
  });

  it('cobrar adia o próximo aviso, mas não zera o silêncio da empresa', () => {
    const a = ver({
      dataCandidatura: '2026-12-01',
      contatos: [{ id: 'c', data: '2026-12-22', tipo: 'cobranca', texto: '' }],
    });
    expect(a.cobrar).toBe(false);
    expect(a.silencio).toBe(22);
    expect(a.cobrarEm).toBe('2026-12-29');
  });

  it('um retorno da empresa zera o silêncio', () => {
    const contatos = [{ id: 'c', data: HOJE, tipo: 'retorno' as const, texto: '' }];
    expect(ver({ dataCandidatura: '2026-12-01', contatos }).silencio).toBe(0);
  });

  it('nunca cobra vaga encerrada', () => {
    expect(ver({ dataCandidatura: '2026-10-01', situacao: 'nao-aprovado' }).cobrar).toBe(false);
  });
});

describe('lista', () => {
  const todas = vagasDeExemplo(HOJE).map((v) => acompanhar(v, HOJE, '12:00', 7));

  it('busca sem depender de acento ou maiúscula', () => {
    expect(filtrar(todas, { ...SEM_FILTRO, busca: 'SAUDE' }).map((a) => a.vaga.empresa)).toEqual([
      'Saúde Vizinha',
    ]);
  });

  it('põe cobranças primeiro, depois entrevistas, e encerradas no fim', () => {
    const o = ordenar(todas, null);
    expect(o.slice(0, 3).every((a) => a.cobrar)).toBe(true);
    expect(o[3].vaga.empresa).toBe('Saúde Vizinha');
    expect(o.at(-1)!.situacao).toBe('nao-aprovado');
  });

  it('combina os filtros', () => {
    const f = { ...SEM_FILTRO, situacao: 'candidatura' as const, soCobrar: true };
    expect(filtrar(todas, f).map((a) => a.vaga.empresa)).toEqual(['Ateliê Digital']);
  });

  it('junta não aprovado e desisti em encerradas', () => {
    const lista = [...todas, ver({ empresa: 'Outra', situacao: 'desisti' })];
    expect(
      filtrar(lista, { ...SEM_FILTRO, situacao: 'encerradas' }).map((a) => a.vaga.empresa),
    ).toEqual(['Banco Mirante', 'Outra']);
  });

  it('ordena por dias sem retorno e deixa no fim quem não espera resposta', () => {
    for (const desc of [true, false]) {
      const o = ordenar(todas, { coluna: 'silencio', desc });
      const espera = o.filter((a) => a.esperando).map((a) => a.silencio);
      expect(o.slice(0, espera.length).every((a) => a.esperando)).toBe(true);
      expect(espera).toEqual([...espera].sort((x, y) => (desc ? y - x : x - y)));
    }
  });
});

describe('contato', () => {
  it('monta o número do WhatsApp', () => {
    expect(numeroWhatsApp('(81) 90000-0000')).toBe('5581900000000');
    expect(numeroWhatsApp('+351 912 345 678')).toBe('351912345678');
    expect(numeroWhatsApp('123')).toBe('');
  });

  it('cita a última entrevista na mensagem', () => {
    const a = acompanhar(vagasDeExemplo(HOJE)[0], HOJE, '12:00', 7);
    expect(mensagemDeCobranca(a, (d) => d)).toContain('Olá, Marina!');
    expect(mensagemDeCobranca(a, (d) => d)).toContain('2026-12-04');
  });
});
