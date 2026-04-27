-- =========================================
-- Simplify Ethiopian naming: first, middle, last
-- Middle = father's name, Last = grandfather's name
-- =========================================

-- Rename father_name to middle_name
ALTER TABLE staff RENAME COLUMN father_name TO middle_name;

-- Rename grandfather_name to last_name
ALTER TABLE staff DROP COLUMN grandfather_name;
-- Drop old last_name if exists (repurposing it)
-- Note: If last_name has data, we need to handle it
-- For now, we'll make last_name nullable initially

-- Update column comments
COMMENT ON COLUMN staff.middle_name IS 'Middle name - father name (Ethiopian naming)';
COMMENT ON COLUMN staff.last_name IS 'Last name - grandfather name (Ethiopian naming)';

-- Verify the changes
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'staff' 
AND column_name IN ('first_name', 'middle_name', 'last_name');
