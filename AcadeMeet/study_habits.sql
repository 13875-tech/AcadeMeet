-- Create Study Logs Table
CREATE TABLE public.study_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    student_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    hours DECIMAL(4, 2) NOT NULL,
    subject TEXT NOT NULL,
    focus_level INTEGER CHECK (
        focus_level >= 1
        AND focus_level <= 10
    ) NOT NULL,
    stress_level INTEGER CHECK (
        stress_level >= 1
        AND stress_level <= 10
    ) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
-- Create Study Recommendations Table
CREATE TABLE public.study_recommendations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    student_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL,
    -- e.g., 'focus', 'stress', 'pattern', 'performance'
    recommendation TEXT NOT NULL,
    priority TEXT CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
-- Enable RLS
ALTER TABLE public.study_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_recommendations ENABLE ROW LEVEL SECURITY;
-- Create Policies
CREATE POLICY "Allow users to view their own study logs" ON public.study_logs FOR
SELECT USING (auth.uid() = student_id);
CREATE POLICY "Allow students to insert their own study logs" ON public.study_logs FOR
INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Allow users to view their own recommendations" ON public.study_recommendations FOR
SELECT USING (auth.uid() = student_id);