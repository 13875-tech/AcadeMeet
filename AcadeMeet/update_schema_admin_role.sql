-- 1. Drop the existing check constraint on 'role'
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
-- 2. Add the new check constraint including 'admin'
ALTER TABLE public.users
ADD CONSTRAINT users_role_check CHECK (
        role IN ('student', 'supervisor', 'coordinator', 'admin')
    );
-- 3. Update the handle_new_user function if needed (it reads from meta_data so it might be fine, but let's be safe)
-- The existing function just inserts whatever is in meta_data, so as long as we send 'admin' from the frontend, it works.
-- 4. Update RLS Policy to allow Admin to update users (for verification)
-- Drop old coordinator policy if you want ONLY admin to do it, or keep both.
-- Let's allow BOTH for now, or just Admin if strict separation is desired. 
-- The user said "separate admin access", implying Admin does the verification.
DROP POLICY IF EXISTS "Allow coordinator update access" ON public.users;
CREATE POLICY "Allow admin update access" ON public.users FOR
UPDATE USING (
        EXISTS (
            SELECT 1
            FROM public.users AS u
            WHERE u.id = auth.uid()
                AND u.role = 'admin'
        )
    );
-- Note: If you want Coordinators to still see users but not verify, READ access is usually public or restricted.
-- Currently "Allow public read access" is ON in setup_database.sql, so everyone can read everyone.