-- ============================================================================
-- Tapy Store - Product Media Storage Bucket & Reservation Expiry Cron
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-media',
  'product-media',
  true,
  5242880, -- 5 MB max per image
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

DROP POLICY IF EXISTS "Public read product media" ON storage.objects;
CREATE POLICY "Public read product media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-media');

DROP POLICY IF EXISTS "Authenticated users upload own media" ON storage.objects;
CREATE POLICY "Authenticated users upload own media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Authenticated users delete own media" ON storage.objects;
CREATE POLICY "Authenticated users delete own media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::TEXT
      OR public.is_admin()
    )
  );

-- Optional automatic reservation expiry every 15 minutes via pg_cron
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'tapy-expire-stock-reservations') THEN
    PERFORM cron.unschedule('tapy-expire-stock-reservations');
  END IF;
  PERFORM cron.schedule(
    'tapy-expire-stock-reservations',
    '*/15 * * * *',
    'SELECT public.release_expired_reservations();'
  );
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not enabled on this tier; invoke expire-reservations Edge Function instead.';
END $$;
