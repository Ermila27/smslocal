-- =========================================
-- FINAL ACADEMIC YEARS SCHEMA
-- Status workflow: PLANNING → REGISTRATION → ACTIVE → FINALIZED → ARCHIVED
-- Only ONE ACTIVE year allowed at a time
-- =========================================

-- 0. Drop view first (depends on columns)
DROP VIEW IF EXISTS academic_years_with_stats;

-- 1. Clean up old Ethiopian columns (not used)
ALTER TABLE academic_years 
DROP COLUMN IF EXISTS ethio_year,
DROP COLUMN IF EXISTS gregorian_start_year,
DROP COLUMN IF EXISTS gregorian_end_year,
DROP COLUMN IF EXISTS created_by;

-- Keep is_current column - sync it with status=ACTIVE
-- is_current = true when status = 'ACTIVE'

-- 2. Ensure is_current and status exist (for compatibility)
ALTER TABLE academic_years 
ALTER COLUMN status SET DEFAULT 'PLANNING';

-- 3. Unique index: only ONE ACTIVE year allowed
DROP INDEX IF EXISTS uq_one_active_year;
CREATE UNIQUE INDEX uq_one_active_year 
ON academic_years (status) 
WHERE status = 'ACTIVE';

-- 4. Helper view (recreate with current columns)
CREATE OR REPLACE VIEW academic_years_with_stats AS
SELECT
  ay.id,
  ay.label,
  ay.status,
  ay.is_current,
  ay.created_at,
  ay.updated_at,
  (SELECT COUNT(*) FROM terms t WHERE t.academic_year_id = ay.id) as terms_count
FROM academic_years ay;

-- 5. Function: Activate academic year
-- Rule: previous year must be FINALIZED before activating new
-- Also syncs is_current with status
CREATE OR REPLACE FUNCTION activate_academic_year(p_year_id uuid)
RETURNS void AS $$
DECLARE
  v_year RECORD;
  v_current RECORD;
BEGIN
  -- Get the year to activate
  SELECT * INTO v_year FROM academic_years WHERE id = p_year_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Academic year not found: %', p_year_id;
  END IF;

  -- Check if already active
  IF v_year.status = 'ACTIVE' THEN
    RAISE EXCEPTION 'Academic year is already active';
  END IF;

  -- Get current active year
  SELECT * INTO v_current FROM academic_years WHERE status = 'ACTIVE';
  
  -- Rule: previous must be FINALIZED
  IF v_current IS NOT NULL AND v_current.id != p_year_id AND v_current.status != 'FINALIZED' THEN
    RAISE EXCEPTION 'Cannot activate. Previous year "%" must be finalized first', v_current.label;
  END IF;

  -- Set previous to FINALIZED and is_current=false
  IF v_current IS NOT NULL AND v_current.id != p_year_id THEN
    UPDATE academic_years SET status = 'FINALIZED', is_current = false WHERE id = v_current.id;
  END IF;

  -- Activate new year: status='ACTIVE', is_current=true
  UPDATE academic_years SET status = 'ACTIVE', is_current = true WHERE id = p_year_id;
END;
$$ LANGUAGE plpgsql;

-- 6. Function: Transition status with validation
CREATE OR REPLACE FUNCTION transition_academic_year_status(
  p_year_id uuid,
  p_new_status VARCHAR
)
RETURNS void AS $$
DECLARE
  v_current_status VARCHAR;
BEGIN
  -- Get current status
  SELECT status INTO v_current_status FROM academic_years WHERE id = p_year_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Academic year not found: %', p_year_id;
  END IF;

  -- Validate transition order
  IF v_current_status = 'PLANNING' AND p_new_status NOT IN ('REGISTRATION') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  ELSIF v_current_status = 'REGISTRATION' AND p_new_status NOT IN ('ACTIVE') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  ELSIF v_current_status = 'ACTIVE' AND p_new_status NOT IN ('FINALIZED') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  ELSIF v_current_status = 'FINALIZED' AND p_new_status NOT IN ('ARCHIVED') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  END IF;

  -- Update status
  UPDATE academic_years SET status = p_new_status WHERE id = p_year_id;
END;
$$ LANGUAGE plpgsql;

-- 7. Grants
GRANT SELECT ON academic_years TO service_role;
GRANT SELECT ON academic_years_with_stats TO service_role;
GRANT EXECUTE ON FUNCTION activate_academic_year TO service_role;
GRANT EXECUTE ON FUNCTION transition_academic_year_status TO service_role;