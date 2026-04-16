-- =========================================
-- 005_fix_uuid_students_guardians.sql
-- Final fix for uuid extension + students refactor + guardians
-- =========================================

-- 1. FORCE ENABLE UUID EXTENSION FIRST (this is the critical fix)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- Make sure search_path includes extensions
SET search_path TO public, extensions;

-- 2. Fix students table - Ethiopian naming
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS father_name VARCHAR,
ADD COLUMN IF NOT EXISTS grand_father_name VARCHAR;

ALTER TABLE students 
ALTER COLUMN father_name SET DEFAULT '';

-- 3. Add Guardians tables
CREATE TABLE IF NOT EXISTS guardians (
    id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    full_name VARCHAR NOT NULL,
    phone VARCHAR,
    relation VARCHAR CHECK (relation IN ('father', 'mother', 'guardian')),
    created_at TIMESTAMPTZ DEFAULT now()
);  

CREATE TABLE IF NOT EXISTS student_guardians (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    guardian_id uuid NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
    is_primary BOOLEAN DEFAULT FALSE,
    UNIQUE(student_id, guardian_id)
);

-- 4. Fix enrollments status
ALTER TABLE enrollments 
DROP CONSTRAINT IF EXISTS enrollments_status_check;

ALTER TABLE enrollments 
ADD CONSTRAINT enrollments_status_check 
CHECK (status IN ('Current', 'Promoted', 'Failed', 'Transferred', 'Withdrawn', 'Archived'));

ALTER TABLE enrollments 
ALTER COLUMN status SET DEFAULT 'Current';

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_enrollments_student_year 
ON enrollments(student_id, academic_year_id);

CREATE INDEX IF NOT EXISTS idx_student_guardians_student 
ON student_guardians(student_id);

-- Final comments
COMMENT ON COLUMN students.father_name IS 'Father name - Ethiopian naming standard';
COMMENT ON COLUMN students.grand_father_name IS 'Grandfather name - Ethiopian naming standard';