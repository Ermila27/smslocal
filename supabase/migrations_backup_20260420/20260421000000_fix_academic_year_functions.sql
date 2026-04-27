-- Migration: Fix academic year functions
-- Fixes: is_current should be false when year is finalized
-- Date: 2026-04-21

-- 1. Update transition function to set is_current=false when going to FINALIZED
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

  -- Update status. When going to FINALIZED, also set is_current=false
  IF p_new_status = 'FINALIZED' THEN
    UPDATE academic_years SET status = p_new_status, is_current = false WHERE id = p_year_id;
  ELSE
    UPDATE academic_years SET status = p_new_status WHERE id = p_year_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 2. Update activate function to handle already finalized case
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
  
  -- Rule: previous must be FINALIZED (if it exists and is ACTIVE, not already finalized)
  IF v_current IS NOT NULL AND v_current.id != p_year_id AND v_current.status != 'FINALIZED' THEN
    RAISE EXCEPTION 'Cannot activate. Previous year "%" must be finalized first', v_current.label;
  END IF;

  -- Set previous ACTIVE to FINALIZED and is_current=false
  IF v_current IS NOT NULL AND v_current.id != p_year_id THEN
    UPDATE academic_years SET status = 'FINALIZED', is_current = false WHERE id = v_current.id;
  END IF;

  -- Activate new year: status='ACTIVE', is_current=true
  UPDATE academic_years SET status = 'ACTIVE', is_current = true WHERE id = p_year_id;
END;
$$ LANGUAGE plpgsql;

-- 3. Grants
GRANT EXECUTE ON FUNCTION transition_academic_year_status TO service_role;
GRANT EXECUTE ON FUNCTION activate_academic_year TO service_role;