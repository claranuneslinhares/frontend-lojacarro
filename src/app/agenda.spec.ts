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
import { AUTH_URL, LoginResponse } from './core/api';
import {
  authInterceptor,
  inicioGuard,
  clienteGuard,
  Sessao
} from './core/sessao';
import { AgendaApi, AGENDA_URL } from './core/agenda-api';
import { Autenticacao } from './pages/autenticacao';

function resposta(
  papel: 'GERENTE' | 'CLIENTE'
): LoginResponse {
  const claims = btoa(JSON.stringify({
    exp: Date.now() / 1000 + 3600,
    sub: '1',
    papel
  }));

  return {
    accessToken: 'cabecalho.' + claims + '.assinatura',
    tokenType: 'Bearer',
    usuario: { id: 1, nome: 'Maria', papel }
  };
}

describe('Agendamento e acesso automático', () => {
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

    http = TestBed.inject(HttpTestingController);
    sessao = TestBed.inject(Sessao);
  });

  afterEach(() => {
    http.verify();
    sessao.sair();
  });

  it('abre o painel ao acessar o início com gerente', () => {
    sessao.guardar(resposta('GERENTE'));

    const resultado = TestBed.runInInjectionContext(() =>
      inicioGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/' } as RouterStateSnapshot
      )
    );

    expect(
      TestBed.inject(Router).serializeUrl(resultado as UrlTree)
    ).toBe('/admin');
  });

  it('pede login preservando o agendamento escolhido', () => {
    const resultado = TestBed.runInInjectionContext(() =>
      clienteGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/agendar/1' } as RouterStateSnapshot
      )
    );

    expect(
      TestBed.inject(Router).serializeUrl(resultado as UrlTree)
    ).toContain('/login?retorno=');
  });

  it('abre painel automaticamente após login de gerente', () => {
    const router = TestBed.inject(Router);

    const navegar = vi.spyOn(
      router,
      'navigateByUrl'
    ).mockResolvedValue(true);

    const fixture = TestBed.createComponent(Autenticacao);

    fixture.componentInstance.email = 'gerente@exemplo.com';
    fixture.componentInstance.senha = 'SenhaTeste123';
    fixture.componentInstance.enviar();

    http.expectOne(
      AUTH_URL + '/auth/login'
    ).flush(resposta('GERENTE'));

    expect(navegar).toHaveBeenCalledWith('/admin');
    fixture.destroy();
  });

  it('envia reserva com JWT e sem usuarioId no corpo', () => {
    const login = resposta('CLIENTE');
    sessao.guardar(login);

    TestBed.inject(AgendaApi)
      .cadastrar(1, '2026-12-02T14:00:00', '')
      .subscribe();

    const pedido = http.expectOne(
      AGENDA_URL + '/testdrive'
    );

    expect(pedido.request.headers.get('Authorization'))
      .toBe('Bearer ' + login.accessToken);

    expect(pedido.request.body.usuarioId).toBeUndefined();

    pedido.flush({});
  });

  it('busca horários com data e carro', () => {
    sessao.guardar(resposta('CLIENTE'));

    TestBed.inject(AgendaApi)
      .disponiveis('1', '2026-12-02')
      .subscribe();

    const pedido = http.expectOne(
      req => req.url.endsWith('/disponiveis')
    );

    expect(pedido.request.params.get('carroId')).toBe('1');
    expect(pedido.request.params.get('data')).toBe('2026-12-02');

    pedido.flush(['2026-12-02T14:00:00']);
  });

  it('cancela pelo endpoint protegido', () => {
    sessao.guardar(resposta('CLIENTE'));

    TestBed.inject(AgendaApi).cancelar(7).subscribe();

    const pedido = http.expectOne(
      AGENDA_URL + '/testdrive/7/cancelar'
    );

    expect(pedido.request.method).toBe('PATCH');
    pedido.flush({});
  });
});