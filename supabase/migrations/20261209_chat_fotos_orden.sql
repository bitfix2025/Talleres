-- Adjuntos de imagen para el chat privado de cada orden.
ALTER TABLE public.mensajes_orden
  ADD COLUMN IF NOT EXISTS adjuntos text[] NOT NULL DEFAULT '{}';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('ordenes-reparacion', 'ordenes-reparacion', false, 10485760,
        ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif'])
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 10485760,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS ordenes_reparacion_fotos_select ON storage.objects;
CREATE POLICY ordenes_reparacion_fotos_select
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'ordenes-reparacion'
  AND public.puede_ver_chat_orden(((storage.foldername(name))[1])::bigint)
);

DROP POLICY IF EXISTS ordenes_reparacion_fotos_insert ON storage.objects;
CREATE POLICY ordenes_reparacion_fotos_insert
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'ordenes-reparacion'
  AND (storage.foldername(name))[2] = auth.uid()::text
  AND public.puede_ver_chat_orden(((storage.foldername(name))[1])::bigint)
);