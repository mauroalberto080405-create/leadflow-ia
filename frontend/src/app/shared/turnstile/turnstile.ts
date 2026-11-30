import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  input,
  output,
  viewChild,
} from '@angular/core';

interface TurnstileApi {
  render(el: HTMLElement, opciones: Record<string, unknown>): string;
  reset(id?: string): void;
  remove(id?: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let cargaScript: Promise<TurnstileApi> | null = null;

/** Carga el script de Cloudflare una sola vez, aunque haya varios widgets. */
function cargarTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  cargaScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile no disponible'));
    script.onerror = () => {
      cargaScript = null;
      reject(new Error('No se pudo cargar Turnstile'));
    };
    document.head.appendChild(script);
  });
  return cargaScript;
}

/**
 * Widget "No soy un robot" de Cloudflare Turnstile.
 * Emite el token cuando el usuario pasa la verificación y null cuando expira o falla.
 * El token NO prueba nada por sí solo: el servidor (n8n / Supabase) debe verificarlo.
 */
@Component({
  selector: 'app-turnstile',
  template: `<div #contenedor class="turnstile"></div>`,
  styles: `
    .turnstile {
      min-height: 65px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Turnstile implements OnDestroy {
  readonly siteKey = input.required<string>();
  readonly tema = input<'light' | 'dark' | 'auto'>('auto');
  readonly accion = input<string>('lead');
  readonly token = output<string | null>();

  private readonly contenedor = viewChild.required<ElementRef<HTMLElement>>('contenedor');
  private widgetId: string | null = null;
  private api: TurnstileApi | null = null;

  constructor() {
    afterNextRender(() => {
      cargarTurnstile()
        .then((api) => {
          this.api = api;
          this.widgetId = api.render(this.contenedor().nativeElement, {
            sitekey: this.siteKey(),
            theme: this.tema(),
            action: this.accion(),
            language: 'es',
            size: 'flexible', // ocupa el ancho disponible (mínimo 300 px)
            callback: (t: string) => this.token.emit(t),
            'expired-callback': () => this.token.emit(null),
            'error-callback': () => this.token.emit(null),
          });
        })
        .catch(() => this.token.emit(null));
    });
  }

  /** Los tokens son de un solo uso: hay que pedir uno nuevo tras cada envío fallido. */
  reiniciar(): void {
    if (this.api && this.widgetId) this.api.reset(this.widgetId);
    this.token.emit(null);
  }

  ngOnDestroy(): void {
    if (this.api && this.widgetId) this.api.remove(this.widgetId);
  }
}
