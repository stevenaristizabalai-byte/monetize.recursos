# Monetize Resources — contexto del proyecto

Panel privado para crear **guías interactivas (lead magnets)** que se entregan por ManyChat / WhatsApp / Instagram.
Cada recurso tiene una **palabra clave** única (la de ManyChat) y una página pública `/<slug>`.
Lema: *Aprende. Construye. Automatiza. Monetiza.* Todo el texto de la app y la comunicación con el dueño es **en español**.

## Dónde vive cada cosa

| Pieza | Dónde |
|---|---|
| Código | GitHub `stevenaristizabalai-byte/monetize.recursos`, rama `main` |
| Web (producción) | https://monetize-resources.vercel.app (panel en `/admin`, login en `/login`) |
| Hosting | Vercel, proyecto `monetize-resources` (equipo skoly-team). **Conectado a GitHub: cada push a `main` despliega a producción solo.** |
| Base de datos | Supabase, proyecto `monetize.recursos` (ref `eyxavehxiwrzschkrvbo`): Postgres + Auth + Storage |
| Diseño | Artifact de Claude "Monetize Resources" (tipo Design): pantallas Main, Editor, ResourceRow |

Variables en Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_EMAIL`, `ADMIN_NAME`, `SITE_URL`.
No hay secretos en el repo (es público): nunca subas `.env*` ni claves.

En las sesiones cloud de Claude, `api.vercel.com` y `api.supabase.com` ya están autenticados por el proxy
(se pueden usar con `curl` sin token). SQL en Supabase:
`curl -s -X POST https://api.supabase.com/v1/projects/eyxavehxiwrzschkrvbo/database/query -H 'Content-Type: application/json' -d '{"query":"..."}'`

## Stack

Next.js 16 (App Router, Turbopack) + React 19 + TypeScript · Supabase (`@supabase/ssr`) · Zod 4 · Vitest.
Estilos: `src/app/globals.css`, portados 1:1 del diseño; respetarlo al pixel.

## Comandos

```bash
npm ci            # instalar
npm run dev       # local en :3000; sin variables de Supabase usa modo local (.data/), login admin@monetize.local / monetize
npm test          # Vitest (validaciones, esquema, sesión)
npm run lint      # tsc --noEmit
npm run build
node scripts/e2e.cjs   # E2E con Playwright contra E2E_URL (por defecto http://localhost:3100)
```

Antes de hacer push: `npm test` y `npm run lint` deben pasar (el push despliega a producción).

## Estructura

- `src/app/[slug]/` página pública del recurso (ISR, se regenera al guardar; `noindex`)
- `src/app/admin/` panel: lista, `nuevo/`, `[id]/` y `actions.ts` (server actions)
- `src/app/login/`, `src/app/auth/nueva-clave/` autenticación
- `src/components/editor/` formulario + vista previa móvil; `components/guide/` vista de la guía (compartida por preview y pública)
- `src/lib/resource.ts` tipos, valores por defecto y validaciones (keyword MAYÚSCULAS `^[A-Z0-9_-]{1,40}$`, slug)
- `src/lib/schema.ts` validación Zod en servidor · `src/lib/repo/` acceso a datos (Supabase o local)
- `src/proxy.ts` protección de rutas (capa 1 de 3: proxy, servidor, RLS)
- `supabase/migrations/0001_init.sql` tablas `resources`, `app_admins`, función `is_admin()`, RLS y bucket de Storage

## Seguridad

Un solo administrador (`ADMIN_EMAIL`, también en `app_admins`); registro público desactivado en Supabase Auth.
Enlaces públicos solo `http(s)`. Cualquier cambio de esquema va como nueva migración en `supabase/migrations/`.

## Historial

- 2026-12-11: el código solo existía en un deploy de Vercel por CLI; se recuperó desde ese deploy,
  se subió a este repo y se conectó Vercel a GitHub.
