import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpParams
} from '@angular/common/http';

export const CARROS_URL = 'http://localhost:8080';
export const AUTH_URL = 'http://localhost:8081';

export interface Usuario {
  id: number;
  nome: string;
  papel: 'GERENTE' | 'VENDEDOR' | 'CLIENTE';
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  usuario: Usuario;
}

export interface Carro {
  id: number;
  marca: string;
  modelo: string;
  anoFabricacao: number;
  anoModelo: number;
  cor: string;
  quilometragem: number;
  combustivel: string;
  transmissao: string;
  preco: number;
  descricao: string;
  situacao: 'DISPONIVEL' | 'VENDIDO' | 'INATIVO';
  fotoUrl: string | null;
}

export type DadosCarro = Omit<Carro, 'id' | 'fotoUrl'>;

export interface Filtros {
  marca: string;
  modelo: string;
  ano: string;
  precoMin: string;
  precoMax: string;
}

export function mensagemErro(erro: HttpErrorResponse): string {
  if (erro.status === 0) {
    return 'Não foi possível conectar à API. Confira se os serviços estão ligados.';
  }

  if (erro.status === 401) {
    return 'Sessão inválida ou e-mail e senha incorretos. Faça login novamente.';
  }

  if (erro.status === 403) {
    return 'Seu perfil não tem permissão para esta operação.';
  }

  if (erro.status === 404) {
    return 'Registro não encontrado ou veículo indisponível.';
  }

  if (erro.status === 409) {
    return 'Já existe um cadastro com esses dados.';
  }

  if (erro.status === 413) {
    return 'A imagem deve ter até 5 MB.';
  }

  return erro.error?.detail
    || erro.error?.message
    || 'Não foi possível concluir. Confira os dados e tente novamente.';
}

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  login(email: string, senha: string) {
    return this.http.post<LoginResponse>(
      AUTH_URL + '/auth/login',
      { email, senha }
    );
  }

  cadastrar(nome: string, email: string, senha: string) {
    return this.http.post<Usuario>(
      AUTH_URL + '/auth/cadastro',
      { nome, email, senha }
    );
  }

  listar(filtros: Partial<Filtros> = {}) {
    let params = new HttpParams();

    for (const [chave, valor] of Object.entries(filtros)) {
      if (valor !== '') {
        params = params.set(chave, valor);
      }
    }

    return this.http.get<Carro[]>(
      CARROS_URL + '/carro/listarCarros',
      { params }
    );
  }

  detalhes(id: string) {
    return this.http.get<Carro>(CARROS_URL + '/carro/' + id);
  }

  gestao() {
    return this.http.get<Carro[]>(CARROS_URL + '/carro/gestao');
  }

  salvar(dados: DadosCarro, foto: File | null, id: string | null) {
    const body = new FormData();
    body.append('dados', JSON.stringify(dados));

    if (foto) {
      body.append('foto', foto);
    }

    return id
      ? this.http.put<Carro>(CARROS_URL + '/carro/' + id, body)
      : this.http.post<Carro>(CARROS_URL + '/carro/salvar', body);
  }

  desativar(id: number) {
    return this.http.delete<void>(CARROS_URL + '/carro/' + id);
  }

  foto(carro: Carro): string {
    return carro.fotoUrl ? CARROS_URL + carro.fotoUrl : '';
  }
}