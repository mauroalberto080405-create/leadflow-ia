import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-gracias',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="gracias">
      <div class="tarjeta">
        <span class="check" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
        <h1>¡Gracias{{ nombre ? ', ' + nombre : '' }}!</h1>
        <p>Recibimos tu mensaje. En unos minutos te llegará un correo con la respuesta de nuestro equipo.</p>
        <p class="nota">¿No lo ves? Revisa tu carpeta de spam o promociones.</p>
        <a class="btn btn-primary" routerLink="/">Volver al inicio</a>
      </div>
    </main>
  `,
  styles: `
    .gracias {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px 16px;
      background: radial-gradient(circle at 30% 20%, var(--verde-100), var(--bg) 60%);
    }
    .tarjeta {
      max-width: 520px;
      text-align: center;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 48px 32px;
      animation: entrar 0.6s ease both;
    }
    .check {
      display: inline-grid;
      place-items: center;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: var(--verde-600);
      margin-bottom: 20px;
    }
    .check svg { width: 36px; height: 36px; fill: none; stroke: #fff; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
    h1 { font-size: clamp(28px, 5vw, 36px); color: var(--text); }
    p { color: var(--muted); margin: 0 0 12px; }
    .nota { font-size: 14px; margin-bottom: 28px; }
    @keyframes entrar { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .tarjeta { animation: none; } }
  `,
})
export class Gracias {
  // El nombre llega por el estado de navegación desde la landing (no se guarda en la URL).
  protected readonly nombre: string | null =
    typeof history !== 'undefined' && typeof history.state?.nombre === 'string' ? history.state.nombre : null;
}
