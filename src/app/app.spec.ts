import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  UrlTree,
  ActivatedRouteSnapshot,
  RouterStateSnapshot
} from '@angular/router';
import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  provideHttpClientTesting,
  HttpTestingController
} from '@angular/common/http/testing';
import {
  Api,
  AUTH_URL,
  CARROS_URL,
  DadosCarro,
  LoginResponse
} from './core/api';
import {
  authInterceptor,
  equipeGuard,
  Sessao
} from './core/sessao';
import { App } from './app';

function resposta(
  papel: 'GERENTE' | 'VENDEDOR' | 'CLIENTE',
  expira = Date.now() / 1000 + 3600
): LoginResponse {
  const claims = btoa(JSON.stringify({
    exp: expira,
    sub: '1',
    papel
  }));

  return {
    accessToken: 'cabecalho.' + claims + '.assinatura',
    tokenType: 'Bearer',
    usuario: { id: 1, nome: 'Maria', papel }
  };
}

describe('Integração do frontend com a API', () => {
  let api: Api;
  let http: HttpTestingController;
  let sessao: Sessao;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(
          withInterceptors([authInterceptor])
        ),
        provideHttpClientTesting()
      ]
    });

    api = TestBed.inject(Api);
    http = TestBed.inject(HttpTestingController);
    sessao = TestBed.inject(Sessao);
  });

  afterEach(() => {
    http.verify();
    sessao.sair();
  });

  it('envia login sem credencial de outra sessão', () => {
    sessao.guardar(resposta('GERENTE'));

    api.login('maria@exemplo.com', 'senha').subscribe();

    const pedido = http.expectOne(AUTH_URL + '/auth/login');

    expect(pedido.request.body.email).toBe('maria@exemplo.com');
    expect(pedido.request.headers.has('Authorization')).toBe(false);

    pedido.flush(resposta('CLIENTE'));
  });

  it('envia filtros ao catálogo público', () => {
    api.listar({
      marca: 'Honda',
      ano: '2022',
      modelo: ''
    }).subscribe();

    const pedido = http.expectOne(
      req => req.url.endsWith('/listarCarros')
    );

    expect(pedido.request.params.get('marca')).toBe('Honda');
    expect(pedido.request.params.get('ano')).toBe('2022');
    expect(pedido.request.params.has('modelo')).toBe(false);

    pedido.flush([]);
  });

  it('envia JSON como texto e foto como arquivo com JWT', () => {
    const login = resposta('GERENTE');
    sessao.guardar(login);

    const dados = { modelo: 'Civic' } as DadosCarro;
    const foto = new File(
      ['foto'],
      'civic.png',
      { type: 'image/png' }
    );

    api.salvar(dados, foto, null).subscribe();

    const pedido = http.expectOne(
      CARROS_URL + '/carro/salvar'
    );

    expect(pedido.request.body instanceof FormData).toBe(true);
    expect(pedido.request.body.get('dados')).toBe(
      JSON.stringify(dados)
    );
    expect(pedido.request.body.get('foto').name).toBe('civic.png');
    expect(pedido.request.headers.get('Authorization')).toBe(
      'Bearer ' + login.accessToken
    );
    expect(pedido.request.headers.has('Content-Type')).toBe(false);

    pedido.flush({});
  });

  it('impede cliente de abrir o painel', () => {
    sessao.guardar(resposta('CLIENTE'));

    const resultado = TestBed.runInInjectionContext(() =>
      equipeGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/admin' } as RouterStateSnapshot
      )
    );

    expect(resultado instanceof UrlTree).toBe(true);
    expect(
      TestBed.inject(Router).serializeUrl(resultado as UrlTree)
    ).toBe('/');
  });

  it('permite vendedor abrir o painel', () => {
    sessao.guardar(resposta('VENDEDOR'));

    const resultado = TestBed.runInInjectionContext(() =>
      equipeGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/admin' } as RouterStateSnapshot
      )
    );

    expect(resultado).toBe(true);
  });

  it('descarta token vencido', () => {
    sessao.guardar(
      resposta('GERENTE', Date.now() / 1000 - 10)
    );

    expect(sessao.usuario()).toBeNull();
    expect(sessao.token()).toBeNull();
  });

  it('renderiza a navegação pública', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent)
      .toContain('Criar conta');

    expect(fixture.nativeElement.textContent)
      .toContain('Veículos');

    fixture.destroy();
  });
});