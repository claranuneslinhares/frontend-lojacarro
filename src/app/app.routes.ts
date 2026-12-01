import { Routes } from '@angular/router';
import { Catalogo } from './pages/catalogo';
import { Detalhes } from './pages/detalhes';
import { Autenticacao } from './pages/autenticacao';
import { Painel } from './pages/painel';
import { VeiculoForm } from './pages/veiculo-form';
import { Agendar } from './pages/agendar';
import { Agendamentos } from './pages/agendamentos';
import {
  equipeGuard,
  inicioGuard,
  loginGuard,
  clienteGuard,
  gerenteGuard
} from './core/sessao';

export const routes: Routes = [
  {
    path: '',
    component: Catalogo,
    data: { inicio: true },
    canActivate: [inicioGuard]
  },
  {
    path: 'veiculos',
    component: Catalogo
  },
  {
    path: 'veiculos/:id',
    component: Detalhes
  },
  {
    path: 'login',
    component: Autenticacao,
    canActivate: [loginGuard]
  },
  {
    path: 'cadastro',
    component: Autenticacao,
    data: { cadastro: true }
  },
  {
    path: 'admin',
    component: Painel,
    canActivate: [equipeGuard]
  },
  {
    path: 'admin/novo',
    component: VeiculoForm,
    canActivate: [equipeGuard]
  },
  {
    path: 'admin/editar/:id',
    component: VeiculoForm,
    canActivate: [equipeGuard]
  },
  {
    path: 'agendar/:id',
    component: Agendar,
    canActivate: [clienteGuard]
  },
  {
    path: 'meus-agendamentos',
    component: Agendamentos,
    canActivate: [clienteGuard]
  },
  {
    path: 'admin/agendamentos',
    component: Agendamentos,
    canActivate: [gerenteGuard],
    data: { gestao: true }
  },
  {
    path: '**',
    redirectTo: ''
  }
];