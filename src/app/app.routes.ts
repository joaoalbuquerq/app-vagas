import { Routes } from '@angular/router';
import { Ajustes } from './telas/ajustes';
import { Detalhe } from './telas/detalhe';
import { Formulario } from './telas/formulario';

const confirmarSaida = (tela: Formulario) => tela.podeSair();

export const routes: Routes = [
  { path: 'nova', component: Formulario, canDeactivate: [confirmarSaida] },
  { path: 'vaga/:id', component: Detalhe },
  { path: 'vaga/:id/editar', component: Formulario, canDeactivate: [confirmarSaida] },
  { path: 'ajustes', component: Ajustes },
  { path: '**', redirectTo: '', pathMatch: 'full' },
];
