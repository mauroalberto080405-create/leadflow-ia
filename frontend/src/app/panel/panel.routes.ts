import { Routes } from '@angular/router';
import { authGuard, equipoGuard } from '../core/auth.guard';

/** Panel interno: exige sesión y correo aprobado en miembros_equipo. */
export const PANEL_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard, equipoGuard],
    loadComponent: () => import('./panel-layout').then((m) => m.PanelLayout),
    children: [
      {
        path: '',
        title: 'Dashboard · LeadFlow',
        loadComponent: () => import('./dashboard').then((m) => m.Dashboard),
      },
    ],
  },
];
