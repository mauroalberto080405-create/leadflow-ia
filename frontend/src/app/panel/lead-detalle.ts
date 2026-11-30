import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ESTADOS, ETIQUETA_ESTADO, ETIQUETA_ORIGEN, Estado, LeadsService } from './leads.service';

@Component({
  selector: 'app-lead-detalle',
  imports: [RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lead-detalle.html',
  styleUrl: './lead-detalle.css',
})
export class LeadDetalle {
  private readonly servicio = inject(LeadsService);
  private readonly auth = inject(AuthService);

  /** Llega desde la URL /panel/leads/:id (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly estados = ESTADOS;
  protected readonly etiquetaEstado = ETIQUETA_ESTADO;
  protected readonly etiquetaOrigen = ETIQUETA_ORIGEN;

  protected readonly lead = resource({
    params: () => this.id(),
    loader: ({ params }) => this.servicio.obtener(params),
  });
  protected readonly historial = resource({
    params: () => this.id(),
    loader: ({ params }) => this.servicio.historial(params),
  });

  protected readonly estadoElegido = signal<Estado | null>(null);
  protected readonly guardando = signal(false);
  protected readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  protected readonly estadoActual = computed(() => this.lead.value()?.estado ?? null);
  protected readonly hayCambio = computed(() => {
    const elegido = this.estadoElegido();
    return elegido !== null && elegido !== this.estadoActual();
  });
  protected readonly whatsapp = computed(() => {
    const tel = this.lead.value()?.telefono;
    return tel ? `https://wa.me/${tel.replace(/\D/g, '')}` : null;
  });

  protected quien(cambiadoPor: string | null): string {
    if (!cambiadoPor) return 'Sistema (n8n)';
    return cambiadoPor === this.auth.usuario()?.id ? 'Tú' : 'Otro miembro del equipo';
  }

  protected async guardarEstado() {
    const estado = this.estadoElegido();
    if (!estado || !this.hayCambio()) return;
    this.guardando.set(true);
    this.mensaje.set(null);
    try {
      await this.servicio.cambiarEstado(this.id(), estado);
      this.lead.reload();
      this.historial.reload(); // el trigger de la BD ya registró el cambio
      this.estadoElegido.set(null);
      this.mensaje.set({ tipo: 'ok', texto: `Estado actualizado a "${ETIQUETA_ESTADO[estado]}".` });
    } catch {
      this.mensaje.set({
        tipo: 'error',
        texto: 'No se pudo actualizar el estado. Inténtalo de nuevo.',
      });
    } finally {
      this.guardando.set(false);
    }
  }
}
