import type { NuevoLead } from '../core/lead.service';
import type { Temperatura } from '../panel/leads.service';

/** Lo que el flujo real (n8n + Gemini) produciría, calculado aquí con reglas simples. */
export interface Simulacion {
  temperatura: Temperatura;
  puntaje: number;
  motivo: string;
  respuesta: string;
}

type LeadDemo = Pick<NuevoLead, 'nombre' | 'presupuesto' | 'mensaje'>;

const sinTildes = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/**
 * Imita los criterios del prompt de n8n para la demo pública, donde n8n no está conectado.
 * No es IA: son reglas por palabras, y la interfaz lo dice.
 */
export function simularLead(lead: LeadDemo): Simulacion {
  const texto = sinTildes(lead.mensaje);
  const visita = /visit|recorr|conocer el lote|\bguia\b/.test(texto);
  const pago = /financ|cuota|credito|separar|reservar/.test(texto);
  const llamada = /llam/.test(texto);
  const ajeno = /seguidores|vendo |ofrezco|publicidad para/.test(texto);
  const intencion = visita || pago || llamada;
  const presupuestoAlto = lead.presupuesto === '60k-100k' || lead.presupuesto === '>100k';
  const nombre = lead.nombre.trim().split(/\s+/)[0];
  const cierre = '\n\nEquipo Altos del Valle';

  if (!texto.trim() || ajeno) {
    return {
      temperatura: 'frio',
      puntaje: ajeno ? 5 : 20,
      motivo: ajeno
        ? 'El mensaje no trata sobre la compra de un lote.'
        : 'No escribió ningún mensaje, así que no se conoce su intención.',
      respuesta: `Hola, ${nombre}:\n\nGracias por escribirnos. Si te interesa un lote campestre, cuéntanos qué buscas y con gusto te orientamos.${cierre}`,
    };
  }

  const siguiente = visita
    ? 'Un asesor te contactará para coordinar el día y la hora de tu visita.'
    : pago
      ? 'Un asesor te llamará para explicarte las opciones de pago según tu presupuesto.'
      : llamada
        ? 'Un asesor te llamará para conversar sobre lo que buscas.'
        : 'Un asesor resolverá tu consulta y te contará más sobre los lotes.';
  const respuesta = `Hola, ${nombre}:\n\nGracias por tu interés en Altos del Valle. ${siguiente}${cierre}`;

  if (intencion && presupuestoAlto) {
    return {
      temperatura: 'caliente',
      puntaje: 90,
      motivo: 'Tiene presupuesto alto y pide un siguiente paso concreto.',
      respuesta,
    };
  }
  return {
    temperatura: 'tibio',
    puntaje: intencion ? 62 : 50,
    motivo: intencion
      ? 'Pide un siguiente paso concreto, aunque con un presupuesto menor.'
      : 'Muestra interés, pero su consulta es general.',
    respuesta,
  };
}
