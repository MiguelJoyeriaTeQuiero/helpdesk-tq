-- ============================================================
-- HelpDesk TQ — Migración inicial
-- ============================================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLA: user_profiles
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'store')),
  full_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================
-- TABLA: stores
-- ============================================================
CREATE TABLE IF NOT EXISTS public.stores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE, -- TQ-01 a TQ-18
  email TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================
-- TABLA: ticket_categories
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ticket_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  is_default BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Categorías por defecto
INSERT INTO public.ticket_categories (name, is_default) VALUES
  ('Hardware', TRUE),
  ('Software', TRUE),
  ('Red', TRUE),
  ('TPV', TRUE),
  ('Imágenes/Cámaras', TRUE),
  ('Otros', TRUE)
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- TABLA: tickets
-- ============================================================
DO $$ BEGIN
  CREATE TYPE ticket_priority AS ENUM ('critica', 'alta', 'media', 'baja');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ticket_status AS ENUM ('abierta', 'en_progreso', 'resuelta', 'cerrada');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL,
  priority ticket_priority NOT NULL DEFAULT 'media',
  status ticket_status NOT NULL DEFAULT 'abierta',
  attachments TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  resolved_at TIMESTAMPTZ
);

-- Trigger para updated_at automático
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tickets_updated_at
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger para resolved_at cuando status = 'resuelta'
CREATE OR REPLACE FUNCTION set_resolved_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'resuelta' AND OLD.status != 'resuelta' THEN
    NEW.resolved_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tickets_resolved_at
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION set_resolved_at();

-- ============================================================
-- TABLA: ticket_comments
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ticket_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================
-- TABLA: projects
-- ============================================================
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  monday_item_id TEXT,
  monday_board_id TEXT,
  status TEXT NOT NULL DEFAULT 'en_progreso',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TABLA: survey_sends
-- ============================================================
CREATE TABLE IF NOT EXISTS public.survey_sends (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sent_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  google_form_url TEXT NOT NULL,
  recipients TEXT[] NOT NULL DEFAULT '{}'
);

-- ============================================================
-- TABLA: survey_responses
-- ============================================================
CREATE TABLE IF NOT EXISTS public.survey_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  survey_send_id UUID REFERENCES public.survey_sends(id) ON DELETE SET NULL,
  director_name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  comments TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================
-- TABLA: app_config
-- ============================================================
CREATE TABLE IF NOT EXISTS public.app_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Configuraciones por defecto
INSERT INTO public.app_config (key, value) VALUES
  ('monday_board_id', ''),
  ('survey_google_form_url', ''),
  ('survey_send_day', '1'),
  ('survey_director_emails', '[]'),
  ('admin_email', '')
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- ÍNDICES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_tickets_store_id ON public.tickets(store_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON public.tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON public.tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON public.tickets(created_at);
CREATE INDEX IF NOT EXISTS idx_ticket_comments_ticket_id ON public.ticket_comments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_stores_user_id ON public.stores(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_sends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- FUNCIÓN HELPER: obtener rol del usuario actual
-- ============================================================
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.user_profiles
  WHERE user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- POLÍTICAS: user_profiles
-- ============================================================
CREATE POLICY "user_profiles_select_own" ON public.user_profiles
  FOR SELECT USING (user_id = auth.uid() OR get_user_role() = 'admin');

CREATE POLICY "user_profiles_insert_admin" ON public.user_profiles
  FOR INSERT WITH CHECK (get_user_role() = 'admin' OR auth.uid() = user_id);

CREATE POLICY "user_profiles_update_admin" ON public.user_profiles
  FOR UPDATE USING (get_user_role() = 'admin');

-- ============================================================
-- POLÍTICAS: stores
-- ============================================================
CREATE POLICY "stores_select_all_auth" ON public.stores
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "stores_insert_admin" ON public.stores
  FOR INSERT WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "stores_update_admin" ON public.stores
  FOR UPDATE USING (get_user_role() = 'admin');

CREATE POLICY "stores_delete_admin" ON public.stores
  FOR DELETE USING (get_user_role() = 'admin');

-- ============================================================
-- POLÍTICAS: ticket_categories
-- ============================================================
CREATE POLICY "categories_select_all" ON public.ticket_categories
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "categories_insert_admin" ON public.ticket_categories
  FOR INSERT WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "categories_delete_admin" ON public.ticket_categories
  FOR DELETE USING (get_user_role() = 'admin');

-- ============================================================
-- POLÍTICAS: tickets
-- ============================================================
-- Admin: ve todos los tickets
CREATE POLICY "tickets_select_admin" ON public.tickets
  FOR SELECT USING (get_user_role() = 'admin');

-- Store: solo ve sus propios tickets
CREATE POLICY "tickets_select_store" ON public.tickets
  FOR SELECT USING (
    get_user_role() = 'store' AND
    store_id = (
      SELECT id FROM public.stores WHERE user_id = auth.uid() LIMIT 1
    )
  );

-- Store: puede crear tickets para su propia tienda
CREATE POLICY "tickets_insert_store" ON public.tickets
  FOR INSERT WITH CHECK (
    get_user_role() = 'store' AND
    store_id = (
      SELECT id FROM public.stores WHERE user_id = auth.uid() LIMIT 1
    )
  );

-- Admin: puede crear tickets
CREATE POLICY "tickets_insert_admin" ON public.tickets
  FOR INSERT WITH CHECK (get_user_role() = 'admin');

-- Admin: puede actualizar cualquier ticket
CREATE POLICY "tickets_update_admin" ON public.tickets
  FOR UPDATE USING (get_user_role() = 'admin');

-- ============================================================
-- POLÍTICAS: ticket_comments
-- ============================================================
CREATE POLICY "comments_select_admin" ON public.ticket_comments
  FOR SELECT USING (get_user_role() = 'admin');

CREATE POLICY "comments_select_store" ON public.ticket_comments
  FOR SELECT USING (
    get_user_role() = 'store' AND
    ticket_id IN (
      SELECT id FROM public.tickets WHERE store_id = (
        SELECT id FROM public.stores WHERE user_id = auth.uid() LIMIT 1
      )
    )
  );

CREATE POLICY "comments_insert_admin" ON public.ticket_comments
  FOR INSERT WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "comments_insert_store" ON public.ticket_comments
  FOR INSERT WITH CHECK (
    get_user_role() = 'store' AND
    ticket_id IN (
      SELECT id FROM public.tickets WHERE store_id = (
        SELECT id FROM public.stores WHERE user_id = auth.uid() LIMIT 1
      )
    )
  );

-- ============================================================
-- POLÍTICAS: projects
-- ============================================================
CREATE POLICY "projects_select_admin" ON public.projects
  FOR SELECT USING (get_user_role() = 'admin');

CREATE POLICY "projects_insert_admin" ON public.projects
  FOR INSERT WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "projects_update_admin" ON public.projects
  FOR UPDATE USING (get_user_role() = 'admin');

CREATE POLICY "projects_delete_admin" ON public.projects
  FOR DELETE USING (get_user_role() = 'admin');

-- ============================================================
-- POLÍTICAS: survey_sends, survey_responses, app_config
-- ============================================================
CREATE POLICY "survey_sends_admin" ON public.survey_sends
  FOR ALL USING (get_user_role() = 'admin');

CREATE POLICY "survey_responses_admin" ON public.survey_responses
  FOR ALL USING (get_user_role() = 'admin');

CREATE POLICY "app_config_select_admin" ON public.app_config
  FOR SELECT USING (get_user_role() = 'admin');

CREATE POLICY "app_config_update_admin" ON public.app_config
  FOR UPDATE USING (get_user_role() = 'admin');

-- ============================================================
-- STORAGE: bucket para adjuntos de tickets
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('ticket-attachments', 'ticket-attachments', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Políticas de storage
CREATE POLICY "ticket_attachments_upload_store" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'ticket-attachments' AND
    auth.uid() IS NOT NULL
  );

CREATE POLICY "ticket_attachments_select" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'ticket-attachments' AND
    auth.uid() IS NOT NULL
  );
