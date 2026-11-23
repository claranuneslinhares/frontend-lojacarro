import { Routes } from '@angular/router';
import { Catalogo } from './pages/catalogo';
import { Detalhes } from './pages/detalhes';
import { Autenticacao } from './pages/autenticacao';
import { Painel } from './pages/painel';
import { VeiculoForm } from './pages/veiculo-form';
import { equipeGuard } from './core/sessao';

export const routes: Routes = [
  {
    path: '',
    component: Catalogo,
    data: { inicio: true }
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
    component: Autenticacao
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
    path: '**',
    redirectTo: ''
  }
];