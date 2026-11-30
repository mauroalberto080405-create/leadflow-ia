import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService, mensajeError } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { Turnstile } from '../shared/turnstile/turnstile';
import { AuthLayout } from './auth-layout';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout, Turnstile],
  styleUrl: './formulario.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout
      titulo="Panel del equipo"
      subtitulo="Inicia sesión para ver y gestionar los leads."
    >
      <form [formGroup]="form" (ngSubmit)="entrar()" novalidate>
        <div class="campo">
          <label for="email">Correo</label>
          <input
            id="email"
            type="email"
            formControlName="email"
            autocomplete="email"
            [attr.aria-invalid]="invalido('email')"
          />
          @if (invalido('email')) {
            <p class="error">Escribe un correo válido.</p>
          }
        </div>

        <div class="campo">
          <div class="fila-label">
            <label for="password">Contraseña</label>
            <a routerLink="/recuperar">¿Olvidaste tu contraseña?</a>
          </div>
          <input
            id="password"
            type="password"
            formControlName="password"
            autocomplete="current-password"
            [attr.aria-invalid]="invalido('password')"
          />
          @if (invalido('password')) {
            <p class="error">Escribe tu contraseña.</p>
          }
        </div>

        <app-turnstile
          [siteKey]="siteKey"
          [tema]="theme.tema()"
          accion="login"
          (token)="captcha.set($event)"
        />

        @if (error(); as e) {
          <p class="alerta" role="alert">{{ e }}</p>
        }

        <button class="btn btn-primary btn-ancho" type="submit" [disabled]="cargando()">
          {{ cargando() ? 'Entrando…' : 'Iniciar sesión' }}
        </button>

        <p class="separador">o</p>

        <button
          class="btn btn-google btn-ancho"
          type="button"
          (click)="google()"
          [disabled]="cargando()"
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.7 17.6 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"
            />
            <path
              fill="#FBBC05"
              d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.4 0-11.7-4.2-13.6-10l-7.8 6C6.6 42.6 14.6 48 24 48z"
            />
          </svg>
          Continuar con Google
        </button>

        <p class="pie-form">¿No tienes cuenta? <a routerLink="/registro">Regístrate</a></p>
      </form>
    </app-auth-layout>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  protected readonly theme = inject(ThemeService);
  protected readonly siteKey = environment.turnstileSiteKey;

  protected readonly captcha = signal<string | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly widget = viewChild(Turnstile);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected invalido(c: 'email' | 'password') {
    const ctrl = this.form.controls[c];
    return ctrl.invalid && ctrl.touched;
  }

  protected async entrar() {
    this.error.set(null);
    if (this.form.invalid) return this.form.markAllAsTouched();
    const token = this.captcha();
    if (!token) return this.error.set('Marca "No soy un robot" antes de continuar.');

    this.cargando.set(true);
    const { email, password } = this.form.getRawValue();
    const error = await this.auth.iniciarSesion(email.trim(), password, token);
    this.cargando.set(false);

    if (error) {
      this.error.set(mensajeError(error));
      this.widget()?.reiniciar(); // el token de Turnstile es de un solo uso
      return;
    }
    const volver = this.ruta.snapshot.queryParamMap.get('volver');
    await this.router.navigateByUrl(volver?.startsWith('/panel') ? volver : '/panel');
  }

  protected async google() {
    this.error.set(null);
    this.cargando.set(true);
    const error = await this.auth.continuarConGoogle();
    if (error) {
      this.cargando.set(false);
      this.error.set(mensajeError(error));
    }
  }
}
