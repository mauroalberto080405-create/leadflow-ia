import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { AuthError, Session } from '@supabase/supabase-js';
import { SUPABASE } from './supabase.client';

/** Traduce los errores de Supabase Auth a mensajes claros en español (sin revelar si un correo existe). */
export function mensajeError(
  error: Pick<AuthError, 'code' | 'message'> | null | undefined,
): string {
  switch (error?.code) {
    case 'invalid_credentials':
      return 'Correo o contraseña incorrectos.';
    case 'email_not_confirmed':
      return 'Aún no confirmas tu correo. Revisa tu bandeja de entrada (y spam).';
    case 'user_already_exists':
    case 'email_exists':
      return 'Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.';
    case 'weak_password':
      return 'La contraseña es muy débil: usa 8+ caracteres con mayúscula, minúscula y número.';
    case 'captcha_failed':
      return 'No pudimos verificar el captcha. Vuelve a marcar "No soy un robot".';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.';
    case 'same_password':
      return 'La nueva contraseña debe ser distinta a la anterior.';
    default:
      return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SUPABASE);
  /** URL base de la app (respeta <base href>, p. ej. /leadflow-ia/ en GitHub Pages). Termina en '/'. */
  private readonly base = new URL('.', inject(DOCUMENT).baseURI).href;

  readonly sesion = signal<Session | null>(null);
  readonly usuario = computed(() => this.sesion()?.user ?? null);
  readonly autenticado = computed(() => this.sesion() !== null);
  /** true cuando el usuario llegó desde el enlace de "recuperar contraseña". */
  readonly modoRecuperacion = signal(false);

  /** Se resuelve cuando Supabase terminó de leer la sesión guardada (o de canjear el ?code= de la URL). */
  readonly listo: Promise<void>;

  constructor() {
    this.supabase.auth.onAuthStateChange((evento, sesion) => {
      this.sesion.set(sesion);
      if (evento === 'PASSWORD_RECOVERY') this.modoRecuperacion.set(true);
    });
    this.listo = this.supabase.auth.getSession().then(({ data }) => this.sesion.set(data.session));
  }

  async iniciarSesion(email: string, password: string, captchaToken: string) {
    const { error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    });
    return error;
  }

  async registrar(nombre: string, email: string, password: string, captchaToken: string) {
    const { error } = await this.supabase.auth.signUp({
      email,
      password,
      options: { captchaToken, data: { nombre }, emailRedirectTo: `${this.base}panel` },
    });
    return error;
  }

  async continuarConGoogle() {
    const { error } = await this.supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${this.base}panel` },
    });
    return error; // si no hay error, el navegador ya se está yendo a Google
  }

  async recuperarPassword(email: string, captchaToken: string) {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      captchaToken,
      redirectTo: `${this.base}nueva-contrasena`,
    });
    return error;
  }

  async actualizarPassword(password: string) {
    const { error } = await this.supabase.auth.updateUser({ password });
    if (!error) this.modoRecuperacion.set(false);
    return error;
  }

  /** ¿El correo del usuario está aprobado en miembros_equipo? (función SQL es_miembro_equipo). */
  async esMiembroEquipo(): Promise<boolean> {
    const { data, error } = await this.supabase.rpc('es_miembro_equipo');
    return !error && data === true;
  }

  async cerrarSesion() {
    await this.supabase.auth.signOut();
  }
}
