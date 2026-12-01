import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api, Carro, mensagemErro } from '../core/api';
import { Sessao } from '../core/sessao';

@Component({
  selector: 'app-detalhes',
  imports: [CurrencyPipe, DecimalPipe, RouterLink],
  template: `
    <a routerLink="/veiculos">Voltar ao catálogo</a>

    @if (carregando()) {
      <p role="status">Carregando veículo…</p>
    }

    @if (erro()) {
      <p class="erro" role="alert">{{ erro() }}</p>
    }

    @if (carro(); as item) {
      <section class="detalhes">
        <img
          class="foto-grande"
          [src]="api.foto(item)"
          [alt]="item.marca + ' ' + item.modelo"
        />

        <div>
          <p class="eyebrow">{{ item.marca }}</p>
          <h1>{{ item.modelo }}</h1>

          <p class="preco">
            {{ item.preco | currency:'BRL' }}
          </p>

          <dl>
            <dt>Fabricação / modelo</dt>
            <dd>{{ item.anoFabricacao }} / {{ item.anoModelo }}</dd>

            <dt>Quilometragem</dt>
            <dd>{{ item.quilometragem | number }} km</dd>

            <dt>Cor</dt>
            <dd>{{ item.cor }}</dd>

            <dt>Combustível</dt>
            <dd>{{ item.combustivel }}</dd>

            <dt>Transmissão</dt>
            <dd>{{ item.transmissao }}</dd>

            <dt>Situação</dt>
            <dd>{{ item.situacao }}</dd>
          </dl>

          @if (
            !sessao.usuario()
            || sessao.usuario()?.papel === 'CLIENTE'
          ) {
            <a class="botao" [routerLink]="['/agendar', item.id]">
              Agendar test drive
            </a>
          }

          <h2>Sobre o veículo</h2>
          <p class="descricao">{{ item.descricao }}</p>
        </div>
      </section>
    }
  `
})
export class Detalhes {
  api = inject(Api);
  sessao = inject(Sessao);

  carro = signal<Carro | null>(null);
  carregando = signal(true);
  erro = signal('');

  constructor() {
    const id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

    this.api.detalhes(id)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: carro => this.carro.set(carro),
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }
}