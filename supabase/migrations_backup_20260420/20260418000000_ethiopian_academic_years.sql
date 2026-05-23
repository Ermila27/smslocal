-- =========================================
-- MIGRATION: Ethiopian Calendar Academic Years
-- Adds robust Ethiopian calendar support with status workflow
-- =========================================

-- Step 1: Add new columns (nullable first)
ALTER TABLE academic_years 
ADD COLUMN IF NOT EXISTS ethio_year INTEGER,
ADD COLUMN IF NOT EXISTS gregorian_start_year INTEGER,
ADD COLUMN IF NOT EXISTS gregorian_end_year INTEGER,
ADD COLUMN IF NOT EXISTS status VARCHAR NOT NULL DEFAULT 'PLANNING' 
  CHECK (status IN ('PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED')),
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- Step 2: Migrate existing data
-- Convert old label format to ethio_year
-- Assuming existing labels are in format "YYYY/YY" or "YYYY E.C."
UPDATE academic_years 
SET 
  ethio_year = 
    CASE 
      WHEN label ~ '^\d{4}' THEN 
        CASE 
          WHEN label ~ 'E\.?C\.?' THEN 
            (REGEXP_MATCH(label, '^(\d{4})'))[1]::INTEGER
          WHEN label ~ '/' THEN
            (REGEXP_MATCH(label, '^(\d{4})'))[1]::INTEGER - 7
          ELSE NULL
        END
      ELSE NULL
    END,
  gregorian_start_year = 
    CASE 
      WHEN label ~ '/' THEN 
        (REGEXP_MATCH(label, '^(\d{4})'))[1]::INTEGER
      WHEN label ~ '(\d{4})[/ ]E\.?C\.?' THEN
        (REGEXP_MATCH(label, '(\d{4})'))[1]::INTEGER
      ELSE NULL
    END,
  gregorian_end_year = 
    CASE 
      WHEN label ~ '/' THEN 
        (REGEXP_MATCH(label, '/(\d{2})$'))[1]::INTEGER + 2000
      WHEN label ~ '(\d{4})' THEN
        (REGEXP_MATCH(label, '(\d{4})'))[1]::INTEGER + 1
      ELSE NULL
    END,
  status = CASE WHEN is_current = true THEN 'ACTIVE' ELSE 'PLANNING' END
WHERE ethio_year IS NULL;

-- Step 3: Set default ethio_year for any remaining nulls
UPDATE academic_years 
SET ethio_year = EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER - 7
WHERE ethio_year IS NULL;

-- Step 4: Drop old constraints but keep is_current for compatibility
ALTER TABLE academic_years 
DROP CONSTRAINT IF EXISTS academic_years_label_key;

-- Add new columns if they don't exist
ALTER TABLE academic_years 
ADD COLUMN IF NOT EXISTS ethio_year INTEGER,
ADD COLUMN IF NOT EXISTS gregorian_start_year INTEGER,
ADD COLUMN IF NOT EXISTS gregorian_end_year INTEGER,
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'PLANNING',
ADD COLUMN IF NOT EXISTS created_by UUID;

-- Re-add unique constraint on ethio_year
ALTER TABLE academic_years 
ADD CONSTRAINT academic_years_ethio_year_key UNIQUE (ethio_year);

-- Step 5: Replace the partial unique index (was for is_current, now for status)
DROP INDEX IF EXISTS uq_one_current_year;

CREATE UNIQUE INDEX uq_one_active_year 
ON academic_years (status) 
WHERE status = 'ACTIVE';

-- Step 6: Update the trigger to handle updated_at (ensure it exists)
DROP TRIGGER IF EXISTS trg_academic_years_set_updated_at ON academic_years;
CREATE TRIGGER trg_academic_years_set_updated_at
  BEFORE UPDATE ON academic_years
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- Step 7: Create function to activate academic year (replaces old set_current_academic_year)
CREATE OR REPLACE FUNCTION activate_academic_year(p_year_id uuid)
RETURNS void AS $$
BEGIN
  -- Set all ACTIVE years to FINALIZED
  UPDATE academic_years 
  SET status = 'FINALIZED' 
  WHERE status = 'ACTIVE';

  -- Set selected year to ACTIVE
  UPDATE academic_years 
  SET status = 'ACTIVE' 
  WHERE id = p_year_id;
  
  -- Check if year exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Academic year not found: %', p_year_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Step 8: Create function to validate and transition status
CREATE OR REPLACE FUNCTION transition_academic_year_status(
  p_year_id uuid,
  p_new_status VARCHAR
)
RETURNS void AS $$
DECLARE
  v_current_status VARCHAR;
  v_allowed_transitions VARCHAR[][];
BEGIN
  -- Get current status
  SELECT status INTO v_current_status
  FROM academic_years
  WHERE id = p_year_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Academic year not found: %', p_year_id;
  END IF;

  -- Define allowed transitions
  v_allowed_transitions := ARRAY[
    ARRAY['PLANNING', 'REGISTRATION'],
    ARRAY['REGISTRATION', 'ACTIVE'],
    ARRAY['ACTIVE', 'FINALIZED'],
    ARRAY['FINALIZED', 'ARCHIVED']
  ];

  -- Check if transition is allowed
  IF NOT (
    v_allowed_transitions[1] = ARRAY[v_current_status, p_new_status] OR
    v_allowed_transitions[2] = ARRAY[v_current_status, p_new_status] OR
    v_allowed_transitions[3] = ARRAY[v_current_status, p_new_status] OR
    v_allowed_transitions[4] = ARRAY[v_current_status, p_new_status]
  ) THEN
    RAISE EXCEPTION 'Invalid status transition from % to %', v_current_status, p_new_status;
  END IF;

  -- If activating, deactivate other active years first
  IF p_new_status = 'ACTIVE' THEN
    UPDATE academic_years 
    SET status = 'FINALIZED' 
    WHERE status = 'ACTIVE' AND id != p_year_id;
  END IF;

  -- Update status
  UPDATE academic_years
  SET status = p_new_status
  WHERE id = p_year_id;
END;
$$ LANGUAGE plpgsql;

-- Step 9: Create helper view for frontend
CREATE OR REPLACE VIEW academic_years_with_stats AS
SELECT
  ay.id,
  ay.ethio_year,
  ay.gregorian_start_year,
  ay.gregorian_end_year,
  ay.status,
  ay.created_by,
  ay.created_at,
  ay.updated_at,
  ay.is_current,
  -- Human readable label
  ay.ethio_year::TEXT || ' E.C. (' || ay.gregorian_start_year::TEXT || '/' ||
    RIGHT(ay.gregorian_end_year::TEXT, 2) || ')' as label,
  -- Count related records
  (SELECT COUNT(*) FROM terms t WHERE t.academic_year_id = ay.id) as terms_count
FROM academic_years ay;

-- Step 10: Grant permissions (if not already done)
GRANT SELECT ON academic_years TO service_role;
GRANT SELECT ON academic_years_with_stats TO service_role;
GRANT EXECUTE ON FUNCTION activate_academic_year TO service_role;
GRANT EXECUTE ON FUNCTION transition_academic_year_status TO service_role;