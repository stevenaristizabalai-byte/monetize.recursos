# Monetize Resources

Panel para crear **guías interactivas** (lead magnets) y compartirlas por ManyChat, WhatsApp o Instagram.
Cada recurso tiene una **palabra clave** única (la que usas en ManyChat) y un **enlace público** `/<slug>` que se ve como una página móvil.

> Aprende. Construye. Automatiza. Monetiza.

## Qué incluye

- **Login** de un solo administrador (sin registro público).
- **Mis recursos**: tabla con búsqueda (nombre, palabra clave o enlace), Ver, Editar, Copiar enlace y Eliminar con confirmación.
- **Crear / Editar**: formulario en tarjetas colapsables y **vista previa móvil en vivo**.
  - Palabra clave en MAYÚSCULAS, sin espacios ni acentos, con validación de unicidad.
  - Enlace (slug) generado desde el título, con aviso de "Enlace disponible" y sugerencia si ya existe.
  - Video, Lo que aprenderás, Checklist, Módulos con prompts y notas, Conclusión, Ayuda, Cierre con WhatsApp y Comunidad, botón de la barra superior y firma.
  - Interruptores por sección, subida de imágenes, aviso de cambios sin guardar y atajo `Ctrl/Cmd + S`.
- **Página pública** `/<slug>`: header de cristal que flota, se oculta al bajar y reaparece al subir; progreso de módulos y checklist guardado en el navegador del visitante; botón para copiar prompts (funciona también en los navegadores internos de Instagram/ManyChat).

## Stack

Next.js 16 (App Router) + React 19 + TypeScript · Supabase (Postgres + Auth + Storage) · despliegue en Vercel.

Los estilos son el sistema visual del diseño portado 1:1 a CSS (`src/app/globals.css`) para respetar el diseño al pixel.

## Empezar en local (sin configurar nada)

```bash
npm install
npm run dev
```

Abre http://localhost:3000 y entra con `admin@monetize.local` / `monetize`.
Sin Supabase, la app usa el **modo local**: guarda los datos en `.data/` e incluye el recurso de ejemplo "Claude Code desde cero".

## Producción con Supabase + Vercel

1. Crea un proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor**, ejecuta `supabase/migrations/0001_init.sql`. Al final, agrega tu correo como administrador:
   ```sql
   insert into public.app_admins (email) values ('tucorreo@dominio.com');
   ```
3. En **Authentication → Users**, crea tu usuario con correo y contraseña. En **Authentication → Providers → Email**, desactiva "Allow new users to sign up".
4. En Vercel, importa el proyecto y define las variables (ver `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `ADMIN_EMAIL` (el mismo de `app_admins`), `ADMIN_NAME`
   - `SITE_URL` (tu dominio, p. ej. `https://recursos.tudominio.com`)
5. Despliega. Copia el enlace de cada recurso y pégalo en tu flujo de ManyChat.

## Seguridad

- El acceso se comprueba en tres capas: el proxy (`src/proxy.ts`), el servidor (layout y cada acción) y las políticas RLS de Postgres.
- Solo `ADMIN_EMAIL` puede iniciar sesión; en la base de datos solo los correos de `app_admins` pueden escribir.
- Los enlaces de la página pública solo aceptan `http(s)` (evita `javascript:`), y los datos se validan con Zod en el servidor.
- Las páginas públicas llevan `noindex`: el recurso se entrega por DM y no aparece en buscadores.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` | Comprobación de tipos |
| `npm test` | Pruebas unitarias (validaciones, esquema, sesión) |
| `node scripts/e2e.cjs` | Prueba de punta a punta con Playwright contra `E2E_URL` (por defecto `http://localhost:3100`) |

## Estructura

```
src/
  app/
    [slug]/          Página pública del recurso (ISR, se regenera al guardar)
    admin/           Panel: Mis recursos, Crear (nuevo/), Editar ([id]/) y acciones del servidor
    login/           Inicio de sesión
    media/[file]/    Imágenes subidas en modo local
  components/
    admin/           Sidebar, tabla y modales
    editor/          Formulario y vista previa
    guide/           Vista de la guía (la misma en vista previa y página pública)
  lib/
    resource.ts      Tipos, valores por defecto y validaciones (palabra clave, slug, enlaces)
    schema.ts        Validación del servidor (Zod)
    repo/            Acceso a datos: Supabase o modo local
supabase/migrations/ Esquema SQL, RLS y bucket de Storage
```
