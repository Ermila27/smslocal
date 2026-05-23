-- ==========================================
-- Migration: enhance_staff_table_v2.sql
-- Description: Add operational staff fields
-- ==========================================

-- Add new columns
ALTER TABLE staff
ADD COLUMN email varchar,
ADD COLUMN gender varchar(10),
ADD COLUMN photo_url text,
ADD COLUMN hire_date date;

-- Add role constraint safely
ALTER TABLE staff
ADD CONSTRAINT staff_role_check
CHECK (
    role IN (
        'admin',
        'teacher',
        'registrar'
    )
);

-- Optional indexes for search/performance
CREATE INDEX idx_staff_role
ON staff(role);

CREATE INDEX idx_staff_active
ON staff(is_active);