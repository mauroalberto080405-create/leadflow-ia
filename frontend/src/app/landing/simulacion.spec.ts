import { simularLead } from './simulacion';

describe('simularLead', () => {
  it('presupuesto alto + visita = caliente', () => {
    const r = simularLead({
      nombre: 'Lucía Ramos',
      presupuesto: '>100k',
      mensaje: 'Quiero visitar el Lote Mirador',
    });
    expect(r.temperatura).toBe('caliente');
    expect(r.respuesta).toContain('Hola, Lucía:');
    expect(r.respuesta).toContain('visita');
  });

  it('la misma intención con presupuesto bajo queda en tibio (y reconoce tildes)', () => {
    for (const mensaje of ['Deseo una guia', 'Deseo una guía'])
      expect(simularLead({ nombre: 'Ana', presupuesto: '<30k', mensaje }).temperatura).toBe(
        'tibio',
      );
  });

  it('una pregunta general con presupuesto alto no es caliente', () => {
    expect(
      simularLead({ nombre: 'Ana', presupuesto: '>100k', mensaje: '¿Tienen agua y luz?' })
        .temperatura,
    ).toBe('tibio');
  });

  it.each(['', '   ', 'Vendo seguidores de Instagram'])('"%s" = frío', (mensaje) => {
    expect(simularLead({ nombre: 'Ana', presupuesto: '>100k', mensaje }).temperatura).toBe('frio');
  });
});
