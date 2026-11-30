import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService, mensajeError } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { Turnstile } from '../shared/turnstile/turnstile';
import { AuthLayout } from './auth-layout';

@Component({
  selector: 'app-recuperar',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout, Turnstile],
  styleUrl: './formulario.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout
      titulo="Recuperar contraseña"
      subtitulo="Te enviaremos un enlace para crear una nueva."
    >
      @if (enviado()) {
        <!-- Mismo mensaje exista o no la cuenta: así nadie puede averiguar qué correos están registrados -->
        <div class="exito" role="status">
          <strong>Revisa tu correo</strong>
          Si existe una cuenta con <b>{{ form.controls.email.value }}</b>, recibirás un enlace en
          unos minutos. Ábrelo en este mismo navegador.
        </div>
        <p class="pie-form"><a routerLink="/login">Volver a iniciar sesión</a></p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <div class="campo">
            <label for="email">Correo</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              autocomplete="email"
              [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched"
            />
            @if (form.controls.email.invalid && form.controls.email.touched) {
              <p class="error">Escribe un correo válido.</p>
            }
          </div>
          <app-turnstile
            [siteKey]="siteKey"
            [tema]="theme.tema()"
            accion="recuperar"
            (token)="captcha.set($event)"
          />
          @if (error(); as e) {
            <p class="alerta" role="alert">{{ e }}</p>
          }
          <button class="btn btn-primary btn-ancho" type="submit" [disabled]="cargando()">
            {{ cargando() ? 'Enviando…' : 'Enviar enlace' }}
          </button>
          <p class="pie-form"><a routerLink="/login">Volver a iniciar sesión</a></p>
        </form>
      }
    </app-auth-layout>
  `,
})
export class Recuperar {
  private readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly siteKey = environment.turnstileSiteKey;

  protected readonly captcha = signal<string | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly enviado = signal(false);
  private readonly widget = viewChild(Turnstile);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected async enviar() {
    this.error.set(null);
    if (this.form.invalid) return this.form.markAllAsTouched();
    const token = this.captcha();
    if (!token) return this.error.set('Marca "No soy un robot" antes de continuar.');

    this.cargando.set(true);
    const error = await this.auth.recuperarPassword(
      this.form.getRawValue().email.trim().toLowerCase(),
      token,
    );
    this.cargando.set(false);

    // Solo mostramos errores que no revelan nada (captcha, límite de envíos); el resto se trata como éxito.
    if (
      error &&
      ['captcha_failed', 'over_email_send_rate_limit', 'over_request_rate_limit'].includes(
        error.code ?? '',
      )
    ) {
      this.error.set(mensajeError(error));
      this.widget()?.reiniciar();
      return;
    }
    this.enviado.set(true);
  }
}
