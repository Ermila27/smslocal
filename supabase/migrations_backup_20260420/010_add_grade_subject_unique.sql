-- =========================================
-- 010_add_grade_subject_unique.sql
-- Add unique constraint for grade_id + subject_id
-- =========================================

-- Add unique constraint
ALTER TABLE grade_subject_schemes
ADD CONSTRAINT grade_subject_schemes_grade_subject_unique 
UNIQUE (grade_id, subject_id);
