-- Fotos de equipos para el módulo de stock y ventas
ALTER TABLE public.productos
ADD COLUMN IF NOT EXISTS fotos text[] NOT NULL DEFAULT '{}';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('fotos-equipos', 'fotos-equipos', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/heic'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 10485760;

DROP POLICY IF EXISTS "fotos_equipos_anon_select" ON storage.objects;
CREATE POLICY "fotos_equipos_anon_select" ON storage.objects
FOR SELECT TO anon USING (bucket_id = 'fotos-equipos');

DROP POLICY IF EXISTS "fotos_equipos_anon_insert" ON storage.objects;
CREATE POLICY "fotos_equipos_anon_insert" ON storage.objects
FOR INSERT TO anon WITH CHECK (bucket_id = 'fotos-equipos');

DROP POLICY IF EXISTS "fotos_equipos_anon_delete" ON storage.objects;
CREATE POLICY "fotos_equipos_anon_delete" ON storage.objects
FOR DELETE TO anon USING (bucket_id = 'fotos-equipos');

ALTER TABLE public.ventas_equipos ADD COLUMN IF NOT EXISTS fotos text[] NOT NULL DEFAULT '{}';
