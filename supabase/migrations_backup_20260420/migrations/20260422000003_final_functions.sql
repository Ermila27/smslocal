-- 20260422000003_final_functions.sql
-- Master + Everyday functions design
-- Date: 2026-04-22

BEGIN;

DROP FUNCTION IF EXISTS activate_academic_year(uuid);
DROP FUNCTION IF EXISTS transition_academic_year_status(uuid, varchar);

-- MASTER: The high-stakes switch
CREATE FUNCTION activate_academic_year(p_year_id uuid)
RETURNS void AS $$
BEGIN
  -- 1. CLEANUP: Force all others to be non-current and finalized
  UPDATE academic_years 
  SET status = 'FINALIZED', 
      is_current = false 
  WHERE id != p_year_id;

  -- 2. SET THE NEW MASTER:
  UPDATE academic_years 
  SET status = 'ACTIVE', 
      is_current = true 
  WHERE id = p_year_id;

  IF NOT FOUND THEN RAISE EXCEPTION 'Year not found'; END IF;
END;
$$ LANGUAGE plpgsql;

-- EVERYDAY: Simple transitions
CREATE FUNCTION transition_academic_year_status(p_year_id uuid, p_new_status varchar)
RETURNS void AS $$
BEGIN
  -- If they want to ACTIVATE, use the Master logic
  IF p_new_status = 'ACTIVE' THEN
    PERFORM activate_academic_year(p_year_id);
    
  -- If they want to FINALIZE, kill the current flag
  ELSIF p_new_status = 'FINALIZED' THEN
    UPDATE academic_years SET status = 'FINALIZED', is_current = false WHERE id = p_year_id;
    
  -- Otherwise, just update the status
  ELSE
    UPDATE academic_years SET status = p_new_status WHERE id = p_year_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

GRANT ALL ON FUNCTION activate_academic_year(uuid) TO service_role;
GRANT ALL ON FUNCTION transition_academic_year_status(uuid, varchar) TO service_role;

COMMIT;