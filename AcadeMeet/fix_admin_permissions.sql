-- 1. Update the check constraint to include 'admin' role
-- This ensures that the database accepts 'admin' as a valid role.
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users
ADD CONSTRAINT users_role_check CHECK (
        role IN ('student', 'supervisor', 'coordinator', 'admin')
    );
-- 2. Update RLS Policy to allow Admin to update users
-- This specific policy grants update permission on the 'users' table 
-- strictly to users who have the 'admin' role.
-- It uses a subquery to verify the current user's role.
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
-- 3. Ensure public read access is maintained (usually set in setup, but good to double check)
-- This allows the admin (and others) to actually see the rows they want to update.
DROP POLICY IF EXISTS "Allow public read access" ON public.users;
CREATE POLICY "Allow public read access" ON public.users FOR
SELECT USING (true);