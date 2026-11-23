import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api, Carro, mensagemErro } from '../core/api';
import { Sessao } from '../core/sessao';

@Component({
  selector: 'app-painel',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <section>
      <div class="titulo-acoes">
        <div>
          <p class="eyebrow">Administração</p>
          <h1>Gerenciar veículos</h1>
        </div>

        <a class="botao" routerLink="/admin/novo">
          Cadastrar veículo
        </a>
      </div>

      @if (carregando()) {
        <p role="status">Carregando veículos…</p>
      }

      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }

      @if (sucesso()) {
        <p class="sucesso" role="status">{{ sucesso() }}</p>
      }

      <div class="tabela">
        <table>
          <thead>
            <tr>
              <th>Veículo</th>
              <th>Ano</th>
              <th>Preço</th>
              <th>Situação</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            @for (carro of carros(); track carro.id) {
              <tr>
                <td>{{ carro.marca }} {{ carro.modelo }}</td>
                <td>{{ carro.anoModelo }}</td>
                <td>{{ carro.preco | currency:'BRL' }}</td>
                <td>
                  {{ carro.situacao || 'Completar cadastro' }}
                </td>

                <td class="acoes">
                  <a [routerLink]="['/admin/editar', carro.id]">
                    Editar
                  </a>

                  @if (
                    sessao.usuario()?.papel === 'GERENTE'
                    && carro.situacao !== 'INATIVO'
                  ) {
                    <button
                      class="perigo"
                      [disabled]="ocupado()"
                      (click)="desativar(carro)"
                    >
                      Desativar
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5">Nenhum veículo cadastrado.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class Painel {
  private api = inject(Api);
  sessao = inject(Sessao);

  carros = signal<Carro[]>([]);
  erro = signal('');
  sucesso = signal('');
  carregando = signal(false);
  ocupado = signal(false);

  constructor() {
    this.buscar();
  }

  buscar(): void {
    this.carregando.set(true);

    this.api.gestao()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: carros => this.carros.set(carros),
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }

  desativar(carro: Carro): void {
    if (!confirm('Desativar ' + carro.modelo + '?')) {
      return;
    }

    this.erro.set('');
    this.ocupado.set(true);

    this.api.desativar(carro.id)
      .pipe(finalize(() => this.ocupado.set(false)))
      .subscribe({
        next: () => {
          this.sucesso.set('Veículo desativado.');
          this.buscar();
        },
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }
}