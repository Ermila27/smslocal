-- STATE-DRIVEN VALIDATION - THE PRO WAY
-- No sync tables. No redundant flags. The data IS the state.
-- ==========================================

BEGIN;

-- ==========================================
-- VALIDATION FUNCTIONS (Dynamic Checks)
-- ==========================================

-- CHECK: Can transition year to REGISTRATION?
-- Requirements: Year exists, at least 1 term defined
CREATE OR REPLACE FUNCTION fn_can_open_registration(p_year_id uuid)
RETURNS boolean AS $$
DECLARE
    v_term_count integer;
    v_year_status varchar;
BEGIN
    -- Must be PLANNING to transition to REGISTRATION
    SELECT status INTO v_year_status FROM academic_years WHERE id = p_year_id;
    IF v_year_status != 'PLANNING' THEN RETURN false; END IF;
    
    -- Must have at least 1 term defined
    SELECT COUNT(*) INTO v_term_count 
    FROM terms WHERE academic_year_id = p_year_id;
    
    RETURN v_term_count >= 1;
END;
$$ LANGUAGE plpgsql;

-- CHECK: Can transition year to ACTIVE?
-- Requirements: Terms exist, at least 1 grade, 1 subject, 1 scheme, mappings exist
CREATE OR REPLACE FUNCTION fn_can_activate_year(p_year_id uuid)
RETURNS boolean AS $$
DECLARE
    v_year_status varchar;
    v_term_count integer;
    v_grade_count integer;
    v_subject_count integer;
    v_scheme_count integer;
    v_mapping_count integer;
BEGIN
    -- Must be REGISTRATION to transition to ACTIVE
    SELECT status INTO v_year_status FROM academic_years WHERE id = p_year_id;
    IF v_year_status != 'REGISTRATION' THEN RETURN false; END IF;
    
    -- Must have: terms, grades, subjects, schemes, AND mappings
    SELECT COUNT(*), 0, 0, 0, 0
    INTO v_term_count, v_grade_count, v_subject_count, v_scheme_count, v_mapping_count
    FROM terms WHERE academic_year_id = p_year_id;
    
    SELECT COUNT(*) INTO v_grade_count FROM grades WHERE is_active = true;
    SELECT COUNT(*) INTO v_subject_count FROM subjects WHERE is_active = true;
    SELECT COUNT(*) INTO v_scheme_count FROM assessment_schemes WHERE is_active = true;
    
    -- THE CRITICAL ONE: Assessment mapping (Grade + Subject + Scheme)
    SELECT COUNT(*) INTO v_mapping_count 
    FROM grade_subject_schemes 
    WHERE is_active = true;
    
    RETURN v_term_count >= 1 
       AND v_grade_count >= 1 
       AND v_subject_count >= 1 
       AND v_scheme_count >= 1
       AND v_mapping_count >= 1;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- CHECK FUNCTIONS (For UI Buttons)
-- ==========================================

-- Can Admin create Terms? (Year must exist in PLANNING)
CREATE OR REPLACE FUNCTION fn_can_create_terms(p_year_id uuid)
RETURNS boolean AS $$
DECLARE v_status varchar;
BEGIN
    SELECT status INTO v_status FROM academic_years WHERE id = p_year_id;
    RETURN v_status IN ('PLANNING');
END;
$$ LANGUAGE plpgsql;

-- Can Admin create Grades? (Year must be PLANNING or REGISTRATION, terms must exist)
CREATE OR REPLACE FUNCTION fn_can_create_grades(p_year_id uuid)
RETURNS boolean AS $$
DECLARE v_status varchar; v_term_count integer;
BEGIN
    SELECT status INTO v_status FROM academic_years WHERE id = p_year_id;
    IF v_status NOT IN ('PLANNING', 'REGISTRATION') THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_term_count FROM terms WHERE academic_year_id = p_year_id;
    RETURN v_term_count >= 1;
END;
$$ LANGUAGE plpgsql;

-- Can Admin create Sections? (Must have grades)
CREATE OR REPLACE FUNCTION fn_can_create_sections(p_year_id uuid)
RETURNS boolean AS $$
DECLARE v_grade_count integer;
BEGIN
    SELECT COUNT(*) INTO v_grade_count FROM grades WHERE is_active = true;
    RETURN v_grade_count >= 1;
END;
$$ LANGUAGE plpgsql;

-- Can Admin register students? (Year must be REGISTRATION)
CREATE OR REPLACE FUNCTION fn_can_register_students(p_year_id uuid)
RETURNS boolean AS $$
DECLARE v_status varchar;
BEGIN
    SELECT status INTO v_status FROM academic_years WHERE id = p_year_id;
    RETURN v_status = 'REGISTRATION';
END;
$$ LANGUAGE plpgsql;

-- Can Admin assign teachers? (Year must be REGISTRATION or ACTIVE, sections must exist)
CREATE OR REPLACE FUNCTION fn_can_assign_teachers(p_year_id uuid)
RETURNS boolean AS $$
DECLARE v_status varchar; v_section_count integer;
BEGIN
    SELECT status INTO v_status FROM academic_years WHERE id = p_year_id;
    IF v_status NOT IN ('REGISTRATION', 'ACTIVE') THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_section_count FROM sections WHERE is_active = true;
    RETURN v_section_count >= 1;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- ENFORCED TRANSITIONS (Updated transition function)
-- ==========================================

-- Updated: Only allow transition to REGISTRATION if terms exist
-- Updated: Only allow transition to ACTIVE if mappings exist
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

-- ==========================================
-- INFO FUNCTIONS (For Dashboard UI)
-- ==========================================

-- Get what's missing to proceed to next phase
CREATE OR REPLACE FUNCTION fn_get_setup_status(p_year_id uuid)
RETURNS jsonb AS $$
DECLARE
    v_year academic_years%ROWTYPE;
    v_result jsonb;
    v_term_count integer;
    v_grade_count integer;
    v_subject_count integer;
    v_scheme_count integer;
    v_mapping_count integer;
BEGIN
    SELECT * INTO v_year FROM academic_years WHERE id = p_year_id;
    
    SELECT COUNT(*) INTO v_term_count FROM terms WHERE academic_year_id = p_year_id;
    SELECT COUNT(*) INTO v_grade_count FROM grades WHERE is_active = true;
    SELECT COUNT(*) INTO v_subject_count FROM subjects WHERE is_active = true;
    SELECT COUNT(*) INTO v_scheme_count FROM assessment_schemes WHERE is_active = true;
    SELECT COUNT(*) INTO v_mapping_count FROM grade_subject_schemes WHERE is_active = true;
    
    v_result := jsonb_build_object(
        'year_id', v_year.id,
        'year_label', v_year.label,
        'current_status', v_year.status,
        'is_current', v_year.is_current,
        'terms_count', v_term_count,
        'grades_count', v_grade_count,
        'subjects_count', v_subject_count,
        'schemes_count', v_scheme_count,
        'mappings_count', v_mapping_count,
        'can_open_registration', fn_can_open_registration(p_year_id),
        'can_activate', fn_can_activate_year(p_year_id),
        'missing', jsonb_build_array(
            CASE WHEN v_term_count = 0 THEN 'terms' END,
            CASE WHEN v_grade_count = 0 THEN 'grades' END,
            CASE WHEN v_subject_count = 0 THEN 'subjects' END,
            CASE WHEN v_scheme_count = 0 THEN 'assessment_schemes' END,
            CASE WHEN v_mapping_count = 0 THEN 'assessment_mapping' END
        )
    );
    
    RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- GRANT PERMISSIONS
-- ==========================================

GRANT EXECUTE ON FUNCTION fn_can_open_registration(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION fn_can_activate_year(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION fn_can_create_terms(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION fn_can_create_grades(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION fn_can_create_sections(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION fn_can_register_students(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION fn_can_assign_teachers(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION transition_academic_year_status(uuid, varchar) TO service_role;
GRANT EXECUTE ON FUNCTION fn_get_setup_status(uuid) TO authenticated;

COMMIT;




-- ==========================================
I've updated the migration script 20260427192303_adjust_for_phase_based_flow.sql to simply DROP the 5 redundant functions:

fn_can_create_terms
fn_can_create_grades
fn_can_create_sections
fn_can_register_students
fn_can_assign_teachers
Meanwhile, it intentionally KEEPS your essential structural functions untouched:

transition_academic_year_status (The engine that moves states safely)
fn_can_open_registration (Verifies minimum terms exist)
fn_can_activate_year (Verifies foundational data exists)
All your table structural constraints and triggers.
-- ==========================================
