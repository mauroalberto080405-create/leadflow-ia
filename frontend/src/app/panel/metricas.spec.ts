import { calcularMetricas, diaLima } from './metricas';

const AHORA = new Date('2026-11-29T20:00:00-05:00');

type T = 'caliente' | 'tibio' | 'frio' | null;
type O = 'landing' | 'meta_ads' | 'whatsapp';
type E = 'nuevo' | 'contactado' | 'visita' | 'cerrado' | 'perdido';
const lead = (creado_en: string, temperatura: T, origen: O, estado: E) => ({
  creado_en,
  temperatura,
  origen,
  estado,
});

describe('diaLima', () => {
  it('usa el día de Lima, no el UTC', () => {
    // 02:00 UTC del 30 = 21:00 del 29 en Lima
    expect(diaLima('2026-11-30T02:00:00Z')).toBe('2026-11-29');
  });
});

describe('calcularMetricas', () => {
  const leads = [
    lead('2026-11-29T10:00:00-05:00', 'caliente', 'meta_ads', 'cerrado'),
    lead('2026-11-29T11:00:00-05:00', 'tibio', 'landing', 'nuevo'),
    lead('2026-11-28T09:00:00-05:00', 'frio', 'whatsapp', 'perdido'),
    lead('2026-11-20T09:00:00-05:00', null, 'landing', 'nuevo'),
    lead('2026-10-01T09:00:00-05:00', 'caliente', 'landing', 'contactado'), // fuera de los 14 días
  ];
  const m = calcularMetricas(leads, AHORA);

  it('cuenta totales, leads de hoy y calientes', () => {
    expect(m.total).toBe(5);
    expect(m.hoy).toBe(2);
    expect(m.calientes).toBe(2);
    expect(m.porcentajeCalientes).toBe(40);
  });

  it('calcula la tasa de conversión como cerrados / total', () => {
    expect(m.tasaConversion).toBe(20);
  });

  it('arma la serie de 14 días terminando hoy, con ceros donde no hubo leads', () => {
    expect(m.porDia).toHaveLength(14);
    expect(m.porDia.at(-1)).toEqual({ dia: '2026-11-29', cantidad: 2 });
    expect(m.porDia.at(-2)).toEqual({ dia: '2026-11-28', cantidad: 1 });
    expect(m.porDia.find((d) => d.dia === '2026-11-25')?.cantidad).toBe(0);
  });

  it('agrupa por temperatura (ignora sin clasificar), origen y estado', () => {
    expect(m.porTemperatura).toEqual({ caliente: 2, tibio: 1, frio: 1 });
    expect(m.porOrigen).toEqual({ landing: 3, meta_ads: 1, whatsapp: 1 });
    expect(m.porEstado.nuevo).toBe(2);
  });

  it('sin leads no divide entre cero', () => {
    const vacio = calcularMetricas([], AHORA);
    expect(vacio.tasaConversion).toBe(0);
    expect(vacio.porcentajeCalientes).toBe(0);
  });
});
