import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';
import { finalize } from 'rxjs';
import { Api, mensagemErro } from '../core/api';
import { Sessao } from '../core/sessao';

@Component({
  selector: 'app-autenticacao',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="caixa-auth">
      <h1>
        {{ cadastro ? 'Crie sua conta' : 'Entre na sua conta' }}
      </h1>

      @if (sucesso()) {
        <p class="sucesso" role="status">{{ sucesso() }}</p>
      }

      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }

      <form (ngSubmit)="enviar()" #form="ngForm">
        @if (cadastro) {
          <label>
            Nome
            <input
              name="nome"
              required
              maxlength="255"
              [(ngModel)]="nome"
              autocomplete="name"
            />
          </label>
        }

        <label>
          E-mail
          <input
            name="email"
            type="email"
            email
            required
            maxlength="254"
            [(ngModel)]="email"
            autocomplete="email"
          />
        </label>

        <label>
          Senha
          <input
            name="senha"
            type="password"
            required
            [minlength]="cadastro ? 8 : 1"
            [(ngModel)]="senha"
            [autocomplete]="cadastro ? 'new-password' : 'current-password'"
          />
        </label>

        @if (cadastro) {
          <p>A senha deve ter pelo menos 8 caracteres.</p>
        }

        <button [disabled]="form.invalid || carregando()">
          {{
            carregando()
              ? 'Aguarde…'
              : (cadastro ? 'Criar conta' : 'Entrar')
          }}
        </button>
      </form>

      @if (cadastro) {
        <p>Já tem conta? <a routerLink="/login">Entrar</a></p>
      } @else {
        <p>
          Ainda não tem conta?
          <a routerLink="/cadastro">Cadastre-se</a>
        </p>
      }
    </section>
  `
})
export class Autenticacao {
  private api = inject(Api);
  private sessao = inject(Sessao);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  cadastro = !!this.route.snapshot.data['cadastro'];
  nome = '';
  email = '';
  senha = '';

  erro = signal('');

  sucesso = signal(
    this.route.snapshot.queryParamMap.get('criado')
      ? 'Conta criada. Faça login.'
      : ''
  );

  carregando = signal(false);

  enviar(): void {
    this.erro.set('');

    if (this.cadastro && !this.nome.trim()) {
      this.erro.set('Informe seu nome.');
      return;
    }

    this.carregando.set(true);

    if (this.cadastro) {
      this.api.cadastrar(
        this.nome.trim(),
        this.email.trim(),
        this.senha
      )
        .pipe(finalize(() => this.carregando.set(false)))
        .subscribe({
          next: () => this.router.navigate(
            ['/login'],
            { queryParams: { criado: 1 } }
          ),
          error: erro => this.erro.set(mensagemErro(erro))
        });

      return;
    }

    this.api.login(this.email.trim(), this.senha)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: resposta => {
          this.sessao.guardar(resposta);

          if (!this.sessao.usuario()) {
            this.erro.set('O token recebido é inválido.');
            return;
          }

          const retorno =
            this.route.snapshot.queryParamMap.get('retorno');

          if (this.sessao.equipe()) {
            this.router.navigateByUrl(
              retorno?.startsWith('/admin') ? retorno : '/admin'
            );
          } else {
            this.router.navigateByUrl(
              /^\/agendar\/\d+$/.test(retorno || '')
                ? retorno!
                : '/veiculos'
            );
          }
        },
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }
}