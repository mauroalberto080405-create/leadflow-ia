import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AuthLayout } from './auth-layout';

/** Usuario con sesión pero cuyo correo aún no está aprobado en miembros_equipo. */
@Component({
  selector: 'app-sin-acceso',
  imports: [AuthLayout],
  styleUrl: './formulario.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout titulo="Acceso pendiente">
      <div class="exito" role="status">
        <strong>Tu cuenta está activa</strong>
        Pero <b>{{ email() }}</b> aún no tiene acceso al panel. Pide a un administrador que te
        agregue al equipo.
      </div>
      <p class="pie-form">
        <button class="btn btn-ghost" type="button" (click)="salir()">Cerrar sesión</button>
      </p>
    </app-auth-layout>
  `,
})
export class SinAcceso {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly email = computed(() => this.auth.usuario()?.email ?? '');

  protected async salir() {
    await this.auth.cerrarSesion();
    await this.router.navigateByUrl('/login');
  }
}
