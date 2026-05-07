-- 20260422000002_rpc_parameter_fix.sql
-- Fix parameter order for transition_academic_year_status
-- Date: 2026-04-22

BEGIN;

DROP FUNCTION IF EXISTS transition_academic_year_status(varchar, uuid);

CREATE FUNCTION transition_academic_year_status(pNewStatus varchar, pYearId uuid)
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

GRANT ALL ON FUNCTION transition_academic_year_status(varchar, uuid) TO service_role;

COMMIT;