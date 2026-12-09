-- DIAGNOSTICO DE SEGURIDAD DE TALLERES
-- Solo lectura: no modifica tablas, datos, permisos ni políticas.
-- Ejecutar en Supabase > SQL Editor y copiar los resultados para revisar el esquema real.

-- 1) Tablas públicas y estado de RLS.
SELECT schemaname, tablename, rowsecurity AS rls_activo, forcerowsecurity AS rls_forzado
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2) Políticas RLS existentes (incluye las políticas permisivas para anon).
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;

-- 3) Permisos SQL directos otorgados a anon y authenticated.
SELECT table_schema, table_name, grantee, privilege_type
FROM information_schema.table_privileges
WHERE table_schema IN ('public', 'storage')
  AND grantee IN ('anon', 'authenticated')
ORDER BY table_schema, table_name, grantee, privilege_type;

-- 4) Roles definidos en perfiles y estado de los perfiles actuales.
SELECT t.typname AS tipo, e.enumlabel AS valor
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
JOIN pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = 'public' AND t.typname = 'rol_usuario'
ORDER BY e.enumsortorder;

SELECT id, nombre, email, rol, activo, created_at
FROM public.perfiles
ORDER BY created_at;

-- 5) Columnas relacionadas con taller/empresa y referencias entre tablas.
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (column_name ILIKE '%taller%' OR column_name ILIKE '%empresa%' OR column_name IN ('id','orden_id','cliente_id','producto_id','usuario_id'))
ORDER BY table_name, ordinal_position;

SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS tabla_referenciada,
  ccu.column_name AS columna_referenciada
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name AND tc.constraint_schema = kcu.constraint_schema
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name AND ccu.constraint_schema = tc.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.constraint_schema = 'public'
ORDER BY tc.table_name, kcu.column_name;

-- 6) Funciones con permisos de ejecución para anon/authenticated.
SELECT
  n.nspname AS esquema,
  p.proname AS funcion,
  pg_get_function_identity_arguments(p.oid) AS argumentos,
  p.prosecdef AS security_definer,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_puede_ejecutar,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_puede_ejecutar
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname;

-- 7) Triggers instalados en tablas públicas.
SELECT event_object_table AS tabla, trigger_name, action_timing, event_manipulation, action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;
