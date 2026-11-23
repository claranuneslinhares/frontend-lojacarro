import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';
import { finalize } from 'rxjs';
import { Api, DadosCarro, mensagemErro } from '../core/api';

@Component({
  selector: 'app-veiculo-form',
  imports: [FormsModule, RouterLink],
  template: `
    <a routerLink="/admin">Voltar à gestão</a>

    <section>
      <h1>{{ id ? 'Editar veículo' : 'Cadastrar veículo' }}</h1>

      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }

      @if (carregando()) {
        <p role="status">Carregando cadastro…</p>
      }

      @if (pronto()) {
        <form (ngSubmit)="salvar()" #form="ngForm">
          <div class="form-grid">
            <label>
              Marca
              <input
                name="marca"
                required
                maxlength="80"
                [(ngModel)]="dados.marca"
              />
            </label>

            <label>
              Modelo
              <input
                name="modelo"
                required
                maxlength="120"
                [(ngModel)]="dados.modelo"
              />
            </label>

            <label>
              Ano de fabricação
              <input
                name="fabricacao"
                type="number"
                required
                min="1886"
                max="2100"
                [(ngModel)]="dados.anoFabricacao"
              />
            </label>

            <label>
              Ano do modelo
              <input
                name="anoModelo"
                type="number"
                required
                min="1886"
                max="2100"
                [(ngModel)]="dados.anoModelo"
              />
            </label>

            <label>
              Cor
              <input
                name="cor"
                required
                maxlength="50"
                [(ngModel)]="dados.cor"
              />
            </label>

            <label>
              Quilometragem
              <input
                name="km"
                type="number"
                required
                min="0"
                step="1"
                [(ngModel)]="dados.quilometragem"
              />
            </label>

            <label>
              Combustível
              <input
                name="combustivel"
                required
                maxlength="50"
                [(ngModel)]="dados.combustivel"
              />
            </label>

            <label>
              Transmissão
              <input
                name="transmissao"
                required
                maxlength="50"
                [(ngModel)]="dados.transmissao"
              />
            </label>

            <label>
              Preço (R$)
              <input
                name="preco"
                type="number"
                required
                min="0.01"
                max="9999999999.99"
                step="0.01"
                [(ngModel)]="dados.preco"
              />
            </label>

            <label>
              Situação
              <select name="situacao" [(ngModel)]="dados.situacao">
                <option value="DISPONIVEL">Disponível</option>
                <option value="VENDIDO">Vendido</option>
                <option value="INATIVO">Inativo</option>
              </select>
            </label>
          </div>

          <label>
            Descrição
            <textarea
              name="descricao"
              required
              maxlength="2000"
              rows="4"
              [(ngModel)]="dados.descricao"
            ></textarea>
          </label>

          <label>
            Foto principal (JPG, PNG ou WebP, até 5 MB)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              (change)="selecionarFoto($event)"
            />
          </label>

          @if (id && temFoto) {
            <p>Para manter a foto atual, deixe o arquivo vazio.</p>
          }

          <div class="acoes">
            <button [disabled]="form.invalid || salvando()">
              {{ salvando() ? 'Salvando…' : 'Salvar veículo' }}
            </button>
            <a routerLink="/admin">Cancelar</a>
          </div>
        </form>
      }
    </section>
  `
})
export class VeiculoForm {
  private api = inject(Api);
  private router = inject(Router);

  id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  carregando = signal(false);
  pronto = signal(!this.id);
  salvando = signal(false);
  erro = signal('');

  temFoto = false;
  foto: File | null = null;

  dados: DadosCarro = {
    marca: '',
    modelo: '',
    anoFabricacao: new Date().getFullYear(),
    anoModelo: new Date().getFullYear(),
    cor: '',
    quilometragem: 0,
    combustivel: '',
    transmissao: '',
    preco: 0,
    descricao: '',
    situacao: 'DISPONIVEL'
  };

  constructor() {
    if (this.id) {
      this.carregando.set(true);

      this.api.gestao()
        .pipe(finalize(() => this.carregando.set(false)))
        .subscribe({
          next: carros => {
            const carro = carros.find(
              item => String(item.id) === this.id
            );

            if (!carro) {
              this.erro.set('Veículo não encontrado.');
              return;
            }

            for (
              const chave of Object.keys(this.dados) as (keyof DadosCarro)[]
            ) {
              (
                this.dados as unknown as Record<string, unknown>
              )[chave] = carro[chave] ?? (
                this.dados as unknown as Record<string, unknown>
              )[chave];
            }

            this.temFoto = !!carro.fotoUrl;
            this.pronto.set(true);
          },
          error: erro => this.erro.set(mensagemErro(erro))
        });
    }
  }

  selecionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const foto = input.files?.[0] || null;

    this.erro.set('');
    this.foto = null;

    if (!foto) {
      return;
    }

    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(foto.type)
      || foto.size > 5 * 1024 * 1024
    ) {
      this.erro.set(
        'Escolha uma imagem JPG, PNG ou WebP de até 5 MB.'
      );
      input.value = '';
      return;
    }

    this.foto = foto;
  }

  salvar(): void {
    this.erro.set('');

    if (!this.foto && !this.temFoto) {
      this.erro.set('Selecione a fotografia principal.');
      return;
    }

    if (
      this.dados.anoModelo < this.dados.anoFabricacao
      || this.dados.anoModelo > this.dados.anoFabricacao + 1
    ) {
      this.erro.set(
        'O ano do modelo deve ser o de fabricação ou o seguinte.'
      );
      return;
    }

    if (!Number.isInteger(this.dados.quilometragem)) {
      this.erro.set('Informe a quilometragem inteira.');
      return;
    }

    this.salvando.set(true);

    this.api.salvar(this.dados, this.foto, this.id)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => this.router.navigate(['/admin']),
        error: erro => this.erro.set(mensagemErro(erro))
      });
  }
}