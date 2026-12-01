import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';
import { finalize } from 'rxjs';
import { Api, Carro, mensagemErro } from '../core/api';
import { AgendaApi } from '../core/agenda-api';

@Component({
  selector: 'app-agendar',
  imports: [FormsModule, RouterLink],
  template: `
    <a routerLink="/veiculos">Voltar ao catálogo</a>

    <section class="caixa-auth">
      <h1>Agendar test drive</h1>

      @if (carro(); as item) {
        <h2>{{ item.marca }} {{ item.modelo }}</h2>
      }

      <p>
        Duração de 30 minutos.
        Horários no fuso de São Paulo.
      </p>

      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }

      @if (carregando()) {
        <p role="status">Consultando horários…</p>
      }

      <form (ngSubmit)="confirmar()" #form="ngForm">
        <label>
          Data
          <input
            type="date"
            name="data"
            required
            [(ngModel)]="data"
            (ngModelChange)="consultar()"
          />
        </label>

        <label>
          Horário
          <select
            name="horario"
            required
            [(ngModel)]="horario"
          >
            <option value="">Selecione</option>

            @for (hora of horarios(); track hora) {
              <option [value]="hora">
                {{ hora.substring(11, 16) }}
              </option>
            }
          </select>
        </label>

        @if (
          consultado()
          && !carregando()
          && !horarios().length
        ) {
          <p>Não há horários disponíveis para esta data.</p>
        }

        <label>
          Observações
          <textarea
            name="obs"
            maxlength="500"
            [(ngModel)]="observacoes"
          ></textarea>
        </label>

        <button
          [disabled]="
            form.invalid
            || carregando()
            || salvando()
            || !carro()
          "
        >
          {{
            salvando()
              ? 'Confirmando…'
              : 'Confirmar agendamento'
          }}
        </button>
      </form>
    </section>
  `
})
export class Agendar {
  private api = inject(Api);
  private agenda = inject(AgendaApi);
  private router = inject(Router);
  private id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  private consulta = 0;

  carro = signal<Carro | null>(null);
  horarios = signal<string[]>([]);
  erro = signal('');
  carregando = signal(false);
  salvando = signal(false);
  consultado = signal(false);

  data = '';
  horario = '';
  observacoes = '';

  constructor() {
    this.api.detalhes(this.id).subscribe({
      next: carro => this.carro.set(carro),
      error: erro => this.erro.set(mensagemErro(erro))
    });
  }

  consultar(manterErro = false): void {
    const consulta = ++this.consulta;

    this.horario = '';
    this.horarios.set([]);
    this.consultado.set(false);
    this.carregando.set(false);

    if (!manterErro) {
      this.erro.set('');
    }

    if (!this.data) {
      return;
    }

    this.carregando.set(true);

    this.agenda.disponiveis(this.id, this.data).subscribe({
      next: horas => {
        if (consulta !== this.consulta) {
          return;
        }

        this.horarios.set(horas);
        this.consultado.set(true);
        this.carregando.set(false);
      },
      error: erro => {
        if (consulta !== this.consulta) {
          return;
        }

        this.erro.set(mensagemErro(erro));
        this.carregando.set(false);
      }
    });
  }

  confirmar(): void {
    if (!this.horario || this.salvando()) {
      return;
    }

    this.salvando.set(true);
    this.erro.set('');

    this.agenda.cadastrar(
      Number(this.id),
      this.horario,
      this.observacoes
    )
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => this.router.navigate(
          ['/meus-agendamentos'],
          { queryParams: { criado: 1 } }
        ),
        error: erro => {
          this.erro.set(
            erro.status === 409
              ? 'O horário ou veículo ficou indisponível. Escolha outra opção.'
              : mensagemErro(erro)
          );

          if (erro.status === 409) {
            this.consultar(true);
          }
        }
      });
  }
}