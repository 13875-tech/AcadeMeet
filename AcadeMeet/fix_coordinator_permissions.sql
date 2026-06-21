-- Allow coordinators to insert meetings for any participants
-- This policy ensures that users with the 'coordinator' role can schedule meetings between other users.
CREATE POLICY "Enable insert for coordinators" ON "public"."meetings" FOR
INSERT WITH CHECK (
        auth.role() = 'authenticated'
        AND EXISTS (
            SELECT 1
            FROM public.users
            WHERE id = auth.uid()
                AND role = 'coordinator'
        )
    );
-- Allow coordinators to see all meetings to manage the schedule
CREATE POLICY "Enable select for coordinators" ON "public"."meetings" FOR
SELECT USING (
        auth.role() = 'authenticated'
        AND EXISTS (
            SELECT 1
            FROM public.users
            WHERE id = auth.uid()
                AND role = 'coordinator'
        )
    );
-- Ensure RLS is enabled (if not already)
ALTER TABLE "public"."meetings" ENABLE ROW LEVEL SECURITY;