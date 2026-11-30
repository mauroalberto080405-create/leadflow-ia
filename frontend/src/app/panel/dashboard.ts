import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AuthService } from '../core/auth.service';

/** Dashboard del panel (las métricas y gráficos llegan en la Fase 5). */
@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Hola, {{ nombre() }}</h1>
    <p class="sub">Iniciaste sesión correctamente. Aquí verás las métricas de los leads.</p>
  `,
  styles: `
    h1 { font-size: clamp(26px, 4vw, 34px); color: var(--text); }
    .sub { color: var(--muted); }
  `,
})
export class Dashboard {
  private readonly auth = inject(AuthService);
  protected readonly nombre = computed(() => {
    const u = this.auth.usuario();
    const nombre = (u?.user_metadata?.['nombre'] ?? u?.user_metadata?.['full_name'] ?? '') as string;
    return nombre.split(' ')[0] || u?.email?.split('@')[0] || 'equipo';
  });
}
