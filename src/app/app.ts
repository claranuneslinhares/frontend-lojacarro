import { Component, inject } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterOutlet
} from '@angular/router';
import { Sessao } from './core/sessao';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header>
      <nav class="container">
        <a class="logo" routerLink="/">
          Loja<span>Carro</span>
        </a>

        <div class="nav-links">
          <a routerLink="/veiculos">Veículos</a>

          @if (sessao.equipe()) {
            <a routerLink="/admin">Painel administrativo</a>
          }

          @if (sessao.usuario()?.papel === 'GERENTE') {
            <a routerLink="/admin/agendamentos">
              Agendamentos
            </a>
          }

          @if (sessao.usuario()?.papel === 'CLIENTE') {
            <a routerLink="/meus-agendamentos">
              Meus agendamentos
            </a>
          }

          @if (sessao.usuario(); as usuario) {
            <span>{{ usuario.nome }}</span>
            <button class="secundario" (click)="sair()">
              Sair
            </button>
          } @else {
            <a routerLink="/login">Entrar</a>
            <a class="botao" routerLink="/cadastro">
              Criar conta
            </a>
          }
        </div>
      </nav>
    </header>

    <main class="container">
      <router-outlet />
    </main>

    <footer class="container">
      LojaCarro · Catálogo de veículos
    </footer>
  `
})
export class App {
  sessao = inject(Sessao);
  private router = inject(Router);

  sair(): void {
    this.sessao.sair();
    this.router.navigate(['/']);
  }
}