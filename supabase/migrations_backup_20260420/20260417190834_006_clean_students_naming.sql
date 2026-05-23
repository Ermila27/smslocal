-- =========================================
-- 006_clean_students_naming.sql
-- Clean refactor to Ethiopian naming convention
-- =========================================

-- 1. Drop unnecessary Western-style columns (since table is empty)
ALTER TABLE students 
DROP COLUMN IF EXISTS middle_name,
DROP COLUMN IF EXISTS last_name;

-- 2. Ensure correct Ethiopian naming columns exist and are NOT NULL
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS father_name VARCHAR NOT NULL,
ADD COLUMN IF NOT EXISTS grand_father_name VARCHAR;

-- 3. Make sure father_name has no bad default (we want it required)
ALTER TABLE students 
ALTER COLUMN father_name DROP DEFAULT;

-- 4. Add indexes for common searches
CREATE INDEX IF NOT EXISTS idx_students_name_father 
ON students (first_name, father_name);

CREATE INDEX IF NOT EXISTS idx_students_student_id_string 
ON students (student_id_string);

-- 5. Ensure gender constraint
ALTER TABLE students 
DROP CONSTRAINT IF EXISTS students_gender_check;

ALTER TABLE students 
ADD CONSTRAINT students_gender_check 
CHECK (gender IN ('Male', 'Female'));

-- 6. Comments for clarity
COMMENT ON COLUMN students.first_name IS 'Given name of the student';
COMMENT ON COLUMN students.father_name IS 'Father name - Ethiopian naming standard (required)';
COMMENT ON COLUMN students.grand_father_name IS 'Grandfather name - Ethiopian naming standard';

COMMENT ON TABLE students IS 'Student master record with Ethiopian naming convention';