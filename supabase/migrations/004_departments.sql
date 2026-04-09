-- ============================================================
-- HelpDesk TQ — Migración v2: Departamentos multi-área
-- ============================================================

-- 1. Tabla departments
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  monday_board_ids TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Insertar los 7 departamentos (IT con sus tableros actuales)
INSERT INTO public.departments (slug, name, monday_board_ids) VALUES
  ('it',               'IT',               ARRAY['5093632304', '5093307823']),
  ('marketing',        'Marketing',        '{}'),
  ('logistica',        'Logística',        '{}'),
  ('producto',         'Producto',         '{}'),
  ('contabilidad',     'Contabilidad',     '{}'),
  ('manager-regional', 'Manager Regional', '{}'),
  ('people-culture',   'People & Culture', '{}')
ON CONFLICT (slug) DO NOTHING;

-- 3. Actualizar constraint de roles en user_profiles
ALTER TABLE public.user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_role_check;
ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_role_check
  CHECK (role IN ('superadmin', 'dept_admin', 'store', 'admin'));

-- 4. Migrar admin existente → superadmin
UPDATE public.user_profiles SET role = 'superadmin' WHERE role = 'admin';

-- 5. Añadir department_id a user_profiles (responsable del dpto para dept_admin)
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL;

-- 6. Añadir department_id a tickets
ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL;

-- 7. Migrar tickets existentes → departamento IT
UPDATE public.tickets
  SET department_id = (SELECT id FROM public.departments WHERE slug = 'it')
  WHERE department_id IS NULL;

-- 8. Añadir department_id a ticket_categories
ALTER TABLE public.ticket_categories
  DROP CONSTRAINT IF EXISTS ticket_categories_name_key;
ALTER TABLE public.ticket_categories
  ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id) ON DELETE CASCADE;

-- 9. Migrar categorías existentes → departamento IT
UPDATE public.ticket_categories
  SET department_id = (SELECT id FROM public.departments WHERE slug = 'it')
  WHERE department_id IS NULL;

-- 10. Nueva unique constraint en (name, department_id)
ALTER TABLE public.ticket_categories
  DROP CONSTRAINT IF EXISTS ticket_categories_name_dept_key;
ALTER TABLE public.ticket_categories
  ADD CONSTRAINT ticket_categories_name_dept_key UNIQUE (name, department_id);

-- 11. RLS en departments
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "departments_select_all" ON public.departments
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "departments_manage_superadmin" ON public.departments
  FOR ALL USING (get_user_role() IN ('superadmin', 'admin'));

-- 12. Helper: department_id del usuario actual
CREATE OR REPLACE FUNCTION get_user_department_id()
RETURNS UUID AS $$
  SELECT department_id FROM public.user_profiles
  WHERE user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 13. Actualizar políticas tickets para dept_admin
DROP POLICY IF EXISTS "tickets_select_admin" ON public.tickets;
CREATE POLICY "tickets_select_admin" ON public.tickets
  FOR SELECT USING (get_user_role() IN ('admin', 'superadmin'));

CREATE POLICY "tickets_select_dept_admin" ON public.tickets
  FOR SELECT USING (
    get_user_role() = 'dept_admin' AND
    department_id = get_user_department_id()
  );

DROP POLICY IF EXISTS "tickets_insert_admin" ON public.tickets;
CREATE POLICY "tickets_insert_admin" ON public.tickets
  FOR INSERT WITH CHECK (get_user_role() IN ('admin', 'superadmin'));

CREATE POLICY "tickets_insert_dept_admin" ON public.tickets
  FOR INSERT WITH CHECK (get_user_role() = 'dept_admin');

DROP POLICY IF EXISTS "tickets_update_admin" ON public.tickets;
CREATE POLICY "tickets_update_admin" ON public.tickets
  FOR UPDATE USING (get_user_role() IN ('admin', 'superadmin'));

CREATE POLICY "tickets_update_dept_admin" ON public.tickets
  FOR UPDATE USING (
    get_user_role() = 'dept_admin' AND
    department_id = get_user_department_id()
  );

-- 14. Políticas comments para dept_admin
DROP POLICY IF EXISTS "comments_select_admin" ON public.ticket_comments;
CREATE POLICY "comments_select_admin" ON public.ticket_comments
  FOR SELECT USING (get_user_role() IN ('admin', 'superadmin'));

CREATE POLICY "comments_select_dept_admin" ON public.ticket_comments
  FOR SELECT USING (
    get_user_role() = 'dept_admin' AND
    ticket_id IN (
      SELECT id FROM public.tickets
      WHERE department_id = get_user_department_id()
    )
  );

DROP POLICY IF EXISTS "comments_insert_admin" ON public.ticket_comments;
CREATE POLICY "comments_insert_admin" ON public.ticket_comments
  FOR INSERT WITH CHECK (get_user_role() IN ('admin', 'superadmin'));

CREATE POLICY "comments_insert_dept_admin" ON public.ticket_comments
  FOR INSERT WITH CHECK (
    get_user_role() = 'dept_admin' AND
    ticket_id IN (
      SELECT id FROM public.tickets
      WHERE department_id = get_user_department_id()
    )
  );

-- 15. Actualizar el resto de políticas para reconocer superadmin
DROP POLICY IF EXISTS "user_profiles_select_own" ON public.user_profiles;
CREATE POLICY "user_profiles_select_own" ON public.user_profiles
  FOR SELECT USING (user_id = auth.uid() OR get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "user_profiles_insert_admin" ON public.user_profiles;
CREATE POLICY "user_profiles_insert_admin" ON public.user_profiles
  FOR INSERT WITH CHECK (get_user_role() IN ('admin', 'superadmin') OR auth.uid() = user_id);

DROP POLICY IF EXISTS "user_profiles_update_admin" ON public.user_profiles;
CREATE POLICY "user_profiles_update_admin" ON public.user_profiles
  FOR UPDATE USING (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "stores_insert_admin" ON public.stores;
CREATE POLICY "stores_insert_admin" ON public.stores
  FOR INSERT WITH CHECK (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "stores_update_admin" ON public.stores;
CREATE POLICY "stores_update_admin" ON public.stores
  FOR UPDATE USING (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "stores_delete_admin" ON public.stores;
CREATE POLICY "stores_delete_admin" ON public.stores
  FOR DELETE USING (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "categories_insert_admin" ON public.ticket_categories;
CREATE POLICY "categories_insert_admin" ON public.ticket_categories
  FOR INSERT WITH CHECK (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "categories_delete_admin" ON public.ticket_categories;
CREATE POLICY "categories_delete_admin" ON public.ticket_categories
  FOR DELETE USING (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "projects_select_admin" ON public.projects;
CREATE POLICY "projects_select_admin" ON public.projects
  FOR SELECT USING (get_user_role() IN ('admin', 'superadmin', 'dept_admin'));

DROP POLICY IF EXISTS "projects_insert_admin" ON public.projects;
CREATE POLICY "projects_insert_admin" ON public.projects
  FOR INSERT WITH CHECK (get_user_role() IN ('admin', 'superadmin', 'dept_admin'));

DROP POLICY IF EXISTS "projects_update_admin" ON public.projects;
CREATE POLICY "projects_update_admin" ON public.projects
  FOR UPDATE USING (get_user_role() IN ('admin', 'superadmin', 'dept_admin'));

DROP POLICY IF EXISTS "projects_delete_admin" ON public.projects;
CREATE POLICY "projects_delete_admin" ON public.projects
  FOR DELETE USING (get_user_role() IN ('admin', 'superadmin', 'dept_admin'));

DROP POLICY IF EXISTS "survey_sends_admin" ON public.survey_sends;
CREATE POLICY "survey_sends_admin" ON public.survey_sends
  FOR ALL USING (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "survey_responses_admin" ON public.survey_responses;
CREATE POLICY "survey_responses_admin" ON public.survey_responses
  FOR ALL USING (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "app_config_select_admin" ON public.app_config;
CREATE POLICY "app_config_select_admin" ON public.app_config
  FOR SELECT USING (get_user_role() IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "app_config_update_admin" ON public.app_config;
CREATE POLICY "app_config_update_admin" ON public.app_config
  FOR UPDATE USING (get_user_role() IN ('admin', 'superadmin'));
