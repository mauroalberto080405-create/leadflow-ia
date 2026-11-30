import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, mensajeError } from '../core/auth.service';
import { AuthLayout } from './auth-layout';
import { coinciden, passwordFuerte, reglasPassword } from './validadores';

/**
 * Se llega desde el enlace del correo de recuperación (/nueva-contrasena?code=…).
 * Supabase canjea el código por una sesión temporal; con ella se puede cambiar la contraseña.
 */
@Component({
  selector: 'app-nueva-contrasena',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  styleUrl: './formulario.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout titulo="Nueva contraseña">
      @switch (estado()) {
        @case ('cargando') {
          <p class="auth-sub">Verificando el enlace…</p>
        }
        @case ('invalido') {
          <p class="alerta" role="alert">El enlace no es válido o ya expiró. Pide uno nuevo.</p>
          <p class="pie-form"><a routerLink="/recuperar">Recuperar contraseña</a></p>
        }
        @case ('listo') {
          <div class="exito" role="status">
            <strong>¡Contraseña actualizada!</strong> Te llevamos al panel…
          </div>
        }
        @default {
          <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
            <div class="campo">
              <label for="password">Nueva contraseña</label>
              <input
                id="password"
                type="password"
                formControlName="password"
                autocomplete="new-password"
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
                [attr.aria-invalid]="
                  form.hasError('noCoinciden') && form.controls.confirmar.touched
                "
              />
              @if (form.hasError('noCoinciden') && form.controls.confirmar.touched) {
                <p class="error">Las contraseñas no coinciden.</p>
              }
            </div>
            @if (error(); as e) {
              <p class="alerta" role="alert">{{ e }}</p>
            }
            <button class="btn btn-primary btn-ancho" type="submit" [disabled]="cargando()">
              {{ cargando() ? 'Guardando…' : 'Guardar contraseña' }}
            </button>
          </form>
        }
      }
    </app-auth-layout>
  `,
})
export class NuevaContrasena {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly estado = signal<'cargando' | 'formulario' | 'invalido' | 'listo'>('cargando');
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      password: ['', [Validators.required, passwordFuerte]],
      confirmar: ['', Validators.required],
    },
    { validators: coinciden('password', 'confirmar') },
  );
  private readonly valorPassword = toSignal(this.form.controls.password.valueChanges, {
    initialValue: '',
  });
  protected readonly reglas = computed(() => reglasPassword(this.valorPassword()));

  constructor() {
    this.auth.listo.then(() =>
      this.estado.set(this.auth.autenticado() ? 'formulario' : 'invalido'),
    );
  }

  protected async guardar() {
    this.error.set(null);
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.cargando.set(true);
    const error = await this.auth.actualizarPassword(this.form.getRawValue().password);
    this.cargando.set(false);
    if (error) return this.error.set(mensajeError(error));
    this.estado.set('listo');
    setTimeout(() => this.router.navigateByUrl('/panel'), 1500);
  }
}
