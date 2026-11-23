import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  Api,
  Carro,
  Filtros,
  mensagemErro
} from '../core/api';

@Component({
  selector: 'app-catalogo',
  imports: [
    FormsModule,
    RouterLink,
    CurrencyPipe,
    DecimalPipe
  ],
  template: `
    @if (inicio) {
      <section class="hero">
        <p class="eyebrow">Encontre seu próximo carro</p>

        <h1>Uma nova direção<br>começa aqui.</h1>

        <p>
          Conheça os veículos disponíveis e veja cada detalhe
          antes de escolher.
        </p>

        <a class="botao" routerLink="/veiculos">
          Explorar catálogo
        </a>
      </section>
    }

    <section>
      <h1>
        {{ inicio ? 'Veículos disponíveis' : 'Explore o catálogo' }}
      </h1>

      <form
        class="filtros"
        (ngSubmit)="buscar()"
        #form="ngForm"
      >
        <label>
          Marca
          <input name="marca" [(ngModel)]="filtros.marca" />
        </label>

        <label>
          Modelo
          <input name="modelo" [(ngModel)]="filtros.modelo" />
        </label>

        <label>
          Ano do modelo
          <input
            name="ano"
            type="number"
            min="1886"
            max="2100"
            [(ngModel)]="filtros.ano"
          />
        </label>

        <label>
          Preço mínimo
          <input
            name="min"
            type="number"
            min="0"
            [(ngModel)]="filtros.precoMin"
          />
        </label>

        <label>
          Preço máximo
          <input
            name="max"
            type="number"
            min="0"
            [(ngModel)]="filtros.precoMax"
          />
        </label>

        <button [disabled]="carregando() || form.invalid">
          Buscar
        </button>
      </form>

      @if (carregando()) {
        <p role="status">Carregando veículos…</p>
      }

      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }

      <div class="grade">
        @for (carro of carros(); track carro.id) {
          <article class="card">
            <a [routerLink]="['/veiculos', carro.id]">
              <img
                [src]="api.foto(carro)"
                [alt]="carro.marca + ' ' + carro.modelo"
                loading="lazy"
              />

              <div class="card-body">
                <p class="eyebrow">{{ carro.marca }}</p>
                <h2>{{ carro.modelo }}</h2>

                <p>
                  {{ carro.anoModelo }} ·
                  {{ carro.quilometragem | number }} km ·
                  {{ carro.transmissao }}
                </p>

                <strong>
                  {{ carro.preco | currency:'BRL' }}
                </strong>

                <p>Ver detalhes</p>
              </div>
            </a>
          </article>
        } @empty {
          @if (!carregando() && !erro()) {
            <p>Nenhum veículo encontrado com esses filtros.</p>
          }
        }
      </div>
    </section>
  `
})
export class Catalogo {
  api = inject(Api);
  inicio = !!inject(ActivatedRoute).snapshot.data['inicio'];

  filtros: Filtros = {
    marca: '',
    modelo: '',
    ano: '',
    precoMin: '',
    precoMax: ''
  };

  carros = signal<Carro[]>([]);
  carregando = signal(false);
  erro = signal('');

  constructor() {
    this.buscar();
  }

  buscar(): void {
    this.erro.set('');

    if (
      this.filtros.precoMin !== ''
      && this.filtros.precoMax !== ''
      && Number(this.filtros.precoMin) > Number(this.filtros.precoMax)
    ) {
      this.erro.set(
        'O preço mínimo deve ser menor ou igual ao máximo.'
      );
      return;
    }

    this.carregando.set(true);

    this.api.listar(this.filtros)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: carros => this.carros.set(carros),
        error: erro => {
          this.carros.set([]);
          this.erro.set(mensagemErro(erro));
        }
      });
  }
}