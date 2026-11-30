import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';

/** Estructura del panel interno: barra superior con navegación, usuario y salir. */
@Component({
  selector: 'app-panel-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <div class="contenedor barra-fila">
        <a routerLink="/panel" class="logo"
          ><img src="favicon.svg" alt="" width="28" height="28" /> <span>LeadFlow</span></a
        >
        <nav aria-label="Panel">
          <a
            routerLink="/panel"
            routerLinkActive="activo"
            [routerLinkActiveOptions]="{ exact: true }"
            >Dashboard</a
          >
          <a routerLink="/panel/leads" routerLinkActive="activo">Leads</a>
        </nav>
        <div class="usuario">
          <span class="email" [title]="email()">{{ email() }}</span>
          <button
            type="button"
            class="icono-btn"
            (click)="theme.alternar()"
            [attr.aria-label]="
              theme.tema() === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'
            "
          >
            {{ theme.tema() === 'dark' ? '☀' : '☾' }}
          </button>
          <button type="button" class="btn btn-ghost salir" (click)="salir()">Salir</button>
        </div>
      </div>
    </header>
    <main class="contenedor contenido">
      <router-outlet />
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      background: var(--bg);
    }
    .contenedor {
      max-width: 1200px;
      margin: 0 auto;
      padding-inline: 20px;
    }
    .barra {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
    }
    .barra-fila {
      display: flex;
      align-items: center;
      gap: 28px;
      height: 64px;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-title);
      font-weight: 700;
      font-size: 19px;
      color: var(--text);
      text-decoration: none;
    }
    nav {
      display: flex;
      gap: 4px;
    }
    nav a {
      padding: 8px 14px;
      border-radius: 8px;
      color: var(--muted);
      text-decoration: none;
      font-weight: 500;
    }
    nav a:hover {
      color: var(--text);
      background: var(--bg-alt);
    }
    nav a.activo {
      color: var(--accent);
      background: var(--verde-100);
    }
    .usuario {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .email {
      font-size: 14px;
      color: var(--muted);
      max-width: 220px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .icono-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      cursor: pointer;
    }
    .salir {
      padding: 8px 16px;
      color: var(--text);
      border-color: var(--border);
    }
    .contenido {
      padding-block: 32px 64px;
    }
    @media (max-width: 720px) {
      .barra-fila {
        gap: 12px;
      }
      .logo span,
      .email {
        display: none;
      }
      nav a {
        padding: 8px 10px;
      }
    }
  `,
})
export class PanelLayout {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly theme = inject(ThemeService);
  protected readonly email = computed(() => this.auth.usuario()?.email ?? '');

  protected async salir() {
    await this.auth.cerrarSesion();
    await this.router.navigateByUrl('/login');
  }
}
