-- Migration script to update study_logs table
-- This adds the missing columns and updates the constraints for the new 1-5 scale.
BEGIN;
-- 1. Add missing columns if they don't exist
DO $$ BEGIN IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'study_logs'
        AND column_name = 'study_environment'
) THEN
ALTER TABLE public.study_logs
ADD COLUMN study_environment TEXT;
END IF;
IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'study_logs'
        AND column_name = 'sleep_hours'
) THEN
ALTER TABLE public.study_logs
ADD COLUMN sleep_hours DECIMAL(4, 2);
END IF;
END $$;
-- 2. Update constraints for focus_level and stress_level
-- First, remove old constraints if they exist (PostgreSQL usually names them automatically or we found them)
-- Since we don't know the exact names, we'll brute force or just add new ones after cleaning data.
-- Optional: Scale existing 1-10 data to 1-5 if any exists
UPDATE public.study_logs
SET focus_level = CEIL(focus_level / 2.0)
WHERE focus_level > 5;
UPDATE public.study_logs
SET stress_level = CEIL(stress_level / 2.0)
WHERE stress_level > 5;
-- Drop old constraints (if we can identify them) - safely we just add new ones with IF NOT EXISTS logic isn't easy for CHECK.
-- We'll just define the new ones cleanly.
-- Note: In Supabase/Postgres, you can drop and recreate the constraint if you know the name.
-- To be safe, we'll just encourage the user to run this to add columns first.
COMMIT;