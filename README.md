# HelpDesk TQ — Sistema de Gestión de Incidencias IT

Sistema interno de gestión de incidencias y KPIs del departamento IT para TQ Joyería (18 tiendas).

## Stack tecnológico

- **Frontend:** Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **Backend / DB:** Supabase (Auth, PostgreSQL, Edge Functions, Storage)
- **Deploy:** Vercel
- **Email:** Resend
- **Integración:** Monday.com API v2 (GraphQL)
- **Charts:** Recharts
- **PDF:** jsPDF

---

## Funcionalidades

### Panel de Tienda
- Dashboard con incidencias activas y estadísticas
- Crear nueva incidencia con adjuntos (hasta 3 archivos, imagen/PDF)
- Ver historial de comentarios de cada ticket
- Recibe email cuando su ticket es resuelto

### Panel de Administrador IT
- **Incidencias:** Vista completa con filtros por tienda, categoría, prioridad, estado y fechas (URL persistente)
- **Gestión de categorías:** Añadir/eliminar categorías personalizadas
- **Proyectos Monday.com:** Sincronización en tiempo real, creación de ítems sin salir de la app
- **Encuestas:** Configuración, envío manual y cron automático mensual con Resend
- **Dashboard KPIs:** Recharts, generación de informe PDF mensual
- **Usuarios:** Crear tiendas/usuarios con magic link automático

---

## Setup

### 1. Clonar e instalar dependencias

```bash
git clone <repo-url>
cd helpdesk
npm install
```

### 2. Variables de entorno

Crea el archivo `.env.local` en la raíz del proyecto:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=HelpDesk TQ <helpdesk@tudominio.com>
MONDAY_API_TOKEN=eyJ...
```

### 3. Configurar Supabase

#### 3.1 Crear proyecto en Supabase
1. Ve a [supabase.com](https://supabase.com) y crea un nuevo proyecto
2. Copia la URL y las keys en `.env.local`

#### 3.2 Ejecutar las migraciones SQL
1. En el dashboard de Supabase, ve a **SQL Editor**
2. Copia y ejecuta el contenido de `supabase/migrations/001_initial_schema.sql`

#### 3.3 Crear el usuario administrador
1. Ve a **Authentication > Users** en Supabase
2. Haz clic en "Add user" e introduce el email del admin IT
3. Ejecuta en SQL Editor:
```sql
INSERT INTO public.user_profiles (user_id, role, full_name)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'admin@tudominio.com'),
  'admin',
  'Administrador IT'
);

UPDATE public.app_config
SET value = 'admin@tudominio.com'
WHERE key = 'admin_email';
```

#### 3.4 Configurar Auth (Magic Links)
1. Ve a **Authentication > URL Configuration**
2. Site URL: `https://tudominio.vercel.app`
3. Redirect URLs: `https://tudominio.vercel.app/auth/callback`

### 4. Configurar Resend

1. Crea cuenta en [resend.com](https://resend.com)
2. Verifica tu dominio de email
3. Crea una API key y añádela a `.env.local`

### 5. Configurar Monday.com

1. Obtén tu API token en Monday.com → Avatar → Admin → API
2. Añade el token a `MONDAY_API_TOKEN`
3. En el panel admin → Proyectos → "Configurar Board" → introduce el Board ID

### 6. Desplegar Edge Function de encuestas

```bash
npm install -g supabase
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase secrets set RESEND_API_KEY=re_...
supabase secrets set RESEND_FROM_EMAIL="HelpDesk TQ <helpdesk@tudominio.com>"
supabase functions deploy send-surveys
```

Configura el cron en Supabase Dashboard → Edge Functions → send-surveys → Schedule: `0 9 * * *`

### 7. Desplegar en Vercel

Conecta el repositorio en [vercel.com](https://vercel.com) y añade las variables de entorno en Settings → Environment Variables.

---

## Crear el Google Form de encuestas

Sigue las instrucciones en **[GOOGLE_FORM_TEMPLATE.md](./GOOGLE_FORM_TEMPLATE.md)**.

---

## Estructura del proyecto

```
/app
  /admin          → Rutas protegidas para admin
    /dashboard    → KPIs y PDF
    /tickets      → Gestión de incidencias
    /projects     → Integración Monday.com
    /surveys      → Encuestas
    /users        → Gestión de tiendas
  /store          → Rutas protegidas para tiendas
    /dashboard
    /tickets
  /auth           → Login + callback
  /api            → API Routes
/components
  /ui             → Componentes base
  /tickets        → Componentes de tickets
  /projects       → Monday.com
  /surveys        → Encuestas
  /kpi            → Dashboard KPIs
/lib
  /supabase       → Cliente + tipos
  /monday         → API Monday
  /resend         → Emails
  /pdf            → Informe PDF
/supabase
  /functions      → Edge Function (cron encuestas)
  /migrations     → SQL schema + RLS
```

---

## Roles y acceso

| Rol | Acceso |
|-----|--------|
| `admin` | Panel completo: KPIs, tickets, usuarios, encuestas, Monday |
| `store` | Solo sus propias incidencias |

- Autenticación por magic link (sin contraseña)
- RLS activado: las tiendas solo ven sus tickets
- El admin crea los usuarios de tienda desde el panel

---

## Seguridad

- Row Level Security (RLS) en todas las tablas
- Endpoints de API verifican el rol antes de ejecutar
- Variables sensibles en `.env.local` / Vercel env vars
- Service role key solo en Server Components y API Routes
