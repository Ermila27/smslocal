-- =========================================
-- Fix staff_id_string default value
-- =========================================

-- First, ensure the function exists and works
CREATE OR REPLACE FUNCTION generate_staff_id()
RETURNS TEXT AS $$
DECLARE
    current_year TEXT := to_char(CURRENT_DATE, 'YYYY');
    next_val INT;
BEGIN
    INSERT INTO id_counters (year, staff_seq)
    VALUES (current_year, 1)
    ON CONFLICT (year)
    DO UPDATE SET staff_seq = id_counters.staff_seq + 1
    RETURNING staff_seq INTO next_val;

    RETURN 'STF/' || LPAD(next_val::TEXT, 4, '0') || '/' || current_year;
END;
$$ LANGUAGE plpgsql;

-- Set default value for staff_id_string column
ALTER TABLE staff 
ALTER COLUMN staff_id_string SET DEFAULT generate_staff_id();

-- Backfill empty staff_id_string values
UPDATE staff 
SET staff_id_string = generate_staff_id()
WHERE staff_id_string IS NULL OR staff_id_string = '';

-- Verify the default is set
SELECT column_name, column_default 
FROM information_schema.columns 
WHERE table_name = 'staff' AND column_name = 'staff_id_string';
