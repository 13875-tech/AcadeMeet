-- FORCE SCHEMA RELOAD & COLUMN VERIFICATION
-- Run this script to ensure columns exist AND force Supabase to refresh its API cache.
-- 1. Ensure columns exist (Migration)
DO $$ BEGIN IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
        AND table_name = 'study_logs'
        AND column_name = 'study_environment'
) THEN
ALTER TABLE public.study_logs
ADD COLUMN study_environment TEXT;
END IF;
IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
        AND table_name = 'study_logs'
        AND column_name = 'sleep_hours'
) THEN
ALTER TABLE public.study_logs
ADD COLUMN sleep_hours DECIMAL(4, 2);
END IF;
END $$;
-- 2. Force PostgREST to reload the schema cache
-- This is a special command for Supabase/PostgREST
NOTIFY pgrst,
'reload schema';
-- 3. Verify columns (This will show up in the results)
SELECT column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'study_logs'
    AND column_name IN ('study_environment', 'sleep_hours');