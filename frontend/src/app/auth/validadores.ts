import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Qué reglas cumple una contraseña (para la lista con ✓ bajo el campo). */
export function reglasPassword(v: string) {
  return {
    largo: v.length >= 8,
    minuscula: /[a-z]/.test(v),
    mayuscula: /[A-Z]/.test(v),
    numero: /\d/.test(v),
  };
}

/** Mismas reglas que Supabase Auth: mín. 8 caracteres, con minúscula, mayúscula y número. */
export function passwordFuerte(control: AbstractControl<string>): ValidationErrors | null {
  const v = control.value ?? '';
  if (!v) return null; // de "obligatorio" se encarga Validators.required
  const cumple = reglasPassword(v);
  return Object.values(cumple).every(Boolean) ? null : { passwordDebil: cumple };
}

/** Valida a nivel de grupo que dos campos coincidan (p. ej. password y confirmar). */
export function coinciden(campo: string, confirmacion: string): ValidatorFn {
  return (grupo) => {
    const a = grupo.get(campo)?.value;
    const b = grupo.get(confirmacion)?.value;
    return a && b && a !== b ? { noCoinciden: true } : null;
  };
}
