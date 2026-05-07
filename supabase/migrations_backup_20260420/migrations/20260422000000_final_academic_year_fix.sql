-- 006_academic_year_fix.sql: Fix academic year functions with correct parameter names
-- Supabase JS client converts snake_case to camelCase for RPC calls
-- Date: 2026-04-22

BEGIN;

DROP FUNCTION IF EXISTS activate_academic_year(uuid);
DROP FUNCTION IF EXISTS transition_academic_year_status(uuid, varchar);

CREATE FUNCTION activate_academic_year(pYearId uuid)
RETURNS void AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM academic_years 
    WHERE status = 'ACTIVE' AND id != pYearId
  ) THEN
    RAISE EXCEPTION 'Cannot activate. Another year is currently active. Please finalize it first.';
  END IF;

  UPDATE academic_years SET is_current = false;
  UPDATE academic_years SET status = 'ACTIVE', is_current = true WHERE id = pYearId;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION transition_academic_year_status(pYearId uuid, pNewStatus varchar)
RETURNS void AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM academic_years WHERE id = pYearId) THEN
    RAISE EXCEPTION 'Academic year not found.';
  END IF;

  IF pNewStatus = 'FINALIZED' THEN
    UPDATE academic_years SET status = pNewStatus, is_current = false WHERE id = pYearId;
  ELSE
    UPDATE academic_years SET status = pNewStatus WHERE id = pYearId;
  END IF;
END;
$$ LANGUAGE plpgsql;

GRANT ALL ON FUNCTION activate_academic_year(uuid) TO service_role;
GRANT ALL ON FUNCTION transition_academic_year_status(uuid, varchar) TO service_role;

COMMIT;