-- Comprehensive Setup for Study Features
-- This script creates the missing tables and sets up the correct RLS policies.
-- 1. Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- 2. Create Study Logs Table
CREATE TABLE IF NOT EXISTS public.study_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    student_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    hours DECIMAL(4, 2) NOT NULL,
    subject TEXT NOT NULL,
    focus_level INTEGER CHECK (
        focus_level >= 1
        AND focus_level <= 5
    ) NOT NULL,
    stress_level INTEGER CHECK (
        stress_level >= 1
        AND stress_level <= 5
    ) NOT NULL,
    study_environment TEXT,
    -- e.g., 'Home', 'Library', 'Hostel', 'Cafe', 'Other'
    sleep_hours DECIMAL(4, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
-- Migration for existing study_logs table (adds columns if missing)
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
-- 3. Create Study Recommendations Table
CREATE TABLE IF NOT EXISTS public.study_recommendations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    student_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL,
    -- e.g., 'focus', 'stress', 'pattern', 'schedule'
    recommendation TEXT NOT NULL,
    priority TEXT CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
-- 4. Enable RLS
ALTER TABLE public.study_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_recommendations ENABLE ROW LEVEL SECURITY;
-- 5. Drop existing policies to avoid conflicts (if any exist)
DROP POLICY IF EXISTS "Allow users to view their own study logs" ON public.study_logs;
DROP POLICY IF EXISTS "Allow students to insert their own study logs" ON public.study_logs;
DROP POLICY IF EXISTS "Allow users to view their own recommendations" ON public.study_recommendations;
DROP POLICY IF EXISTS "Allow students to insert their own recommendations" ON public.study_recommendations;
-- 6. Create Policies
CREATE POLICY "Allow users to view their own study logs" ON public.study_logs FOR
SELECT USING (auth.uid() = student_id);
CREATE POLICY "Allow students to insert their own study logs" ON public.study_logs FOR
INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Allow users to view their own recommendations" ON public.study_recommendations FOR
SELECT USING (auth.uid() = student_id);
-- This is the critical missing policy that was causing the Groq error to swallow
CREATE POLICY "Allow students to insert their own recommendations" ON public.study_recommendations FOR
INSERT WITH CHECK (auth.uid() = student_id);