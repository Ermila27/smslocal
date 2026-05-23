-- ============================================
-- Migration 002: Functions (exact match to hosted DB)
-- Removed duplicates, ALTER OWNER, fixed syntax for Supabase
-- ============================================

-- create_term (first occurrence - correct version)
CREATE OR REPLACE FUNCTION public.create_term(
    p_academic_year_id uuid,
    p_term_number integer
)
RETURNS uuid
LANGUAGE plpgsql
AS $$
DECLARE
    v_year_status VARCHAR;
    v_new_term_id UUID;
BEGIN
    -- 1. Validate year
    SELECT status INTO v_year_status
    FROM academic_years
    WHERE id = p_academic_year_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Academic year not found';
    END IF;

    -- 2. Validate term number
    IF p_term_number <= 0 THEN
        RAISE EXCEPTION 'Term number must be greater than 0';
    END IF;

    -- 3. Block invalid states
    IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN
        RAISE EXCEPTION 'Cannot create term. Year is %', v_year_status;
    END IF;

    -- 4. Insert (constraint handles duplicates)
    INSERT INTO terms (academic_year_id, term_number, status)
    VALUES (p_academic_year_id, p_term_number, 'upcoming')
    RETURNING id INTO v_new_term_id;

    RETURN v_new_term_id;

EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Term % already exists for this academic year', p_term_number;
END;
$$;


-- fn_can_activate_year
CREATE OR REPLACE FUNCTION public.fn_can_activate_year(p_year_id uuid)
RETURNS boolean
LANGUAGE plpgsql
AS $$
DECLARE
    v_year_status varchar;
    v_term_count integer;
    v_grade_count integer;
    v_subject_count integer;
    v_scheme_count integer;
    v_mapping_count integer;
BEGIN
    SELECT status INTO v_year_status FROM academic_years WHERE id = p_year_id;
    IF NOT FOUND THEN RETURN false; END IF;
    IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_term_count FROM terms WHERE academic_year_id = p_year_id;
    IF v_term_count = 0 THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_grade_count FROM grades WHERE academic_year_id = p_year_id AND is_active = true;
    IF v_grade_count = 0 THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_subject_count FROM subjects WHERE academic_year_id = p_year_id;
    IF v_subject_count = 0 THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_scheme_count FROM assessment_schemes WHERE academic_year_id = p_year_id;
    IF v_scheme_count = 0 THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_mapping_count FROM grade_subject_schemes WHERE academic_year_id = p_year_id;
    IF v_mapping_count = 0 THEN RETURN false; END IF;
    
    RETURN true;
END;
$$;

-- fn_can_open_registration
CREATE OR REPLACE FUNCTION public.fn_can_open_registration(p_year_id uuid)
RETURNS boolean
LANGUAGE plpgsql
AS $$
DECLARE
    v_year_status varchar;
    v_term_count integer;
BEGIN
    SELECT status INTO v_year_status FROM academic_years WHERE id = p_year_id;
    IF NOT FOUND THEN RETURN false; END IF;
    IF v_year_status IN ('FINALIZED', 'ARCHIVED', 'ACTIVE') THEN RETURN false; END IF;
    
    SELECT COUNT(*) INTO v_term_count FROM terms WHERE academic_year_id = p_year_id;
    RETURN v_term_count > 0;
END;
$$;

-- fn_get_grades_stats
CREATE OR REPLACE FUNCTION public.fn_get_grades_stats(p_year_id uuid)
RETURNS TABLE(id uuid, level_name varchar, is_active boolean, created_at timestamptz, updated_at timestamptz, education_level varchar, display_order integer, sections_count bigint, students_count bigint, is_configured boolean)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        g.id, g.level_name, g.is_active, g.created_at, g.updated_at, 
        g.education_level, g.display_order,
        COUNT(DISTINCT s.id) AS sections_count,
        COUNT(DISTINCT e.id) AS students_count,
        CASE WHEN COUNT(DISTINCT gss.id) > 0 THEN true ELSE false END AS is_configured
    FROM grades g
    LEFT JOIN sections s ON s.grade_id = g.id
    LEFT JOIN enrollments e ON e.section_id = s.id
    LEFT JOIN grade_subject_schemes gss ON gss.grade_id = g.id
    WHERE g.academic_year_id = p_year_id
    GROUP BY g.id, g.level_name, g.is_active, g.created_at, g.updated_at, 
             g.education_level, g.display_order
    ORDER BY g.display_order;
END;
$$;


-- ============================================
-- Migration: update staff ID generator
-- No academic year dependency — uses current year
-- Format: STF/00001/2025
-- ============================================

CREATE OR REPLACE FUNCTION public.generate_staff_id()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
    current_year integer;
    next_seq integer;
    result text;
BEGIN
    current_year := EXTRACT(YEAR FROM NOW())::integer;

    INSERT INTO public.id_counters (id_type, year, seq)
    VALUES ('staff', current_year, 0)
    ON CONFLICT (id_type, year) DO NOTHING;

    UPDATE public.id_counters
    SET seq = seq + 1
    WHERE id_type = 'staff' AND year = current_year
    RETURNING seq INTO next_seq;

    result := 'STF/' || LPAD(next_seq::text, 4, '0') || '/' || current_year::text;

    RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_student_id()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
    current_year integer;
    next_seq integer;
    result text;
BEGIN
    -- Current real-world year
    current_year := EXTRACT(YEAR FROM NOW())::integer;

    -- Ensure counter row exists
    INSERT INTO public.id_counters (id_type, year, seq)
    VALUES ('student', current_year, 0)
    ON CONFLICT (id_type, year) DO NOTHING;

    -- Increment atomically
    UPDATE public.id_counters
    SET seq = seq + 1
    WHERE id_type = 'student'
      AND year = current_year
    RETURNING seq INTO next_seq;

    -- Build final ID
    result := 'STU/' || LPAD(next_seq::text, 4, '0') || '/' || current_year::text;

    RETURN result;
END;
$$;


-- generate_staff_id
-- CREATE OR REPLACE FUNCTION public.generate_staff_id(p_year_id uuid)
-- RETURNS text
-- LANGUAGE plpgsql
-- AS $$
-- DECLARE
--     seq_val INTEGER;
--     year_code TEXT;
-- BEGIN
--     -- validate year FIRST
--     SELECT label INTO year_code
--     FROM academic_years
--     WHERE id = p_year_id;

--     IF year_code IS NULL THEN
--         RAISE EXCEPTION 'Invalid academic year';
--     END IF;

--     -- atomic upsert + increment
--     INSERT INTO id_counters (id_type, year_id, seq)
--     VALUES ('staff', p_year_id, 1)
--     ON CONFLICT (id_type, year_id)
--     DO UPDATE SET seq = id_counters.seq + 1
--     RETURNING seq INTO seq_val;

--     RETURN 'STF/' || LPAD(seq_val::TEXT, 4, '0') || '/' || year_code;
-- END;
-- $$;


-- generate_student_id
-- CREATE OR REPLACE FUNCTION public.generate_student_id(p_year_id uuid)
-- RETURNS text
-- LANGUAGE plpgsql
-- AS $$
-- DECLARE
--     seq_val INTEGER;
--     year_code TEXT;
-- BEGIN
--     -- 1. Validate academic year
--     SELECT label INTO year_code
--     FROM academic_years
--     WHERE id = p_year_id;

--     IF year_code IS NULL THEN
--         RAISE EXCEPTION 'Invalid academic year';
--     END IF;

--     -- 2. Atomic insert + increment
--     INSERT INTO id_counters (id_type, year_id, seq)
--     VALUES ('student', p_year_id, 1)
--     ON CONFLICT (id_type, year_id)
--     DO UPDATE SET seq = id_counters.seq + 1
--     RETURNING seq INTO seq_val;

--     -- 3. Build ID
--     RETURN 'STU/' || LPAD(seq_val::TEXT, 4, '0') || '/' || year_code;
-- END;
-- $$;



-- seed_grade_level
CREATE OR REPLACE FUNCTION public.seed_grade_level(p_level text, p_dry_run boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
    v_year_id UUID;
    v_grade_configs JSONB;
    v_grade JSONB;
    v_grade_id UUID;
    v_created_count INTEGER := 0;
BEGIN
    SELECT id INTO v_year_id FROM academic_years WHERE is_current = true LIMIT 1;
    IF v_year_id IS NULL THEN RETURN jsonb_build_object('error', 'No current academic year found'); END IF;
    
    v_grade_configs := CASE p_level
        WHEN 'primary' THEN '[
            {"level_name": "Grade 1", "education_level": "primary", "display_order": 1},
            {"level_name": "Grade 2", "education_level": "primary", "display_order": 2},
            {"level_name": "Grade 3", "education_level": "primary", "display_order": 3},
            {"level_name": "Grade 4", "education_level": "primary", "display_order": 4},
            {"level_name": "Grade 5", "education_level": "primary", "display_order": 5},
            {"level_name": "Grade 6", "education_level": "primary", "display_order": 6},
            {"level_name": "Grade 7", "education_level": "primary", "display_order": 7},
            {"level_name": "Grade 8", "education_level": "primary", "display_order": 8}
        ]'::jsonb
        WHEN 'secondary' THEN '[
            {"level_name": "Grade 9", "education_level": "secondary", "display_order": 9},
            {"level_name": "Grade 10", "education_level": "secondary", "display_order": 10},
            {"level_name": "Grade 11", "education_level": "secondary", "display_order": 11},
            {"level_name": "Grade 12", "education_level": "secondary", "display_order": 12}
        ]'::jsonb
        ELSE '[]'::jsonb
    END;
    
    FOR v_grade IN SELECT * FROM jsonb_array_elements(v_grade_configs) LOOP
        IF p_dry_run THEN
            v_created_count := v_created_count + 1;
        ELSE
            INSERT INTO grades (academic_year_id, level_name, education_level, display_order, is_active)
            VALUES (v_year_id, v_grade->>'level_name', v_grade->>'education_level', (v_grade->>'display_order')::integer, true)
            ON CONFLICT DO NOTHING RETURNING id INTO v_grade_id;
            
            IF v_grade_id IS NOT NULL THEN v_created_count := v_created_count + 1; END IF;
        END IF;
    END LOOP;
    
    RETURN jsonb_build_object('success', true, 'level', p_level, 'grades_created', v_created_count, 'dry_run', p_dry_run);
END;
$$;

-- set_updated_at (trigger function)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.transition_academic_year_status(
    p_year_id uuid,
    p_new_status varchar
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_current_status text;
    v_year_label text;
BEGIN
    -- 1. LOCK ROW
    SELECT status, label
    INTO v_current_status, v_year_label
    FROM academic_years
    WHERE id = p_year_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Academic year not found';
    END IF;

    -- 2. VALIDATION
    -- TODO: Add sequence validation (PLANNING→REGISTRATION→ACTIVE→FINALIZED→ARCHIVED)
    -- See transition_term_status for the pattern (lines 435-441)
    IF p_new_status = 'REGISTRATION' THEN
        
        IF NOT fn_can_open_registration(p_year_id) THEN
            RAISE EXCEPTION 'Cannot open registration. Define at least 1 term.';
        END IF;

        IF EXISTS (
            SELECT 1 FROM academic_years 
            WHERE status = 'REGISTRATION' AND id != p_year_id
        ) THEN
            RAISE EXCEPTION 'Another year is already in REGISTRATION.';
        END IF;

    ELSIF p_new_status = 'ACTIVE' THEN
        
        -- 🔥 Only check YEAR-specific setup
        IF NOT EXISTS (
            SELECT 1 FROM sections WHERE academic_year_id = p_year_id
        ) THEN
            RAISE EXCEPTION 'Cannot activate. No sections created.';
        END IF;

        IF EXISTS (
            SELECT 1 FROM academic_years 
            WHERE status = 'ACTIVE' AND id != p_year_id
        ) THEN
            RAISE EXCEPTION 'Another year is already ACTIVE.';
        END IF;

    END IF;

    -- 3. APPLY TRANSITION
    IF p_new_status = 'ACTIVE' THEN
        
        UPDATE academic_years SET is_current = false;
        
        UPDATE academic_years
        SET status = 'ACTIVE', is_current = true
        WHERE id = p_year_id;

    ELSIF p_new_status = 'REGISTRATION' THEN
        
        UPDATE academic_years
        SET status = 'REGISTRATION', is_current = false
        WHERE id = p_year_id;

    ELSIF p_new_status IN ('FINALIZED', 'ARCHIVED', 'PLANNING') THEN
        
        UPDATE academic_years
        SET status = p_new_status, is_current = false
        WHERE id = p_year_id;

    ELSE
        RAISE EXCEPTION 'Invalid status: %', p_new_status;
    END IF;

END;
$$;

-- transition_term_status
CREATE OR REPLACE FUNCTION public.transition_term_status(
    p_term_id uuid,
    p_new_status varchar
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_current_status varchar;
    v_year_status varchar;
    v_academic_year_id uuid;
    v_term_number int;
BEGIN
    -- 1. LOCK TERM
    SELECT status, academic_year_id, term_number
    INTO v_current_status, v_academic_year_id, v_term_number
    FROM terms
    WHERE id = p_term_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Term not found';
    END IF;

    -- 2. CHECK YEAR STATUS
    SELECT status INTO v_year_status
    FROM academic_years
    WHERE id = v_academic_year_id;

    IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN
        RAISE EXCEPTION 'Cannot modify term. Year is %', v_year_status;
    END IF;

    -- 3. VALID TRANSITIONS ONLY
    IF NOT (
        (v_current_status = 'upcoming' AND p_new_status = 'active') OR
        (v_current_status = 'active' AND p_new_status = 'grading') OR
        (v_current_status = 'grading' AND p_new_status = 'closed')
    ) THEN
        RAISE EXCEPTION 'Invalid transition: % → %', v_current_status, p_new_status;
    END IF;

    -- 4. ONLY ONE ACTIVE TERM PER YEAR
    IF p_new_status = 'active' THEN
        IF EXISTS (
            SELECT 1 FROM terms
            WHERE academic_year_id = v_academic_year_id
              AND status = 'active'
              AND id != p_term_id
        ) THEN
            RAISE EXCEPTION 'Another term is already active for this year';
        END IF;

        -- 5. ENFORCE SEQUENCE (previous must be closed)
        IF EXISTS (
            SELECT 1 FROM terms
            WHERE academic_year_id = v_academic_year_id
              AND term_number < v_term_number
              AND status != 'closed'
        ) THEN
            RAISE EXCEPTION 'Previous terms must be closed first';
        END IF;
    END IF;

    -- 6. APPLY UPDATE
    -- Auto-lock when term is closed
    UPDATE terms
    SET status = p_new_status,
        is_locked = CASE WHEN p_new_status = 'closed' THEN true ELSE is_locked END,
        updated_at = NOW()
    WHERE id = p_term_id;

END;
$$;


-- validate_mark_score (trigger function)
CREATE OR REPLACE FUNCTION public.validate_mark_score()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_max_mark numeric;
BEGIN
    SELECT max_mark INTO v_max_mark
    FROM assessment_components
    WHERE id = NEW.component_id;

    IF v_max_mark IS NULL THEN
        RAISE EXCEPTION 'Invalid component_id';
    END IF;

    IF NEW.raw_score < 0 OR NEW.raw_score > v_max_mark THEN
        RAISE EXCEPTION 'Score must be between 0 and %', v_max_mark;
    END IF;

    RETURN NEW;
END;
$$;
