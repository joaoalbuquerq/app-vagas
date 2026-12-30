import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideServiceWorker } from '@angular/service-worker';
import { App } from './app';
import { routes } from './app.routes';
import { Armazenamento } from './dados/armazenamento';
import { vagasDeExemplo } from './dados/exemplos';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideServiceWorker('x.js', { enabled: false }),
      ],
    });
  });

  it('convida a adicionar a primeira vaga quando está vazio', async () => {
    const f = TestBed.createComponent(App);
    await f.whenStable();
    expect(f.nativeElement.querySelector('.vazio a').textContent).toContain('Adicionar vaga');
  });

  it('mostra só quem precisa ser cobrado ao usar o filtro', async () => {
    const dados = TestBed.inject(Armazenamento);
    dados.usarExemplos(vagasDeExemplo(dados.hoje()));
    const f = TestBed.createComponent(App);
    await f.whenStable();
    f.nativeElement.querySelector('#so-cobrar').click();
    await f.whenStable();
    expect(f.nativeElement.querySelectorAll('tbody tr').length).toBe(3);
  });

  it('mostra na lista quando é a próxima entrevista', async () => {
    const dados = TestBed.inject(Armazenamento);
    dados.usarExemplos(vagasDeExemplo(dados.hoje()));
    const f = TestBed.createComponent(App);
    await f.whenStable();
    const quando = [...f.nativeElement.querySelectorAll('[data-situacao=entrevista] .quando')].map(
      (e) => e.textContent,
    );
    expect(quando.length).toBe(2);
    expect(quando[0]).toContain('às 15:00');
  });

  it('conta as vagas por etapa e filtra ao tocar na contagem', async () => {
    const dados = TestBed.inject(Armazenamento);
    dados.usarExemplos(vagasDeExemplo(dados.hoje()));
    const f = TestBed.createComponent(App);
    await f.whenStable();
    const etapas = [...f.nativeElement.querySelectorAll('.etapas button')] as HTMLButtonElement[];
    expect(etapas.map((e) => e.querySelector('b')!.textContent)).toEqual([
      '8',
      '2',
      '2',
      '2',
      '1',
      '1',
    ]);
    etapas[5].click();
    await f.whenStable();
    expect(etapas[5].getAttribute('aria-pressed')).toBe('true');
    expect(f.nativeElement.querySelector('tbody').textContent).toContain('Banco Mirante');
    expect(f.nativeElement.querySelectorAll('tbody tr').length).toBe(1);
  });

  it('vira a linha quando a etapa muda', async () => {
    const dados = TestBed.inject(Armazenamento);
    dados.usarExemplos(vagasDeExemplo(dados.hoje()));
    const f = TestBed.createComponent(App);
    await f.whenStable();
    expect(f.nativeElement.querySelector('.virada')).toBeNull();
    dados.salvar({ ...dados.buscar('ex-1')!.vaga, situacao: 'proposta' }, 'Vaga salva');
    await f.whenStable();
    const virada = f.nativeElement.querySelector('.virada');
    expect(virada.querySelector('.empresa a').textContent).toBe('Lumina Pagamentos');
    expect(virada.querySelector('.etapa').textContent).toContain('Proposta recebida');
  });

  it('leva o foco ao título ao abrir uma vaga', async () => {
    const dados = TestBed.inject(Armazenamento);
    dados.usarExemplos(vagasDeExemplo(dados.hoje()));
    const h = await RouterTestingHarness.create('/vaga/ex-1');
    document.body.append(h.fixture.nativeElement);
    await h.navigateByUrl('/vaga/ex-2');
    await h.fixture.whenStable();
    expect(document.activeElement?.textContent).toBe('Rota Norte Logística');
  });

  it('não salva sem empresa e cargo', async () => {
    const h = await RouterTestingHarness.create('/nova');
    h.routeNativeElement!.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await h.fixture.whenStable();
    expect(h.routeNativeElement!.textContent).toContain('Informe a empresa.');
    expect(TestBed.inject(Armazenamento).acompanhadas().length).toBe(0);
  });

  it('mantém as vagas ao reabrir e permite desfazer a exclusão', () => {
    const dados = TestBed.inject(Armazenamento);
    dados.usarExemplos(vagasDeExemplo(dados.hoje()));
    dados.excluir(dados.acompanhadas()[0].vaga);
    expect(JSON.parse(localStorage.getItem('vagas:v1')!).vagas.length).toBe(7);
    dados.aviso()!.acao!.fazer();
    expect(dados.acompanhadas().length).toBe(8);
  });

  it('restaura o próprio backup e recusa outros arquivos', () => {
    const dados = TestBed.inject(Armazenamento);
    dados.usarExemplos(vagasDeExemplo(dados.hoje()));
    const backup = dados.exportar();
    dados.apagarExemplos();
    expect(dados.importar('{"a":1}')).toBe(false);
    expect(dados.importar('oi')).toBe(false);
    expect(dados.importar(backup)).toBe(true);
    expect(JSON.parse(dados.exportar())).toEqual(JSON.parse(backup));
  });
});
