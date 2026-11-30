import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export type Presupuesto = '<30k' | '30k-60k' | '60k-100k' | '>100k';
export type Origen = 'landing' | 'meta_ads' | 'whatsapp';

/** Lo que la landing envía al webhook de n8n (que vuelve a validarlo todo). */
export interface NuevoLead {
  nombre: string;
  email: string;
  telefono: string; // +519XXXXXXXX
  presupuesto: Presupuesto;
  mensaje: string;
  origen: Origen;
  turnstileToken: string;
}

/**
 * Normaliza un celular peruano a +519XXXXXXXX.
 * Acepta "987 654 321", "51987654321", "+51 987-654-321"... Devuelve null si no es válido.
 */
export function normalizarTelefono(valor: string): string | null {
  const digitos = valor.replace(/[\s\-().]/g, '').replace(/^\+/, '');
  const local = digitos.startsWith('51') && digitos.length === 11 ? digitos.slice(2) : digitos;
  return /^9\d{8}$/.test(local) ? `+51${local}` : null;
}

/** Traduce ?utm_source=... al origen del lead (para simular campañas de Meta Ads o WhatsApp). */
export function origenDesdeUtm(utmSource: string | null): Origen {
  const s = (utmSource ?? '').toLowerCase();
  if (['meta', 'facebook', 'fb', 'instagram', 'ig'].includes(s)) return 'meta_ads';
  if (['whatsapp', 'wa'].includes(s)) return 'whatsapp';
  return 'landing';
}

export const DEMO_SIN_BACKEND = 'demo-sin-backend';

/** En la demo pública, n8n solo está conectado durante las presentaciones (túnel). */
export const demoConectada = () => !environment.leadWebhookUrl.startsWith('__');

@Injectable({ providedIn: 'root' })
export class LeadService {
  private readonly http = inject(HttpClient);

  enviar(lead: NuevoLead): Promise<{ ok: boolean }> {
    if (!demoConectada()) return Promise.reject(new Error(DEMO_SIN_BACKEND));
    return firstValueFrom(this.http.post<{ ok: boolean }>(environment.leadWebhookUrl, lead));
  }
}
