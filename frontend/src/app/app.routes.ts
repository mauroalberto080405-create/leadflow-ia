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
  // Autenticación y panel en archivos aparte, cargados en diferido
  { path: '', loadChildren: () => import('./auth/auth.routes').then((m) => m.AUTH_ROUTES) },
  { path: 'panel', loadChildren: () => import('./panel/panel.routes').then((m) => m.PANEL_ROUTES) },
  { path: '**', redirectTo: '' },
];
