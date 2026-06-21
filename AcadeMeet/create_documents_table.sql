-- 1. Create Storage Bucket (Run this in SQL Editor)
-- Note: You can also create this manually in the Supabase Dashboard under 'Storage'
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', true) ON CONFLICT (id) DO NOTHING;
-- Allow public access to the bucket
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Insert" ON storage.objects;
CREATE POLICY "Public Access" ON storage.objects FOR
SELECT USING (bucket_id = 'documents');
CREATE POLICY "Authenticated Insert" ON storage.objects FOR
INSERT WITH CHECK (
        bucket_id = 'documents'
        AND auth.role() = 'authenticated'
    );
-- 2. Create Project Documents Table
CREATE TABLE IF NOT EXISTS public.project_documents (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT,
    file_size INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
-- Enable RLS
ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;
-- Create Policies
DROP POLICY IF EXISTS "Allow public read access" ON public.project_documents;
DROP POLICY IF EXISTS "Allow student insert access" ON public.project_documents;
DROP POLICY IF EXISTS "Allow student delete access" ON public.project_documents;
CREATE POLICY "Allow public read access" ON public.project_documents FOR
SELECT USING (true);
CREATE POLICY "Allow student insert access" ON public.project_documents FOR
INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Allow student delete access" ON public.project_documents FOR DELETE USING (auth.uid() = student_id);