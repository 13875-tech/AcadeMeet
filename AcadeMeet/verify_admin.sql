-- Verify Admin user and set role to 'admin'
UPDATE public.users
SET is_verified = TRUE,
    role = 'admin'
WHERE email = 'Admin123@gmail.com';