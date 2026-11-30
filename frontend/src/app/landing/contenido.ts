// Contenido de la landing de "Altos del Valle" (proyecto 100 % ficticio).
// Fotos libres de Unsplash: se enlazan desde su CDN, como piden sus normas de uso.

export interface Foto {
  id: string;
  alt: string;
  autor: string; // usuario de Unsplash
}

export const unsplash = (id: string, ancho: number) =>
  `https://images.unsplash.com/photo-${id}?w=${ancho}&q=75&auto=format&fit=crop`;

export const HERO: Foto = {
  id: '1605270160644-d52c6515c141',
  alt: 'Vista aérea de un valle verde rodeado de montañas',
  autor: 'timberfoster',
};

export const BENEFICIOS = [
  {
    icono: 'hoja',
    titulo: 'Naturaleza todo el año',
    texto: 'Lotes rodeados de áreas verdes, aire limpio y vistas abiertas al valle.',
  },
  {
    icono: 'regla',
    titulo: 'Lotes desde 1 000 m²',
    texto: 'Espacio para tu casa de campo, un huerto o simplemente desconectarte.',
  },
  {
    icono: 'mano',
    titulo: 'Te acompañamos',
    texto: 'Un asesor resuelve tus dudas y te guía en cada paso de la compra.',
  },
  {
    icono: 'mapa',
    titulo: 'Visitas guiadas',
    texto: 'Agenda una visita y recorre los lotes antes de decidir.',
  },
] as const;

export const LOTES: (Foto & { nombre: string; area: string; texto: string })[] = [
  {
    nombre: 'Lote Mirador',
    area: '1 200 m²',
    texto: 'En la parte alta, con vista completa al valle.',
    id: '1560399426-06832ce23278',
    alt: 'Campo verde de montaña bajo un cielo despejado',
    autor: 'knopka',
  },
  {
    nombre: 'Lote Río',
    area: '1 500 m²',
    texto: 'Cerca del cauce, ideal para quienes buscan frescura.',
    id: '1759670277915-1c36e5b2e2f8',
    alt: 'Río que fluye entre montañas verdes',
    autor: 'olsemaj',
  },
  {
    nombre: 'Lote Pradera',
    area: '1 000 m²',
    texto: 'Terreno plano, listo para construir tu casa de campo.',
    id: '1657283547329-3b57b67716db',
    alt: 'Pequeña casa de madera en medio de un campo',
    autor: 'chris_robert',
  },
  {
    nombre: 'Lote Cumbre',
    area: '1 800 m²',
    texto: 'El más amplio, rodeado de vegetación nativa.',
    id: '1786911863182-4568b3c94f31',
    alt: 'Chalet rústico de madera con balcones en la montaña',
    autor: 'valentin_gerardi',
  },
  {
    nombre: 'Lote Bosque',
    area: '1 300 m²',
    texto: 'Entre árboles, perfecto para una cabaña.',
    id: '1787422447429-837a803ff0f9',
    alt: 'Cabaña de madera en forma de A entre árboles',
    autor: 'walczewski',
  },
  {
    nombre: 'Lote Atardecer',
    area: '1 100 m²',
    texto: 'Orientado al oeste para ver caer el sol cada tarde.',
    id: '1600529319313-1a3a0fa31bd6',
    alt: 'Casa de madera en un campo al atardecer',
    autor: 'un_voyage_en_photographie',
  },
];

export const PREGUNTAS = [
  {
    p: '¿Dónde está Altos del Valle?',
    r: 'Es un proyecto ficticio creado para demostrar LeadFlow IA. En un caso real, aquí iría la ubicación exacta y un mapa.',
  },
  {
    p: '¿Cuánto cuesta un lote?',
    r: 'El precio depende del lote y la forma de pago. Déjanos tus datos y un asesor te llamará para darte la información actualizada.',
  },
  {
    p: '¿Hay financiamiento?',
    r: 'Conversamos las opciones de pago en una llamada personalizada, según tu presupuesto.',
  },
  {
    p: '¿Puedo visitar los lotes?',
    r: 'Sí. Escríbenos por el formulario indicando que quieres una visita y coordinamos día y hora.',
  },
  {
    p: '¿Qué pasa después de enviar el formulario?',
    r: 'Recibirás un correo de confirmación en minutos y, si lo solicitas, un asesor te contactará por teléfono.',
  },
];

export const PRESUPUESTOS = [
  { valor: '<30k', texto: 'Menos de US$ 30 000' },
  { valor: '30k-60k', texto: 'US$ 30 000 – 60 000' },
  { valor: '60k-100k', texto: 'US$ 60 000 – 100 000' },
  { valor: '>100k', texto: 'Más de US$ 100 000' },
] as const;
