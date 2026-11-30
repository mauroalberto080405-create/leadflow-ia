// Solo valores PÚBLICOS por diseño (la seguridad la dan RLS y la verificación en n8n).
// Nunca pongas aquí la secret key de Supabase, el secreto de Turnstile ni la API key de Gemini.
export const environment = {
  production: true,
  supabaseUrl: 'https://jznisuhrujvtnfvxwzug.supabase.co',
  supabasePublishableKey: 'sb_publishable_ZXvocagFNv8ZgnTVBF9cGQ_mnOtnUsH',
  turnstileSiteKey: '0x4AAAAAAGY33nM3X-Io4ikV',
  // El workflow de deploy reemplaza este marcador por la URL pública de n8n (túnel) si está configurada.
  leadWebhookUrl: '__LEAD_WEBHOOK_URL__',
};
