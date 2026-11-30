import { InjectionToken } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

/**
 * Cliente único de Supabase, inyectable (y reemplazable por un mock en los tests).
 * Usa la publishable key: es pública por diseño; lo que protege los datos son las políticas RLS.
 */
export const SUPABASE = new InjectionToken<SupabaseClient>('SUPABASE', {
  providedIn: 'root',
  factory: () =>
    createClient(environment.supabaseUrl, environment.supabasePublishableKey, {
      auth: {
        flowType: 'pkce', // los enlaces de correo y Google vuelven con ?code=…, no con tokens en la URL
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }),
});
