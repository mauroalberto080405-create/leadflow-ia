import { Routes } from '@angular/router';
import { authGuard, invitadoGuard } from '../core/auth.guard';

/** Rutas de autenticación (se cargan en diferido: supabase-js no pesa en la landing). */
export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión · LeadFlow',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./login').then((m) => m.Login),
  },
  {
    path: 'registro',
    title: 'Crear cuenta · LeadFlow',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./registro').then((m) => m.Registro),
  },
  {
    path: 'recuperar',
    title: 'Recuperar contraseña · LeadFlow',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./recuperar').then((m) => m.Recuperar),
  },
  {
    path: 'nueva-contrasena',
    title: 'Nueva contraseña · LeadFlow',
    loadComponent: () => import('./nueva-contrasena').then((m) => m.NuevaContrasena),
  },
  {
    path: 'sin-acceso',
    title: 'Acceso pendiente · LeadFlow',
    canActivate: [authGuard],
    loadComponent: () => import('./sin-acceso').then((m) => m.SinAcceso),
  },
];
