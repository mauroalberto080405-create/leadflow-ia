import { TestBed } from '@angular/core/testing';
import { AuthService, mensajeError } from './auth.service';
import { SUPABASE } from './supabase.client';
import { crearSupabaseFalso } from './supabase.mock';

const SESION = { user: { id: 'u1', email: 'ana@example.com' } };

function crear(sesionInicial: unknown = null) {
  const supabase = crearSupabaseFalso(sesionInicial);
  TestBed.configureTestingModule({ providers: [{ provide: SUPABASE, useValue: supabase }] });
  return { auth: TestBed.inject(AuthService), supabase };
}

describe('AuthService', () => {
  it('sin sesión guardada queda como no autenticado', async () => {
    const { auth } = crear();
    await auth.listo;
    expect(auth.autenticado()).toBe(false);
    expect(auth.usuario()).toBeNull();
  });

  it('recupera la sesión guardada al iniciar', async () => {
    const { auth } = crear(SESION);
    await auth.listo;
    expect(auth.autenticado()).toBe(true);
    expect(auth.usuario()?.email).toBe('ana@example.com');
  });

  it('actualiza las signals cuando Supabase avisa de un cambio de sesión', async () => {
    const { auth, supabase } = crear();
    await auth.listo;
    supabase.emitir('SIGNED_IN', SESION);
    expect(auth.autenticado()).toBe(true);
    supabase.emitir('SIGNED_OUT', null);
    expect(auth.autenticado()).toBe(false);
  });

  it('activa el modo recuperación con el evento PASSWORD_RECOVERY', () => {
    const { auth, supabase } = crear();
    supabase.emitir('PASSWORD_RECOVERY', SESION);
    expect(auth.modoRecuperacion()).toBe(true);
  });

  it('envía el token de captcha al iniciar sesión', async () => {
    const { auth, supabase } = crear();
    await auth.iniciarSesion('ana@example.com', 'Clave1234', 'token-captcha');
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'Clave1234',
      options: { captchaToken: 'token-captcha' },
    });
  });

  it('registra con captcha, nombre y redirección al panel', async () => {
    const { auth, supabase } = crear();
    await auth.registrar('Ana', 'ana@example.com', 'Clave1234', 'tk');
    const args = supabase.auth.signUp.mock.calls[0][0] as { options: Record<string, unknown> };
    expect(args.options['captchaToken']).toBe('tk');
    expect(args.options['data']).toEqual({ nombre: 'Ana' });
    expect(String(args.options['emailRedirectTo'])).toMatch(/\/panel$/);
  });

  it('pregunta a la base de datos si el usuario es del equipo', async () => {
    const { auth, supabase } = crear();
    expect(await auth.esMiembroEquipo()).toBe(true);
    expect(supabase.rpc).toHaveBeenCalledWith('es_miembro_equipo');
    supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: 'x' } });
    expect(await auth.esMiembroEquipo()).toBe(false);
  });
});

describe('mensajeError', () => {
  it('traduce errores conocidos y no revela detalles internos', () => {
    expect(mensajeError({ code: 'invalid_credentials', message: '' })).toContain('incorrectos');
    expect(mensajeError({ code: 'captcha_failed', message: '' })).toContain('captcha');
    expect(mensajeError({ code: 'algo_raro', message: 'detalle interno' })).not.toContain(
      'detalle',
    );
  });
});
