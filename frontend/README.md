# LeadFlow IA · Frontend (Angular 22)

Landing pública "Altos del Valle" + (próximamente) panel interno.

```bash
npm install
npm start          # ng serve --poll 2000 (OneDrive no avisa cambios sin polling)
npm test -- --watch=false
npm run build
```

- `src/environments/` solo contiene valores **públicos** (URL de Supabase, publishable key, site key de Turnstile, URL del webhook).
- Estructura: `core/` (servicios), `shared/` (Turnstile, animación), `landing/` (landing y `/gracias`).
