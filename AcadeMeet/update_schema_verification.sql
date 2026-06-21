-- Add is_verified column to users table
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;
-- Update the handle_new_user function to include is_verified
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER AS $$ BEGIN
INSERT INTO public.users (
        id,
        email,
        name,
        role,
        avatar,
        department,
        is_verified
    )
VALUES (
        new.id,
        new.email,
        new.raw_user_meta_data->>'name',
        new.raw_user_meta_data->>'role',
        new.raw_user_meta_data->>'avatar',
        new.raw_user_meta_data->>'department',
        FALSE -- Default to false for all new users
    );
RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- RLS Policy to allow Coordinators to update any user (for verification)
CREATE POLICY "Allow coordinator update access" ON public.users FOR
UPDATE USING (
        EXISTS (
            SELECT 1
            FROM public.users AS u
            WHERE u.id = auth.uid()
                AND u.role = 'coordinator'
        )
    );