-- Migration: Term functions with proper validation
-- Date: 2026-04-21

-- 1. Function: Transition term status with validation
CREATE OR REPLACE FUNCTION transition_term_status(
  p_term_id uuid,
  p_new_status VARCHAR
)
RETURNS void AS $$
DECLARE
  v_current_status VARCHAR;
  v_year_status VARCHAR;
  v_academic_year_id UUID;
  v_active_count INTEGER;
  v_grading_count INTEGER;
BEGIN
  -- Get current term status and year
  SELECT status, academic_year_id INTO v_current_status, v_academic_year_id 
  FROM terms WHERE id = p_term_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Term not found: %', p_term_id;
  END IF;

  -- Get year status
  SELECT status INTO v_year_status FROM academic_years WHERE id = v_academic_year_id;
  
  -- Guard: Term operations only allowed for PLANNING/REGISTRATION/ACTIVE years
  IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN
    RAISE EXCEPTION 'Cannot modify term. Year is %', v_year_status;
  END IF;

  -- Validate transition order
  IF v_current_status = 'upcoming' AND p_new_status NOT IN ('active') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  ELSIF v_current_status = 'active' AND p_new_status NOT IN ('grading') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  ELSIF v_current_status = 'grading' AND p_new_status NOT IN ('closed') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  ELSIF v_current_status = 'closed' AND p_new_status NOT IN ('upcoming') THEN
    RAISE EXCEPTION 'Invalid transition from % to %', v_current_status, p_new_status;
  END IF;

  -- Guard: Only one active term per year
  IF p_new_status = 'active' THEN
    SELECT COUNT(*) INTO v_active_count FROM terms 
    WHERE academic_year_id = v_academic_year_id AND status = 'active';
    IF v_active_count > 0 THEN
      RAISE EXCEPTION 'Cannot have multiple active terms';
    END IF;
  END IF;

  -- Guard: Only one grading term per year
  IF p_new_status = 'grading' THEN
    SELECT COUNT(*) INTO v_grading_count FROM terms 
    WHERE academic_year_id = v_academic_year_id AND status = 'grading';
    IF v_grading_count > 0 THEN
      RAISE EXCEPTION 'Cannot have multiple grading terms';
    END IF;
  END IF;

  -- Update status
  UPDATE terms SET status = p_new_status, updated_at = NOW() WHERE id = p_term_id;
END;
$$ LANGUAGE plpgsql;

-- 2. Function: Create term with validation
CREATE OR REPLACE FUNCTION create_term(
  p_academic_year_id uuid,
  p_term_number int
)
RETURNS uuid AS $$
DECLARE
  v_year_status VARCHAR;
  v_exists INTEGER;
  v_term_id UUID;
BEGIN
  -- Get year status
  SELECT status INTO v_year_status FROM academic_years WHERE id = p_academic_year_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Academic year not found';
  END IF;

  -- Guard: Only allow terms for PLANNING/REGISTRATION/ACTIVE years
  IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN
    RAISE EXCEPTION 'Cannot create term. Year is %', v_year_status;
  END IF;

  -- Guard: Check term number doesn't exist
  SELECT COUNT(*), MAX(id) INTO v_exists, v_term_id 
  FROM terms WHERE academic_year_id = p_academic_year_id AND term_number = p_term_number;
  IF v_exists > 0 THEN
    RAISE EXCEPTION 'Term % already exists for this year', p_term_number;
  END IF;

  -- Create term
  INSERT INTO terms (academic_year_id, term_number, status)
  VALUES (p_academic_year_id, p_term_number, 'upcoming')
  RETURNING id INTO v_term_id;

  RETURN v_term_id;
END;
$$ LANGUAGE plpgsql;

-- Grants
GRANT EXECUTE ON FUNCTION transition_term_status TO service_role;
GRANT EXECUTE ON FUNCTION create_term TO service_role;