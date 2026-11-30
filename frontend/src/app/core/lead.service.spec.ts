import { normalizarTelefono, origenDesdeUtm } from './lead.service';

describe('normalizarTelefono', () => {
  it.each([
    ['987654321', '+51987654321'],
    ['987 654 321', '+51987654321'],
    ['+51 987-654-321', '+51987654321'],
    ['51987654321', '+51987654321'],
  ])('acepta %s', (entrada, esperado) => {
    expect(normalizarTelefono(entrada)).toBe(esperado);
  });

  it.each(['12345', '887654321', '98765432', '+1 987654321', 'abc'])('rechaza %s', (entrada) => {
    expect(normalizarTelefono(entrada)).toBeNull();
  });
});

describe('origenDesdeUtm', () => {
  it('mapea campañas de Meta y WhatsApp', () => {
    expect(origenDesdeUtm('facebook')).toBe('meta_ads');
    expect(origenDesdeUtm('IG')).toBe('meta_ads');
    expect(origenDesdeUtm('whatsapp')).toBe('whatsapp');
  });

  it('usa "landing" por defecto', () => {
    expect(origenDesdeUtm(null)).toBe('landing');
    expect(origenDesdeUtm('google')).toBe('landing');
  });
});
