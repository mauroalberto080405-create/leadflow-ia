import { FormControl, FormGroup } from '@angular/forms';
import { coinciden, passwordFuerte, reglasPassword } from './validadores';

describe('passwordFuerte', () => {
  it.each(['Clave1234', 'Valle2026x'])('acepta %s', (v) => {
    expect(passwordFuerte(new FormControl(v, { nonNullable: true }))).toBeNull();
  });

  it.each(['corta1A', 'sinmayuscula1', 'SINMINUSCULA1', 'SinNumeros'])('rechaza %s', (v) => {
    expect(passwordFuerte(new FormControl(v, { nonNullable: true }))).not.toBeNull();
  });

  it('indica qué reglas cumple', () => {
    expect(reglasPassword('abc')).toEqual({
      largo: false,
      minuscula: true,
      mayuscula: false,
      numero: false,
    });
  });
});

describe('coinciden', () => {
  it('marca error solo si ambas contraseñas existen y son distintas', () => {
    const g = new FormGroup(
      { a: new FormControl('Clave1234'), b: new FormControl('Clave1235') },
      { validators: coinciden('a', 'b') },
    );
    expect(g.hasError('noCoinciden')).toBe(true);
    g.controls.b.setValue('Clave1234');
    expect(g.hasError('noCoinciden')).toBe(false);
  });
});
