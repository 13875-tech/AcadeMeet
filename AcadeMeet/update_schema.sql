-- Create Projects Table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  repo_link TEXT,
  status TEXT DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  milestones JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add supervisor_id if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'supervisor_id') THEN
        ALTER TABLE public.projects ADD COLUMN supervisor_id UUID REFERENCES public.users(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'semester') THEN
        ALTER TABLE public.projects ADD COLUMN semester TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'members') THEN
        ALTER TABLE public.projects ADD COLUMN members JSONB DEFAULT '[]'::jsonb;
    END IF;
END $$;

-- Update status check constraint to include 'pending'
DO $$
BEGIN
    ALTER TABLE public.projects DROP CONSTRAINT IF EXISTS projects_status_check;
    ALTER TABLE public.projects ADD CONSTRAINT projects_status_check CHECK (status IN ('pending', 'on-track', 'at-risk', 'delayed'));
END $$;

-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflict
DROP POLICY IF EXISTS "Allow public read access" ON public.projects;
DROP POLICY IF EXISTS "Allow public insert access" ON public.projects;
DROP POLICY IF EXISTS "Allow public update access" ON public.projects;

-- Create Policies
CREATE POLICY "Allow public read access" ON public.projects FOR SELECT USING (true);
CREATE POLICY "Allow public insert access" ON public.projects FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.projects FOR UPDATE USING (true);
