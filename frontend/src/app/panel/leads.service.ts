import { Injectable, inject } from '@angular/core';
import { SUPABASE } from '../core/supabase.client';

export type Temperatura = 'caliente' | 'tibio' | 'frio';
export type Estado = 'nuevo' | 'contactado' | 'visita' | 'cerrado' | 'perdido';
export type Origen = 'landing' | 'meta_ads' | 'whatsapp';

export interface Lead {
  id: string;
  creado_en: string;
  nombre: string;
  email: string;
  telefono: string | null;
  presupuesto: string | null;
  mensaje: string | null;
  origen: Origen;
  temperatura: Temperatura | null;
  puntaje: number | null;
  motivo_ia: string | null;
  respuesta_ia: string | null;
  estado: Estado;
}

export interface CambioEstado {
  id: number;
  estado: Estado;
  cambiado_por: string | null;
  cambiado_en: string;
}

export interface Filtros {
  busqueda: string;
  temperatura: Temperatura | '';
  origen: Origen | '';
  estado: Estado | '';
  desde: string; // yyyy-mm-dd
  hasta: string; // yyyy-mm-dd
}

export const FILTROS_VACIOS: Filtros = {
  busqueda: '',
  temperatura: '',
  origen: '',
  estado: '',
  desde: '',
  hasta: '',
};

export const ESTADOS: Estado[] = ['nuevo', 'contactado', 'visita', 'cerrado', 'perdido'];
export const ETIQUETA_ORIGEN: Record<Origen, string> = {
  landing: 'Landing',
  meta_ads: 'Meta Ads',
  whatsapp: 'WhatsApp',
};
export const ETIQUETA_ESTADO: Record<Estado, string> = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  visita: 'Visita',
  cerrado: 'Cerrado',
  perdido: 'Perdido',
};

/** Acceso a la tabla leads. Todo pasa por RLS: solo funciona si el usuario es miembro del equipo. */
@Injectable({ providedIn: 'root' })
export class LeadsService {
  private readonly supabase = inject(SUPABASE);

  async listar(
    f: Filtros,
    pagina: number,
    porPagina: number,
  ): Promise<{ leads: Lead[]; total: number }> {
    let q = this.supabase
      .from('leads')
      .select('*', { count: 'exact' })
      .order('creado_en', { ascending: false });

    if (f.temperatura) q = q.eq('temperatura', f.temperatura);
    if (f.origen) q = q.eq('origen', f.origen);
    if (f.estado) q = q.eq('estado', f.estado);
    if (f.desde) q = q.gte('creado_en', `${f.desde}T00:00:00-05:00`); // horario de Lima
    if (f.hasta) q = q.lte('creado_en', `${f.hasta}T23:59:59-05:00`);
    const texto = f.busqueda.trim().replace(/[%,()]/g, ''); // evita romper la sintaxis del filtro "or"
    if (texto) q = q.or(`nombre.ilike.%${texto}%,email.ilike.%${texto}%`);

    const desde = (pagina - 1) * porPagina;
    const { data, count, error } = await q.range(desde, desde + porPagina - 1);
    if (error) throw error;
    return { leads: (data ?? []) as Lead[], total: count ?? 0 };
  }

  async obtener(id: string): Promise<Lead | null> {
    const { data, error } = await this.supabase
      .from('leads')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data as Lead | null;
  }

  async historial(id: string): Promise<CambioEstado[]> {
    const { data, error } = await this.supabase
      .from('historial_estados')
      .select('id, estado, cambiado_por, cambiado_en')
      .eq('lead_id', id)
      .order('cambiado_en', { ascending: true });
    if (error) throw error;
    return (data ?? []) as CambioEstado[];
  }

  /** Solo se envía la columna estado (la BD no permite tocar otras). El trigger registra el historial. */
  async cambiarEstado(id: string, estado: Estado): Promise<void> {
    const { error } = await this.supabase.from('leads').update({ estado }).eq('id', id);
    if (error) throw error;
  }

  /** Datos mínimos para el dashboard (campos pequeños; la agregación se hace en el navegador). */
  async paraDashboard(): Promise<Pick<Lead, 'creado_en' | 'temperatura' | 'origen' | 'estado'>[]> {
    const { data, error } = await this.supabase
      .from('leads')
      .select('creado_en, temperatura, origen, estado')
      .order('creado_en', { ascending: true })
      .limit(5000);
    if (error) throw error;
    return data ?? [];
  }
}
