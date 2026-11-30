import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** /panel/**: exige sesión iniciada; si no, manda a /login recordando a dónde quería ir. */
export const authGuard: CanActivateFn = async (_ruta, estado) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.listo;
  return auth.autenticado()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { volver: estado.url } });
};

/** /panel/**: además de sesión, el correo debe estar aprobado en miembros_equipo (lo decide la BD). */
export const equipoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return (await auth.esMiembroEquipo()) ? true : router.createUrlTree(['/sin-acceso']);
};

/** /login, /registro, /recuperar: si ya hay sesión, no tiene sentido mostrarlos. */
export const invitadoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.listo;
  return auth.autenticado() ? router.createUrlTree(['/panel']) : true;
};
