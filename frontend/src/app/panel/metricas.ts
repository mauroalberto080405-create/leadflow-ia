import { Estado, Lead, Origen, Temperatura } from './leads.service';

type LeadResumen = Pick<Lead, 'creado_en' | 'temperatura' | 'origen' | 'estado'>;

export interface Metricas {
  total: number;
  hoy: number;
  calientes: number;
  porcentajeCalientes: number;
  tasaConversion: number; // cerrados / total, en %
  porDia: { dia: string; cantidad: number }[];
  porTemperatura: Record<Temperatura, number>;
  porOrigen: Record<Origen, number>;
  porEstado: Record<Estado, number>;
}

/** Fecha yyyy-mm-dd en horario de Lima (America/Lima no tiene horario de verano: UTC-5). */
export function diaLima(fecha: Date | string): string {
  const d = new Date(fecha);
  return new Date(d.getTime() - 5 * 3600_000).toISOString().slice(0, 10);
}

const porcentaje = (parte: number, total: number) =>
  total ? Math.round((parte / total) * 1000) / 10 : 0;

/** Calcula todas las métricas del dashboard. Función pura: fácil de probar. */
export function calcularMetricas(leads: LeadResumen[], ahora = new Date(), dias = 14): Metricas {
  const hoy = diaLima(ahora);

  const porDiaMapa = new Map<string, number>();
  for (let i = dias - 1; i >= 0; i--)
    porDiaMapa.set(diaLima(new Date(ahora.getTime() - i * 86_400_000)), 0);

  const porTemperatura: Record<Temperatura, number> = { caliente: 0, tibio: 0, frio: 0 };
  const porOrigen: Record<Origen, number> = { landing: 0, meta_ads: 0, whatsapp: 0 };
  const porEstado: Record<Estado, number> = {
    nuevo: 0,
    contactado: 0,
    visita: 0,
    cerrado: 0,
    perdido: 0,
  };
  let hoyCuenta = 0;

  for (const l of leads) {
    const dia = diaLima(l.creado_en);
    if (dia === hoy) hoyCuenta++;
    if (porDiaMapa.has(dia)) porDiaMapa.set(dia, porDiaMapa.get(dia)! + 1);
    if (l.temperatura) porTemperatura[l.temperatura]++;
    porOrigen[l.origen]++;
    porEstado[l.estado]++;
  }

  return {
    total: leads.length,
    hoy: hoyCuenta,
    calientes: porTemperatura.caliente,
    porcentajeCalientes: porcentaje(porTemperatura.caliente, leads.length),
    tasaConversion: porcentaje(porEstado.cerrado, leads.length),
    porDia: [...porDiaMapa].map(([dia, cantidad]) => ({ dia, cantidad })),
    porTemperatura,
    porOrigen,
    porEstado,
  };
}
