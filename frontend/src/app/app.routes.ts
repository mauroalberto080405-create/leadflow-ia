import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Altos del Valle · Lotes campestres',
    loadComponent: () => import('./landing/landing').then((m) => m.Landing),
  },
  {
    path: 'gracias',
    title: '¡Gracias! · Altos del Valle',
    loadComponent: () => import('./landing/gracias/gracias').then((m) => m.Gracias),
  },
  { path: '**', redirectTo: '' },
];
