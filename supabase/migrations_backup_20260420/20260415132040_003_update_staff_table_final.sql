-- =========================================
-- 003_update_staff_table_final.sql
-- Safe evolution of staff table for username login + Ethiopian naming
-- =========================================

-- 1. Add new columns safely (if they don't exist)
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS username VARCHAR UNIQUE,
ADD COLUMN IF NOT EXISTS father_name VARCHAR,
ADD COLUMN IF NOT EXISTS grandfather_name VARCHAR,
ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS department VARCHAR,
ADD COLUMN IF NOT EXISTS national_id VARCHAR;

-- 2. Add performance indexes
CREATE INDEX IF NOT EXISTS idx_staff_username ON staff(username);
CREATE INDEX IF NOT EXISTS idx_staff_role ON staff(role);
CREATE INDEX IF NOT EXISTS idx_staff_active ON staff(is_active);

-- 3. Backfill must_change_password for existing staff
UPDATE staff 
SET must_change_password = TRUE 
WHERE must_change_password IS NULL;

-- 4. Add comments for clarity
COMMENT ON COLUMN staff.staff_id_string IS 'Public display ID (STF/001/2026) - used for reports only, NOT for login';
COMMENT ON COLUMN staff.username IS 'Login username (system generated initially, can be changed later by staff or admin)';
COMMENT ON COLUMN staff.father_name IS 'Father name - Ethiopian naming standard';
COMMENT ON COLUMN staff.grandfather_name IS 'Grandfather name - Ethiopian naming standard';
COMMENT ON COLUMN staff.must_change_password IS 'If true, user must change password on next login';

COMMENT ON TABLE staff IS 'Staff members with username-based login linked to Supabase auth.users';

-- Note: username can be updated later. UNIQUE constraint will prevent duplicates.