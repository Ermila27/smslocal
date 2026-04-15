supabase migration new add_staff_id_default-- =========================================
-- ASSIGNMENTS: HARDEN STRUCTURE
-- =========================================

-- 1. Drop old foreign key (staff_id)
ALTER TABLE assignments
DROP CONSTRAINT IF EXISTS assignments_staff_id_fkey;

-- 2. Re-add with RESTRICT (prevent deletion if used)
ALTER TABLE assignments
ADD CONSTRAINT assignments_staff_id_fkey
FOREIGN KEY (staff_id)
REFERENCES staff(id)
ON DELETE RESTRICT;

-- 3. Prevent duplicate assignments (CRITICAL)
ALTER TABLE assignments
ADD CONSTRAINT unique_assignment_per_term
UNIQUE (grade_subject_id, section_id, term_id);

-- 4. Track who created assignment (audit)
ALTER TABLE assignments
ADD COLUMN created_by UUID REFERENCES auth.users(id);

-- 5. Optional: ensure active flag is indexed (for filtering)
CREATE INDEX IF NOT EXISTS idx_assignments_active 
ON assignments(is_active);

