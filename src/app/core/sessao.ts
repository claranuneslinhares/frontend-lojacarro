import { Injectable, inject, signal } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AGENDA_URL } from './agenda-api';
import {
  CARROS_URL,
  LoginResponse,
  Usuario
} from './api';

@Injectable({ providedIn: 'root' })
export class Sessao {
  private readonly chave = 'lojacarro-sessao';
  private timer?: ReturnType<typeof setTimeout>;

  usuario = signal<Usuario | null>(null);

  constructor() {
    this.restaurar();
  }

  private restaurar(): void {
    try {
      const salvo = localStorage.getItem(this.chave);

      if (salvo) {
        this.guardar(JSON.parse(salvo));
      }
    } catch {
      this.sair();
    }
  }

  guardar(resposta: LoginResponse): void {
    try {
      const parte = resposta.accessToken
        .split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const expira = JSON.parse(atob(parte)).exp * 1000;
      const restante = expira - Date.now();

      if (!Number.isFinite(restante) || restante <= 0) {
        this.sair();
        return;
      }

      clearTimeout(this.timer);
      localStorage.setItem(this.chave, JSON.stringify(resposta));
      this.usuario.set(resposta.usuario);

      this.timer = setTimeout(
        () => this.sair(),
        Math.min(restante, 2147483647)
      );
    } catch {
      this.sair();
    }
  }

  token(): string | null {
    try {
      return JSON.parse(
        localStorage.getItem(this.chave) || 'null'
      )?.accessToken || null;
    } catch {
      return null;
    }
  }

  equipe(): boolean {
    return ['GERENTE', 'VENDEDOR'].includes(
      this.usuario()?.papel || ''
    );
  }

  sair(): void {
    clearTimeout(this.timer);
    localStorage.removeItem(this.chave);
    this.usuario.set(null);
  }
}

export const equipeGuard: CanActivateFn = (_, state) => {
  const sessao = inject(Sessao);
  const router = inject(Router);

  if (sessao.equipe()) {
    return true;
  }

  return sessao.usuario()
    ? router.createUrlTree(['/'])
    : router.createUrlTree(
        ['/login'],
        { queryParams: { retorno: state.url } }
      );
};

export const loginGuard: CanActivateFn = () => {
  const sessao = inject(Sessao);
  const router = inject(Router);

  return sessao.usuario()
    ? router.createUrlTree([
        sessao.equipe() ? '/admin' : '/veiculos'
      ])
    : true;
};

export const inicioGuard: CanActivateFn = () => {
  const sessao = inject(Sessao);

  return sessao.equipe()
    ? inject(Router).createUrlTree(['/admin'])
    : true;
};

export const clienteGuard: CanActivateFn = (_, state) => {
  const sessao = inject(Sessao);
  const router = inject(Router);

  if (sessao.usuario()?.papel === 'CLIENTE') {
    return true;
  }

  return sessao.usuario()
    ? router.createUrlTree(['/admin'])
    : router.createUrlTree(
        ['/login'],
        { queryParams: { retorno: state.url } }
      );
};

export const gerenteGuard: CanActivateFn = (_, state) => {
  const sessao = inject(Sessao);
  const router = inject(Router);

  if (sessao.usuario()?.papel === 'GERENTE') {
    return true;
  }

  return sessao.usuario()
    ? router.createUrlTree(['/'])
    : router.createUrlTree(
        ['/login'],
        { queryParams: { retorno: state.url } }
      );
};

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessao = inject(Sessao);
  const router = inject(Router);

  const protegida =
    req.url.startsWith(AGENDA_URL + '/testdrive')
    || (
      req.url.startsWith(CARROS_URL + '/carro/')
      && (
        req.method !== 'GET'
        || req.url === CARROS_URL + '/carro/gestao'
      )
    );

  const token = sessao.token();

  const enviada = protegida && token
    ? req.clone({
        setHeaders: { Authorization: 'Bearer ' + token }
      })
    : req;

  return next(enviada).pipe(
    catchError(erro => {
      if (protegida && erro.status === 401) {
        sessao.sair();
        router.navigate(['/login']);
      }

      return throwError(() => erro);
    })
  );
};