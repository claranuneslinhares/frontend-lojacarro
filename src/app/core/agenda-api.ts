import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export const AGENDA_URL = 'http://localhost:8083';

export interface Agendamento {
  id: number;
  carroId: number;
  modelo: string;
  usuarioId: number;
  cliente: string;
  dataHora: string;
  fim: string;
  criadoEm: string;
  status: 'CONFIRMADO' | 'AGENDADO' | 'CANCELADO' | 'REALIZADO';
  observacoes: string | null;
}

@Injectable({ providedIn: 'root' })
export class AgendaApi {
  private http = inject(HttpClient);

  disponiveis(carroId: string, data: string) {
    return this.http.get<string[]>(
      AGENDA_URL + '/testdrive/disponiveis',
      { params: { carroId, data } }
    );
  }

  cadastrar(
    carroId: number,
    dataHora: string,
    observacoes: string
  ) {
    return this.http.post<Agendamento>(
      AGENDA_URL + '/testdrive',
      { carroId, dataHora, observacoes }
    );
  }

  meus() {
    return this.http.get<Agendamento[]>(
      AGENDA_URL + '/testdrive/meus'
    );
  }

  todos(data: string, carroId: string) {
    let params = new HttpParams();

    if (data) {
      params = params.set('data', data);
    }

    if (carroId) {
      params = params.set('carroId', carroId);
    }

    return this.http.get<Agendamento[]>(
      AGENDA_URL + '/testdrive/gestao',
      { params }
    );
  }

  cancelar(id: number) {
    return this.http.patch<Agendamento>(
      AGENDA_URL + '/testdrive/' + id + '/cancelar',
      {}
    );
  }

  realizar(id: number) {
    return this.http.patch<Agendamento>(
      AGENDA_URL + '/testdrive/' + id + '/realizar',
      {}
    );
  }
}