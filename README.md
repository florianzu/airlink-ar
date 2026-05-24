# AirLink

> Compartí el cielo con AirLink.

Marketplace de vuelos compartidos entre pilotos privados y pasajeros en Argentina. Modelo tipo BlaBlaCar / Wingly aplicado a aviación general.

## Stack

- **Next.js 14** (App Router) + TypeScript
- **Supabase** — Postgres, Auth, Storage, Row Level Security
- **Tailwind CSS** + **shadcn/ui**
- **Google OAuth** vía Supabase
- Deploy target: **Vercel**

## Estado actual

- [x] **Paso 1** — Setup proyecto + Supabase client + login con Google
- [x] **Paso 2** — Schema + RLS + seed
- [x] **Paso 3** — Layout base + onboarding (rol + T&C)
- [x] **Paso 4** — Feed de vuelos
- [x] **Paso 5** — Publicar vuelo
- [x] **Paso 6** — Reserva + simulación de pago
- [x] **Paso 7** — Solicitar vuelo + aceptación por piloto comercial
- [x] **Paso 8** — Alquiler de aeronaves
- [x] **Paso 9** — Ratings + sistema anti-cheaters
- [x] **Paso 10** — Soporte + FAQ

🎉 **MVP completo.**

---

## Cómo correr local

### 1. Instalar dependencias

```bash
npm install
```

### 2. Levantar Supabase

Hay dos caminos. Elegí uno.

#### Opción A — Supabase local (recomendado para desarrollo)

Requiere **Docker** corriendo en tu máquina.

```bash
# Instalar la CLI de Supabase (una sola vez)
brew install supabase/tap/supabase
# o npx supabase si preferís sin instalación global

# Iniciar Supabase local
npx supabase start
```

La salida imprime:

```
API URL:        http://127.0.0.1:54321
Studio URL:     http://127.0.0.1:54323
anon key:       eyJhbGc...
service_role:   eyJhbGc...
```

Copiá esos valores al `.env.local` (ver paso 4).

#### Opción B — Supabase Cloud

1. Creá un proyecto gratuito en [supabase.com/dashboard](https://supabase.com/dashboard).
2. Andá a **Settings → API** y copiá:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` → `SUPABASE_SERVICE_ROLE_KEY`

### 3. Configurar Google OAuth en Supabase

1. Andá a [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. **Create credentials → OAuth client ID → Web application**.
3. En **Authorized redirect URIs** agregá:
   - Local: `http://127.0.0.1:54321/auth/v1/callback`
   - Cloud: `https://<project-id>.supabase.co/auth/v1/callback`
4. Copiá el **Client ID** y **Client Secret**.
5. En tu proyecto Supabase, andá a **Authentication → Providers → Google** y pegá ambos valores. Habilitá el provider.

### 4. Crear `.env.local`

```bash
cp .env.example .env.local
```

Editá `.env.local` con los valores del paso 2.

### 5. Aplicar migraciones y cargar datos demo

Las migraciones del schema (`profiles`, `flights`, RLS, triggers…) viven en `supabase/migrations/`. Los datos demo en `supabase/seed.sql`.

**Con Supabase local** (`supabase start` ya corriendo):

```bash
npm run supabase:reset
```

Esto:
1. Recrea la DB desde cero.
2. Aplica las 2 migraciones en orden.
3. Corre `seed.sql` y carga **3 pilotos, 5 pasajeros, 8 vuelos, 4 aviones, 3 alquileres**.

**Login con datos demo** (solo local): la contraseña de todos los usuarios sembrados es `demo1234`. Probá con:

| Email | Rol | Notas |
|---|---|---|
| `carlos@airlink.demo` | Piloto privado | Cessna 172, 12 ratings |
| `gabriel@airlink.demo` | Piloto **comercial** | El único que puede aceptar `flight_requests` con `requires_commercial=true` |
| `mariana@airlink.demo` | Pasajero | Ya tiene una reserva paga |

Para regenerar los tipos TypeScript desde la DB:

```bash
npm run supabase:types
```

**Con Supabase Cloud**: el flow normal es `supabase link --project-ref <ref>` + `supabase db push`. El seed lo aplicás manualmente desde el SQL Editor del dashboard.

### 6. Arrancar el dev server

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000). Te debería redirigir a `/login`. Hacé click en **"Ingresá con Google"** y completá el flow.

---

## Estructura

```
AirLinkAR/
├── app/                       # Next.js App Router
│   ├── layout.tsx             # Root layout (Inter, es-AR)
│   ├── page.tsx               # Home (placeholder hasta Paso 4)
│   ├── globals.css            # Tailwind + tokens shadcn
│   ├── login/                 # Landing + Google sign-in
│   └── auth/callback/         # OAuth callback handler
├── components/
│   └── ui/                    # shadcn primitives
├── lib/
│   ├── supabase/              # Clients (browser/server/middleware)
│   ├── types/database.ts      # Tipos generados desde Supabase
│   └── utils.ts               # cn() helper
├── supabase/                  # Schema + migraciones (Paso 2)
├── middleware.ts              # Refresh de sesión + gating de rutas
├── .env.example
└── README.md
```

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Dev server en :3000 |
| `npm run build` | Build de producción |
| `npm run type-check` | Chequeo de tipos sin emitir |
| `npm run lint` | ESLint |
| `npm run supabase:start` | Levanta Supabase local |
| `npm run supabase:stop` | Apaga Supabase local |
| `npm run supabase:reset` | Resetea DB y re-aplica migraciones + seed |
| `npm run supabase:types` | Regenera `lib/types/database.ts` |

## Branding

- **Nombre:** AirLink
- **Slogan:** Compartí el cielo con AirLink
- **Color primario:** `#2563EB` (azul aviación)
- **Color oscuro:** `#1E40AF`
- **Tipografía:** Inter

## Voseo

La UI usa voseo rioplatense: *publicá*, *buscá*, *compartí*, *ingresá*. Mantener consistente en strings nuevos.

## Schema

Migraciones en `supabase/migrations/`:

| Archivo | Contenido |
|---|---|
| `20260522120000_initial_schema.sql` | 9 tablas + 6 enums + helper `is_verified_commercial_pilot()` + triggers (perfil auto-creado, contador de asientos, recálculo de ratings, contador de vuelos completados) |
| `20260522120100_rls_policies.sql` | RLS habilitada en todas las tablas, policies comentadas en español. La regla anti-cheaters crítica vive en `flight_requests_accept_by_pilot` |

### Reglas anti-cheaters (baseline)

| Regla | Dónde se aplica |
|---|---|
| Solo pilotos con licencia **comercial verificada** pueden aceptar pedidos con `requires_commercial=true` | RLS `flight_requests_accept_by_pilot` + helper SQL `is_verified_commercial_pilot()` |
| El usuario no puede auto-verificar su licencia | Trigger `protect_pilot_credentials_verified` |
| T&C electrónicos obligatorios | `profiles.terms_accepted_at` (gate en onboarding, Paso 3) |
| Contador "vuelos completados dentro de la app" | `profiles.completed_flights`, bumpeado por trigger cuando `bookings.status='flown'` |
| Rating obligatorio post-vuelo | Paso 9 (UI bloquea siguiente acción) |
| Flag de no-show por parte del piloto | `bookings.status='no_show'` (Paso 9) |

## Verificación manual de pilotos (dev)

El trigger `protect_pilot_credentials_verified` bloquea cualquier intento de auto-verificación desde el cliente. Para verificar un piloto en desarrollo (sin panel admin todavía):

```sql
-- Desde Supabase Studio SQL Editor o psql con service_role:
UPDATE pilot_credentials
SET verified = true, verified_at = now()
WHERE license_number = 'PPA-12345';
```

Los 3 pilotos del seed (`carlos`, `beatriz`, `gabriel`) ya están verificados.

## Próximo paso

MVP funcional terminado. Próximas iteraciones sugeridas (post-MVP):

- **Integración real de pagos** (MercadoPago + webhook) en lugar del `simulatePayment` actual — el TODO ya está documentado en `lib/actions/booking-actions.ts`.
- **Panel admin** para verificar credenciales y resolver tickets de soporte (hoy se hace por SQL).
- **Notificaciones por mail/push** en eventos clave (reserva creada, vuelo aceptado, rating pendiente).
- **Backoffice de tickets** para que soporte pueda responder en la app, no solo por mail.
