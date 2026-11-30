import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService, mensajeError } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { Turnstile } from '../shared/turnstile/turnstile';
import { AuthLayout } from './auth-layout';
import { coinciden, passwordFuerte, reglasPassword } from './validadores';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout, Turnstile],
  styleUrl: './formulario.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout titulo="Crear cuenta" subtitulo="Para el equipo comercial de Altos del Valle.">
      @if (enviado()) {
        <div class="exito" role="status">
          <strong>Revisa tu correo</strong>
          Te enviamos un enlace a <b>{{ form.controls.email.value }}</b> para confirmar tu cuenta.
          Después, un administrador debe aprobar tu acceso al panel.
        </div>
        <p class="pie-form"><a routerLink="/login">Volver a iniciar sesión</a></p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="registrar()" novalidate>
          <div class="campo">
            <label for="nombre">Nombre</label>
            <input
              id="nombre"
              formControlName="nombre"
              autocomplete="name"
              [attr.aria-invalid]="invalido('nombre')"
            />
            @if (invalido('nombre')) {
              <p class="error">Escribe tu nombre.</p>
            }
          </div>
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
            <label for="password">Contraseña</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              autocomplete="new-password"
              [attr.aria-invalid]="invalido('password')"
              aria-describedby="reglas"
            />
            <ul id="reglas" class="reglas">
              <li [class.ok]="reglas().largo">8+ caracteres</li>
              <li [class.ok]="reglas().mayuscula">Una mayúscula</li>
              <li [class.ok]="reglas().minuscula">Una minúscula</li>
              <li [class.ok]="reglas().numero">Un número</li>
            </ul>
          </div>
          <div class="campo">
            <label for="confirmar">Repite la contraseña</label>
            <input
              id="confirmar"
              type="password"
              formControlName="confirmar"
              autocomplete="new-password"
              [attr.aria-invalid]="form.hasError('noCoinciden') && form.controls.confirmar.touched"
            />
            @if (form.hasError('noCoinciden') && form.controls.confirmar.touched) {
              <p class="error">Las contraseñas no coinciden.</p>
            }
          </div>

          <app-turnstile
            [siteKey]="siteKey"
            [tema]="theme.tema()"
            accion="registro"
            (token)="captcha.set($event)"
          />
          @if (error(); as e) {
            <p class="alerta" role="alert">{{ e }}</p>
          }

          <button class="btn btn-primary btn-ancho" type="submit" [disabled]="cargando()">
            {{ cargando() ? 'Creando cuenta…' : 'Crear cuenta' }}
          </button>
          <p class="pie-form">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
        </form>
      }
    </app-auth-layout>
  `,
})
export class Registro {
  private readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly siteKey = environment.turnstileSiteKey;

  protected readonly captcha = signal<string | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly enviado = signal(false);
  private readonly widget = viewChild(Turnstile);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, passwordFuerte]],
      confirmar: ['', Validators.required],
    },
    { validators: coinciden('password', 'confirmar') },
  );
  private readonly valorPassword = toSignal(this.form.controls.password.valueChanges, {
    initialValue: '',
  });
  protected readonly reglas = computed(() => reglasPassword(this.valorPassword()));

  protected invalido(c: 'nombre' | 'email' | 'password') {
    const ctrl = this.form.controls[c];
    return ctrl.invalid && ctrl.touched;
  }

  protected async registrar() {
    this.error.set(null);
    if (this.form.invalid) return this.form.markAllAsTouched();
    const token = this.captcha();
    if (!token) return this.error.set('Marca "No soy un robot" antes de continuar.');

    this.cargando.set(true);
    const { nombre, email, password } = this.form.getRawValue();
    const error = await this.auth.registrar(
      nombre.trim(),
      email.trim().toLowerCase(),
      password,
      token,
    );
    this.cargando.set(false);

    if (error) {
      this.error.set(mensajeError(error));
      this.widget()?.reiniciar();
      return;
    }
    this.enviado.set(true);
  }
}
