-- =========================================
-- 007_simplify_enrollment_status.sql
-- Simple and clean enrollment status for Ethiopian schools
-- =========================================

-- Update status constraint to simple 4 values
ALTER TABLE enrollments 
DROP CONSTRAINT IF EXISTS enrollments_status_check;

ALTER TABLE enrollments 
ADD CONSTRAINT enrollments_status_check 
CHECK (status IN ('Active', 'Promoted', 'Failed', 'Left'));

-- Ensure status has proper default and is NOT NULL
ALTER TABLE enrollments 
ALTER COLUMN status SET NOT NULL,
ALTER COLUMN status SET DEFAULT 'Active';

-- Keep conduct_grade (required for MoE report cards)
-- It can be NULL until filled at end of year
ALTER TABLE enrollments 
ALTER COLUMN conduct_grade DROP NOT NULL;

-- Useful indexes
CREATE INDEX IF NOT EXISTS idx_enrollments_student_year_status 
ON enrollments (student_id, academic_year_id, status);

COMMENT ON COLUMN enrollments.status IS 'Active=studying now, Promoted=passed, Failed=repeat grade, Left=left school for any reason';
COMMENT ON COLUMN enrollments.conduct_grade IS 'MoE behavior grade A-F, filled at end of year';