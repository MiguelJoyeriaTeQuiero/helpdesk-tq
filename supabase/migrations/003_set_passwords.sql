-- Establece contraseñas para los usuarios existentes
-- Requiere la extensión pgcrypto (disponible por defecto en Supabase)

-- Admin: miguelrodriguez@joyeriatequiero.com → contraseña: Admin1234!
UPDATE auth.users
SET
  encrypted_password = crypt('Admin1234!', gen_salt('bf')),
  updated_at = now()
WHERE email = 'miguelrodriguez@joyeriatequiero.com';

-- Usuario tienda de prueba (si existe): tienda01@helpdesktq.com → Tienda1234!
UPDATE auth.users
SET
  encrypted_password = crypt('Tienda1234!', gen_salt('bf')),
  updated_at = now()
WHERE email = 'tienda01@helpdesktq.com';
