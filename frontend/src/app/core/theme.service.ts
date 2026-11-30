import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type Tema = 'light' | 'dark';

const CLAVE = 'leadflow-tema';

/** Modo claro/oscuro: respeta la preferencia del sistema y recuerda la elección del usuario. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  readonly tema = signal<Tema>(this.temaInicial());

  constructor() {
    effect(() => {
      const tema = this.tema();
      this.document.documentElement.dataset['theme'] = tema;
      try {
        localStorage.setItem(CLAVE, tema);
      } catch {
        /* modo privado o almacenamiento bloqueado: no pasa nada */
      }
    });
  }

  alternar(): void {
    this.tema.update((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  private temaInicial(): Tema {
    try {
      const guardado = localStorage.getItem(CLAVE);
      if (guardado === 'light' || guardado === 'dark') return guardado;
    } catch {
      /* ignorar */
    }
    const prefiereOscuro = this.document.defaultView?.matchMedia?.(
      '(prefers-color-scheme: dark)',
    ).matches;
    return prefiereOscuro ? 'dark' : 'light';
  }
}
