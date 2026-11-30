import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../core/theme.service';
import { HERO, unsplash } from '../landing/contenido';

/** Marco común de login / registro / recuperar: foto a la izquierda, formulario (proyectado) a la derecha. */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth">
      <aside class="auth-foto">
        <img [src]="foto" alt="" />
        <div class="auth-foto-velo"></div>
        <div class="auth-foto-texto">
          <p class="etiqueta">LeadFlow IA</p>
          <p class="cita">Cada lead, clasificado y atendido en segundos.</p>
        </div>
      </aside>

      <main class="auth-lado">
        <div class="auth-barra">
          <a routerLink="/" class="logo"
            ><img src="favicon.svg" alt="" width="30" height="30" /> Altos del Valle</a
          >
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
        </div>
        <div class="auth-tarjeta">
          <h1>{{ titulo() }}</h1>
          @if (subtitulo()) {
            <p class="auth-sub">{{ subtitulo() }}</p>
          }
          <ng-content />
        </div>
      </main>
    </div>
  `,
  styles: `
    .auth {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: var(--bg);
    }
    .auth-foto {
      position: relative;
      overflow: hidden;
    }
    .auth-foto img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .auth-foto-velo {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(14, 36, 24, 0.2), rgba(14, 36, 24, 0.85));
    }
    .auth-foto-texto {
      position: absolute;
      left: 48px;
      right: 48px;
      bottom: 48px;
      color: #fff;
    }
    .etiqueta {
      margin: 0 0 8px;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--dorado);
    }
    .cita {
      margin: 0;
      font-family: var(--font-title);
      font-size: clamp(24px, 2.6vw, 34px);
      line-height: 1.25;
    }
    .auth-lado {
      display: flex;
      flex-direction: column;
      padding: 24px;
    }
    .auth-barra {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-title);
      font-weight: 700;
      font-size: 18px;
      color: var(--text);
      text-decoration: none;
    }
    .icono-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
      font-size: 18px;
    }
    .auth-tarjeta {
      width: 100%;
      max-width: 420px;
      margin: auto;
      padding: 32px 0;
    }
    h1 {
      font-size: clamp(28px, 4vw, 34px);
      color: var(--text);
    }
    .auth-sub {
      margin: -4px 0 24px;
      color: var(--muted);
    }
    @media (max-width: 860px) {
      .auth {
        grid-template-columns: 1fr;
      }
      .auth-foto {
        display: none;
      }
      .auth-lado {
        padding: 16px;
      }
    }
  `,
})
export class AuthLayout {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>('');
  protected readonly theme = inject(ThemeService);
  protected readonly foto = unsplash(HERO.id, 1200);
}
