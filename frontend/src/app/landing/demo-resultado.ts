import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import type { NuevoLead } from '../core/lead.service';
import { simularLead } from './simulacion';

const ORIGEN = { landing: 'Landing', meta_ads: 'Meta Ads', whatsapp: 'WhatsApp' } as const;
const TEMPERATURA = { caliente: 'Caliente', tibio: 'Tibio', frio: 'Frío' } as const;

/** Demo pública: muestra lo que haría la automatización con el mensaje, sin enviar ni guardar nada. */
@Component({
  selector: 'app-demo-resultado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 #titulo tabindex="-1">Así se atendería tu mensaje</h3>
    <p class="aviso">
      Es una simulación: no se envió ni se guardó nada. Aquí clasifican unas reglas sencillas; en el
      sistema real lo hace Gemini.
    </p>

    <section>
      <h4>Clasificación</h4>
      <p class="nivel">
        <strong [class]="sim().temperatura">{{ temperatura[sim().temperatura] }}</strong>
        <span>{{ sim().puntaje }} de 100</span>
      </p>
      <div class="barra">
        <div [class]="sim().temperatura" [style.width.%]="sim().puntaje"></div>
      </div>
      <p>{{ sim().motivo }}</p>
    </section>

    <section>
      <h4>Correo que recibirías</h4>
      <div class="correo">
        <p class="correo-cabecera">Para: {{ lead().email }}</p>
        <p class="correo-texto">{{ sim().respuesta }}</p>
      </div>
    </section>

    <section>
      <h4>Aviso al vendedor</h4>
      @if (sim().temperatura === 'caliente') {
        <div class="telegram">
          <strong>Lead caliente ({{ sim().puntaje }}/100)</strong>
          <span>{{ lead().nombre }}</span>
          <span>{{ lead().telefono }}</span>
          <span>Presupuesto: {{ lead().presupuesto }}</span>
          <span>Origen: {{ origen[lead().origen] }}</span>
        </div>
        <p>Llegaría por Telegram al momento.</p>
      } @else {
        <p>
          Telegram solo avisa de los leads calientes. Este quedaría en el panel y en Google Sheets.
        </p>
      }
    </section>

    <button type="button" class="btn btn-primary" (click)="volver.emit()">
      Probar con otro mensaje
    </button>
  `,
  styles: `
    :host {
      display: grid;
      gap: 24px;
    }
    h3 {
      font-size: 26px;
      margin: 0;
      outline: none; scroll-margin-top: 110px;
    }
    h4 {
      font: 600 15px/1.4 var(--font-body);
      margin: 0 0 8px;
    }
    p {
      margin: 0;
    }
    section > p:last-child {
      color: var(--muted);
      margin-top: 8px;
    }
    .aviso {
      color: var(--muted);
      margin-top: -14px;
    }
    .nivel {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .nivel strong {
      font-size: 20px;
      background: none;
    }
    strong.caliente {
      color: var(--rojo);
    }
    strong.tibio {
      color: var(--dorado-texto);
    }
    strong.frio {
      color: var(--azul);
    }
    .barra {
      height: 8px;
      border-radius: 8px;
      background: var(--bg-alt);
      overflow: hidden;
      margin-top: 8px;
    }
    .barra div {
      height: 100%;
      border-radius: 8px;
    }
    div.caliente {
      background: #d9482f;
    }
    div.tibio {
      background: var(--dorado);
    }
    div.frio {
      background: #3b82c4;
    }
    .correo {
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .correo-cabecera {
      padding: 10px 16px;
      background: var(--bg-alt);
      font-size: 14px;
      color: var(--muted);
      overflow-wrap: anywhere;
    }
    .correo-texto {
      padding: 16px;
      white-space: pre-line;
    }
    .telegram {
      display: grid;
      gap: 2px;
      padding: 14px 16px;
      border-radius: 14px 14px 14px 4px;
      background: var(--verde-100);
      max-width: 340px;
      overflow-wrap: anywhere;
    }
  `,
})
export class DemoResultado {
  readonly lead = input.required<NuevoLead>();
  readonly volver = output<void>();
  protected readonly sim = computed(() => simularLead(this.lead()));
  protected readonly origen = ORIGEN;
  protected readonly temperatura = TEMPERATURA;
  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('titulo');

  constructor() {
    // El formulario desaparece: lleva el foco y la vista al resultado.
    afterNextRender(() => {
      const el = this.titulo().nativeElement;
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'start' });
    });
  }
}
