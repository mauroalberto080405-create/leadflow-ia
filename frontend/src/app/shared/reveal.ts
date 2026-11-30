import { Directive, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';

/** Añade la clase .visible cuando el elemento entra en pantalla (animación suave al hacer scroll). */
@Directive({
  selector: '[appReveal]',
  host: { class: 'reveal' },
})
export class Reveal implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      if (!('IntersectionObserver' in window)) {
        this.el.nativeElement.classList.add('visible');
        return;
      }
      this.observer = new IntersectionObserver(
        ([entrada]) => {
          if (entrada.isIntersecting) {
            this.el.nativeElement.classList.add('visible');
            this.observer?.disconnect();
          }
        },
        { threshold: 0.15 },
      );
      this.observer.observe(this.el.nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
