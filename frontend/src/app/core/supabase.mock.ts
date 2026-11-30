import { vi } from 'vitest';

/** Supabase falso para tests: sin red, cada método es un espía configurable. */
export function crearSupabaseFalso(sesionInicial: unknown = null) {
  let oyente: ((evento: string, sesion: unknown) => void) | null = null;
  return {
    auth: {
      onAuthStateChange: vi.fn((cb: (evento: string, sesion: unknown) => void) => {
        oyente = cb;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
      getSession: vi.fn(async () => ({ data: { session: sesionInicial } })),
      signInWithPassword: vi.fn(async (_args: unknown) => ({ error: null })),
      signUp: vi.fn(async (_args: unknown) => ({ error: null })),
      signInWithOAuth: vi.fn(async (_args: unknown) => ({ error: null })),
      resetPasswordForEmail: vi.fn(async (_email: string, _opts: unknown) => ({ error: null })),
      updateUser: vi.fn(async (_args: unknown) => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    rpc: vi.fn(async (_fn: string): Promise<{ data: unknown; error: unknown }> => ({
      data: true,
      error: null,
    })),
    /** Simula un evento de Supabase (SIGNED_IN, PASSWORD_RECOVERY, SIGNED_OUT…). */
    emitir: (evento: string, sesion: unknown) => oyente?.(evento, sesion),
  };
}
