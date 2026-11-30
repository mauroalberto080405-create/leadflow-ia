import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { authGuard, equipoGuard, invitadoGuard } from './auth.guard';
import { SUPABASE } from './supabase.client';
import { crearSupabaseFalso } from './supabase.mock';

const SESION = { user: { id: 'u1', email: 'ana@example.com' } };
const ruta = {} as ActivatedRouteSnapshot;
const estado = { url: '/panel/leads' } as RouterStateSnapshot;

function preparar(sesion: unknown, esMiembro = true) {
  const supabase = crearSupabaseFalso(sesion);
  supabase.rpc.mockResolvedValue({ data: esMiembro, error: null });
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: SUPABASE, useValue: supabase }],
  });
  return TestBed.inject(Router);
}

const ejecutar = (guard: typeof authGuard) =>
  TestBed.runInInjectionContext(() => guard(ruta, estado)) as Promise<boolean | UrlTree>;

describe('authGuard', () => {
  it('deja pasar con sesión', async () => {
    preparar(SESION);
    expect(await ejecutar(authGuard)).toBe(true);
  });

  it('sin sesión manda a /login recordando la ruta', async () => {
    const router = preparar(null);
    const r = (await ejecutar(authGuard)) as UrlTree;
    expect(router.serializeUrl(r)).toBe('/login?volver=%2Fpanel%2Fleads');
  });
});

describe('equipoGuard', () => {
  it('deja pasar a miembros del equipo', async () => {
    preparar(SESION, true);
    expect(await ejecutar(equipoGuard)).toBe(true);
  });

  it('manda a /sin-acceso a quien no está aprobado', async () => {
    const router = preparar(SESION, false);
    expect(router.serializeUrl((await ejecutar(equipoGuard)) as UrlTree)).toBe('/sin-acceso');
  });
});

describe('invitadoGuard', () => {
  it('con sesión, /login redirige al panel', async () => {
    const router = preparar(SESION);
    expect(router.serializeUrl((await ejecutar(invitadoGuard)) as UrlTree)).toBe('/panel');
  });

  it('sin sesión muestra la página', async () => {
    preparar(null);
    expect(await ejecutar(invitadoGuard)).toBe(true);
  });
});
