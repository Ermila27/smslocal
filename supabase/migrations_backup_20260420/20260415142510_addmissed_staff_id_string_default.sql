-- 20260415143000_add_staff_id_default.sql

-- 1. Ensure any previous manual/faulty defaults are cleared
ALTER TABLE staff 
ALTER COLUMN staff_id_string DROP DEFAULT;

-- 2. Set the robust function as the official default
ALTER TABLE staff 
ALTER COLUMN staff_id_string SET DEFAULT generate_staff_id();

-- 3. Add a comment so future developers know why this exists
COMMENT ON COLUMN staff.staff_id_string IS 'Uses generate_staff_id() function to maintain sequence per year.';