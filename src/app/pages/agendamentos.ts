import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  AgendaApi,
  Agendamento
} from '../core/agenda-api';
import {
  Api,
  Carro,
  mensagemErro
} from '../core/api';

@Component({
  selector: 'app-agendamentos',
  imports: [FormsModule, RouterLink],
  template: `
    <section>
      <h1>
        {{
          gestao
            ? 'Gerenciar agendamentos'
            : 'Meus agendamentos'
        }}
      </h1>

      <a [routerLink]="gestao ? '/admin' : '/veiculos'">
        {{ gestao ? 'Veículos' : 'Consultar catálogo' }}
      </a>

      @if (gestao) {
        <form class="filtros" (ngSubmit)="buscar()">
          <label>
            Data
            <input
              type="date"
              name="data"
              [(ngModel)]="data"
            />
          </label>

          <label>
            Veículo
            <select name="carro" [(ngModel)]="carroId">
              <option value="">Todos</option>

              @for (carro of carros(); track carro.id) {
                <option [value]="carro.id">
                  {{ carro.marca }} {{ carro.modelo }}
                  #{{ carro.id }}
                </option>
              }
            </select>
          </label>

          <button [disabled]="carregando()">
            Filtrar
          </button>
        </form>
      }

      @if (carregando()) {
        <p role="status">Carregando…</p>
      }

      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }

      @if (sucesso()) {
        <p class="sucesso" role="status">{{ sucesso() }}</p>
      }

      <p>Horários no fuso de São Paulo.</p>

      <div class="tabela">
        <table>
          <thead>
            <tr>
              @if (gestao) {
                <th>Cliente</th>
              }

              <th>Veículo</th>
              <th>Data</th>
              <th>Horário</th>
              <th>Situação</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            @for (item of itens(); track item.id) {
              <tr>
                @if (gestao) {
                  <td>{{ item.cliente }}</td>
                }

                <td>{{ item.modelo }} #{{ item.carroId }}</td>

                <td>
                  {{ item.dataHora.substring(8, 10) }}/{{
                    item.dataHora.substring(5, 7)
                  }}/{{ item.dataHora.substring(0, 4) }}
                </td>

                <td>
                  {{ item.dataHora.substring(11, 16) }}
                  –
                  {{ item.fim.substring(11, 16) }}
                </td>

                <td>{{ item.status }}</td>

                <td class="acoes">
                  @if (ativo(item) && futuro(item.dataHora)) {
                    <button
                      class="perigo"
                      [disabled]="ocupado()"
                      (click)="cancelar(item)"
                    >
                      Cancelar
                    </button>
                  }

                  @if (
                    gestao
                    && ativo(item)
                    && !futuro(item.fim)
                  ) {
                    <button
                      [disabled]="ocupado()"
                      (click)="realizar(item)"
                    >
                      Marcar realizado
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6">
                  Nenhum agendamento encontrado.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class Agendamentos {
  private agenda = inject(AgendaApi);
  private api = inject(Api);
  private route = inject(ActivatedRoute);

  gestao = !!this.route.snapshot.data['gestao'];
  itens = signal<Agendamento[]>([]);
  carros = signal<Carro[]>([]);
  carregando = signal(false);
  ocupado = signal(false);
  erro = signal('');

  sucesso = signal(
    this.route.snapshot.queryParamMap.get('criado')
      ? 'Agendamento confirmado.'
      : ''
  );

  data = '';
  carroId = '';

  constructor() {
    this.buscar();

    if (this.gestao) {
      this.api.gestao().subscribe({
        next: carros => this.carros.set(carros),
        error: erro => this.erro.set(mensagemErro(erro))
      });
    }
  }

  ativo(item: Agendamento): boolean {
    return ['AGENDADO', 'CONFIRMADO'].includes(item.status);
  }

  futuro(horario: string): boolean {
    return new Date(
      horario.substring(0, 19) + '-03:00'
    ).getTime() > Date.now();
  }

  buscar(): void {
    this.carregando.set(true);
    this.erro.set('');

    const pedido = this.gestao
      ? this.agenda.todos(this.data, this.carroId)
      : this.agenda.meus();

    pedido
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: itens => this.itens.set(itens),
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }

  cancelar(item: Agendamento): void {
    if (!confirm('Cancelar este test drive?')) {
      return;
    }

    this.ocupado.set(true);

    this.agenda.cancelar(item.id)
      .pipe(finalize(() => this.ocupado.set(false)))
      .subscribe({
        next: () => {
          this.sucesso.set(
            'Agendamento cancelado. Horário liberado.'
          );
          this.buscar();
        },
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }

  realizar(item: Agendamento): void {
    this.ocupado.set(true);

    this.agenda.realizar(item.id)
      .pipe(finalize(() => this.ocupado.set(false)))
      .subscribe({
        next: () => {
          this.sucesso.set(
            'Agendamento marcado como realizado.'
          );
          this.buscar();
        },
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }
}