-- BIG FIX: Run this ENTIRE script in Supabase SQL Editor to fix everything at once.
-- 1. UNLOCK the 'admin' role in the database schema
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users
ADD CONSTRAINT users_role_check CHECK (
        role IN ('student', 'supervisor', 'coordinator', 'admin')
    );
-- 2. UPDATE Permissions (Policies)
DROP POLICY IF EXISTS "Allow coordinator update access" ON public.users;
DROP POLICY IF EXISTS "Allow admin update access" ON public.users;
CREATE POLICY "Allow admin update access" ON public.users FOR
UPDATE USING (
        EXISTS (
            SELECT 1
            FROM public.users AS u
            WHERE u.id = auth.uid()
                AND u.role = 'admin'
        )
    );
-- 3. FIX your Admin User (Handling incorrect role/verification)
-- We use LOWER() to match the email regardless of capitalization
UPDATE public.users
SET is_verified = TRUE,
    role = 'admin'
WHERE lower(email) = lower('Admin123@gmail.com');
-- 4. Verify the result
SELECT email,
    role,
    is_verified
FROM public.users
WHERE lower(email) = lower('Admin123@gmail.com');