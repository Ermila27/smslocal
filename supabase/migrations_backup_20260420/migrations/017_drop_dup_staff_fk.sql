-- ==========================================
-- 017: Drop duplicate FK on teaching_assignments.staff_id
-- Migration 016 step 13 added fk_teaching_assignments_staff but
-- the auto-named teaching_assignments_staff_id_fkey already existed.
-- This creates ambiguity for PostgREST embeds.
-- ==========================================

ALTER TABLE teaching_assignments
DROP CONSTRAINT IF EXISTS fk_teaching_assignments_staff;
