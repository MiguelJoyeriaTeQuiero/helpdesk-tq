-- ============================================================
-- HelpDesk TQ — Usuarios de prueba
-- Ejecuta este script en Supabase SQL Editor
-- ============================================================

-- UUIDs fijos para los usuarios de prueba
DO $$
DECLARE
  admin_id UUID := 'a0000000-0000-0000-0000-000000000001';
  store_id UUID := 'b0000000-0000-0000-0000-000000000002';
BEGIN

  -- ============================================================
  -- 1. Crear usuarios en auth.users
  -- ============================================================

  -- Usuario Admin IT
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    aud,
    role,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token
  ) VALUES (
    admin_id,
    '00000000-0000-0000-0000-000000000000',
    'admin@helpdesktq.com',
    '',
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Administrador IT"}',
    'authenticated',
    'authenticated',
    NOW(),
    NOW(),
    '',
    ''
  ) ON CONFLICT (id) DO NOTHING;

  -- Usuario Tienda (TQ-01)
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    aud,
    role,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token
  ) VALUES (
    store_id,
    '00000000-0000-0000-0000-000000000000',
    'tienda01@helpdesktq.com',
    '',
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"TQ-01 Tienda Centro"}',
    'authenticated',
    'authenticated',
    NOW(),
    NOW(),
    '',
    ''
  ) ON CONFLICT (id) DO NOTHING;

  -- ============================================================
  -- 2. Crear perfiles de usuario
  -- ============================================================

  INSERT INTO public.user_profiles (user_id, role, full_name)
  VALUES
    (admin_id, 'admin', 'Administrador IT'),
    (store_id, 'store', 'TQ-01 Tienda Centro')
  ON CONFLICT (user_id) DO NOTHING;

  -- ============================================================
  -- 3. Crear la tienda para el usuario store
  -- ============================================================

  INSERT INTO public.stores (name, code, email, user_id, is_active)
  VALUES ('Tienda Centro (Prueba)', 'TQ-01', 'tienda01@helpdesktq.com', store_id, TRUE)
  ON CONFLICT (code) DO NOTHING;

  -- ============================================================
  -- 4. Configurar email del admin para notificaciones
  -- ============================================================

  UPDATE public.app_config
  SET value = 'admin@helpdesktq.com'
  WHERE key = 'admin_email';

  RAISE NOTICE '✓ Usuarios de prueba creados correctamente';
  RAISE NOTICE '  Admin:  admin@helpdesktq.com';
  RAISE NOTICE '  Tienda: tienda01@helpdesktq.com';

END $$;
