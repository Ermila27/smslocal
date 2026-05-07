-- ==========================================
-- Migration: 20260424185223_fix_year_transition.sql
-- Date: 2026-04-24
-- Description: 
--   1. Drop redundant activate_academic_year function
--   2. Fix transition_academic_year_status UPDATE without WHERE clause
-- ==========================================

-- 1. Drop the redundant activate_academic_year function
DROP FUNCTION IF EXISTS activate_academic_year(uuid);

-- 2. Drop existing transition function (will recreate with fix)
DROP FUNCTION IF EXISTS transition_academic_year_status(uuid, varchar);

-- 3. Recreate transition_academic_year_status with fixed UPDATE
CREATE OR REPLACE FUNCTION transition_academic_year_status(
    p_year_id uuid,
    p_new_status varchar
)
RETURNS void AS $$
DECLARE
    v_current_status text;
    v_year_label text;
    v_can_proceed boolean := false;
BEGIN
    -- 1. LOCK & LOAD
    SELECT status, label INTO v_current_status, v_year_label
    FROM academic_years WHERE id = p_year_id FOR UPDATE;

    IF NOT FOUND THEN RAISE EXCEPTION 'Academic year not found'; END IF;

    -- 2. VALIDATE BEFORE TRANSITION
    IF p_new_status = 'REGISTRATION' THEN
        IF NOT fn_can_open_registration(p_year_id) THEN
            RAISE EXCEPTION 'Cannot open registration. Define at least 1 term for %.', v_year_label;
        END IF;
        
        -- GUARD: No other year in registration
        IF EXISTS (SELECT 1 FROM academic_years WHERE status = 'REGISTRATION' AND id != p_year_id) THEN
            RAISE EXCEPTION 'Registration is already open for another year.';
        END IF;
        
    ELSIF p_new_status = 'ACTIVE' THEN
        IF NOT fn_can_activate_year(p_year_id) THEN
            RAISE EXCEPTION 'Cannot activate %. Complete setup: need grades, subjects, schemes, and assessment mapping.', v_year_label;
        END IF;
        
        -- GUARD: No other year active
        IF EXISTS (SELECT 1 FROM academic_years WHERE status = 'ACTIVE' AND id != p_year_id) THEN
            RAISE EXCEPTION 'Cannot activate %. Another year is ACTIVE. Finalize it first.', v_year_label;
        END IF;
    END IF;

    -- 3. EXECUTE TRANSITION
    IF p_new_status = 'ACTIVE' THEN
        UPDATE academic_years SET is_current = false WHERE id != p_year_id;
        UPDATE academic_years SET status = 'ACTIVE', is_current = true WHERE id = p_year_id;
    ELSIF p_new_status = 'REGISTRATION' THEN
        UPDATE academic_years SET status = 'REGISTRATION', is_current = false WHERE id = p_year_id;
    ELSIF p_new_status IN ('FINALIZED', 'ARCHIVED', 'PLANNING') THEN
        UPDATE academic_years SET status = p_new_status, is_current = false WHERE id = p_year_id;
    ELSE
        RAISE EXCEPTION 'Invalid status: %', p_new_status;
    END IF;

END;
$$ LANGUAGE plpgsql;

-- 4. Grant permissions
GRANT EXECUTE ON FUNCTION transition_academic_year_status(uuid, varchar) TO service_role;
GRANT EXECUTE ON FUNCTION transition_academic_year_status(uuid, varchar) TO authenticated;
GRANT EXECUTE ON FUNCTION transition_academic_year_status(uuid, varchar) TO anon;

-- 5. Verify function exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'transition_academic_year_status') THEN
        RAISE EXCEPTION 'Function transition_academic_year_status was not created!';
    END IF;
    
    RAISE NOTICE 'Migration complete: Year transition functions fixed';
END $$;