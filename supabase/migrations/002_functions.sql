-- ============================================
-- TRIGGER FUNCTIONS
-- ============================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_mark_score()
RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_max_mark numeric;
BEGIN
    SELECT max_mark INTO v_max_mark
    FROM assessment_components
    WHERE id = NEW.component_id;

    IF v_max_mark IS NULL THEN
        RAISE EXCEPTION 'Invalid component_id';
    END IF;

    IF NEW.raw_score IS NOT NULL AND (NEW.raw_score < 0 OR NEW.raw_score > v_max_mark) THEN
        RAISE EXCEPTION 'Score must be between 0 and %', v_max_mark;
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.preserve_mark_created_by()
RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        NEW.created_by = OLD.created_by;
    END IF;
    RETURN NEW;
END;
$$;

-- ============================================
-- APPLY TRIGGERS
-- ============================================

CREATE TRIGGER trg_marks_validate_score
    BEFORE INSERT OR UPDATE ON marks
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_mark_score();

CREATE TRIGGER trg_preserve_mark_created_by
    BEFORE UPDATE ON marks
    FOR EACH ROW
    EXECUTE FUNCTION public.preserve_mark_created_by();


-- ============================================
-- CORE FUNCTIONS
-- ============================================

CREATE OR REPLACE FUNCTION public.create_term(
    p_academic_year_id uuid,
    p_term_number integer
)
RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
    v_year_status varchar;
    v_new_term_id uuid;
BEGIN
    SELECT status INTO v_year_status
    FROM academic_years
    WHERE id = p_academic_year_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Academic year not found';
    END IF;

    IF p_term_number <= 0 THEN
        RAISE EXCEPTION 'Term number must be greater than 0';
    END IF;

    IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN
        RAISE EXCEPTION 'Cannot create term. Year is %', v_year_status;
    END IF;

    INSERT INTO terms (academic_year_id, term_number, status)
    VALUES (p_academic_year_id, p_term_number, 'upcoming')
    RETURNING id INTO v_new_term_id;

    RETURN v_new_term_id;

EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Term % already exists for this academic year', p_term_number;
END;
$$;


CREATE OR REPLACE FUNCTION public.fn_can_open_registration(p_year_id uuid)
RETURNS boolean
LANGUAGE plpgsql AS $$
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


CREATE OR REPLACE FUNCTION public.fn_can_activate_year(p_year_id uuid)
RETURNS boolean
LANGUAGE plpgsql AS $$
DECLARE
    v_year_status varchar;
    v_term_count integer;
    v_section_count integer;
    v_mapping_count integer;
BEGIN
    SELECT status INTO v_year_status FROM academic_years WHERE id = p_year_id;
    IF NOT FOUND THEN RETURN false; END IF;
    IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN RETURN false; END IF;

    SELECT COUNT(*) INTO v_term_count FROM terms WHERE academic_year_id = p_year_id;
    IF v_term_count = 0 THEN RETURN false; END IF;

    SELECT COUNT(*) INTO v_section_count FROM sections WHERE academic_year_id = p_year_id;
    IF v_section_count = 0 THEN RETURN false; END IF;

    SELECT COUNT(*) INTO v_mapping_count FROM grade_subject_schemes WHERE academic_year_id = p_year_id;
    IF v_mapping_count = 0 THEN RETURN false; END IF;

    RETURN true;
END;
$$;


CREATE OR REPLACE FUNCTION public.fn_get_grades_stats(p_year_id uuid)
RETURNS TABLE(
    id uuid, level_name varchar, is_active boolean,
    created_at timestamptz, updated_at timestamptz,
    education_level varchar, display_order integer,
    sections_count bigint, students_count bigint, is_configured boolean
)
LANGUAGE plpgsql AS $$
BEGIN
    RETURN QUERY
    SELECT
        g.id, g.level_name, g.is_active, g.created_at, g.updated_at,
        g.education_level, g.display_order,
        COUNT(DISTINCT s.id) AS sections_count,
        COUNT(DISTINCT e.id) AS students_count,
        CASE WHEN COUNT(DISTINCT gss.id) > 0 THEN true ELSE false END AS is_configured
    FROM grades g
    LEFT JOIN sections s ON s.grade_id = g.id AND s.academic_year_id = p_year_id
    LEFT JOIN enrollments e ON e.section_id = s.id
    LEFT JOIN grade_subject_schemes gss ON gss.grade_id = g.id AND gss.academic_year_id = p_year_id
    GROUP BY g.id, g.level_name, g.is_active, g.created_at, g.updated_at,
             g.education_level, g.display_order
    ORDER BY g.display_order;
END;
$$;


-- ============================================
-- ID GENERATORS
-- ============================================

CREATE OR REPLACE FUNCTION public.generate_staff_id()
RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
    current_year integer;
    next_seq integer;
BEGIN
    current_year := EXTRACT(YEAR FROM NOW())::integer;

    INSERT INTO public.id_counters (id_type, year, seq)
    VALUES ('staff', current_year, 0)
    ON CONFLICT (id_type, year) DO NOTHING;

    UPDATE public.id_counters
    SET seq = seq + 1
    WHERE id_type = 'staff' AND year = current_year
    RETURNING seq INTO next_seq;

    RETURN 'STF/' || LPAD(next_seq::text, 4, '0') || '/' || current_year::text;
END;
$$;


CREATE OR REPLACE FUNCTION public.generate_student_id()
RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
    current_year integer;
    next_seq integer;
BEGIN
    current_year := EXTRACT(YEAR FROM NOW())::integer;

    INSERT INTO public.id_counters (id_type, year, seq)
    VALUES ('student', current_year, 0)
    ON CONFLICT (id_type, year) DO NOTHING;

    UPDATE public.id_counters
    SET seq = seq + 1
    WHERE id_type = 'student' AND year = current_year
    RETURNING seq INTO next_seq;

    RETURN 'STU/' || LPAD(next_seq::text, 4, '0') || '/' || current_year::text;
END;
$$;


-- ============================================
-- SEED GRADE LEVELS
-- ============================================

CREATE OR REPLACE FUNCTION public.seed_grade_level(
    p_level text,
    p_dry_run boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
    v_grades jsonb;
    v_level_display text;
    v_created text[] := '{}';
    v_skipped text[] := '{}';
    v_total_created int := 0;
    v_i int;
    v_grade jsonb;
    v_name text;
    v_ed_level text;
    v_order int;
BEGIN
    IF p_level NOT IN ('kindergarten', 'primary', 'middle', 'highschool', 'kg-to-8', 'all') THEN
        RAISE EXCEPTION 'Invalid level: %. Valid options: kindergarten, primary, middle, highschool, kg-to-8, all', p_level;
    END IF;

    v_level_display := CASE p_level
        WHEN 'kindergarten' THEN 'Kindergarten (KG-1 to KG-3)'
        WHEN 'primary' THEN 'Primary (Grade 1 to Grade 8)'
        WHEN 'middle' THEN 'Middle (Grade 6 to Grade 8)'
        WHEN 'highschool' THEN 'High School (Grade 9 to Grade 12)'
        WHEN 'kg-to-8' THEN 'KG to Grade 8 (KG-1 to Grade 8)'
        WHEN 'all' THEN 'Full School (KG-1 to Grade 12)'
        ELSE p_level
    END;

    v_grades := CASE p_level
        WHEN 'kindergarten' THEN '[
            {"name": "KG-1", "level": "kindergarten", "order": 1},
            {"name": "KG-2", "level": "kindergarten", "order": 2},
            {"name": "KG-3", "level": "kindergarten", "order": 3}
        ]'::jsonb
        WHEN 'primary' THEN '[
            {"name": "Grade 1", "level": "primary", "order": 4},
            {"name": "Grade 2", "level": "primary", "order": 5},
            {"name": "Grade 3", "level": "primary", "order": 6},
            {"name": "Grade 4", "level": "primary", "order": 7},
            {"name": "Grade 5", "level": "primary", "order": 8}
        ]'::jsonb
        WHEN 'middle' THEN '[
            {"name": "Grade 6", "level": "middle", "order": 9},
            {"name": "Grade 7", "level": "middle", "order": 10},
            {"name": "Grade 8", "level": "middle", "order": 11}
        ]'::jsonb
        WHEN 'highschool' THEN '[
            {"name": "Grade 9", "level": "highschool", "order": 12},
            {"name": "Grade 10", "level": "highschool", "order": 13},
            {"name": "Grade 11", "level": "highschool", "order": 14},
            {"name": "Grade 12", "level": "highschool", "order": 15}
        ]'::jsonb
        WHEN 'kg-to-8' THEN '[
            {"name": "KG-1", "level": "kindergarten", "order": 1},
            {"name": "KG-2", "level": "kindergarten", "order": 2},
            {"name": "KG-3", "level": "kindergarten", "order": 3},
            {"name": "Grade 1", "level": "primary", "order": 4},
            {"name": "Grade 2", "level": "primary", "order": 5},
            {"name": "Grade 3", "level": "primary", "order": 6},
            {"name": "Grade 4", "level": "primary", "order": 7},
            {"name": "Grade 5", "level": "primary", "order": 8},
            {"name": "Grade 6", "level": "middle", "order": 9},
            {"name": "Grade 7", "level": "middle", "order": 10},
            {"name": "Grade 8", "level": "middle", "order": 11}
        ]'::jsonb
        WHEN 'all' THEN '[
            {"name": "KG-1", "level": "kindergarten", "order": 1},
            {"name": "KG-2", "level": "kindergarten", "order": 2},
            {"name": "KG-3", "level": "kindergarten", "order": 3},
            {"name": "Grade 1", "level": "primary", "order": 4},
            {"name": "Grade 2", "level": "primary", "order": 5},
            {"name": "Grade 3", "level": "primary", "order": 6},
            {"name": "Grade 4", "level": "primary", "order": 7},
            {"name": "Grade 5", "level": "primary", "order": 8},
            {"name": "Grade 6", "level": "middle", "order": 9},
            {"name": "Grade 7", "level": "middle", "order": 10},
            {"name": "Grade 8", "level": "middle", "order": 11},
            {"name": "Grade 9", "level": "highschool", "order": 12},
            {"name": "Grade 10", "level": "highschool", "order": 13},
            {"name": "Grade 11", "level": "highschool", "order": 14},
            {"name": "Grade 12", "level": "highschool", "order": 15}
        ]'::jsonb
    END;

    IF p_dry_run THEN
        RETURN jsonb_build_object(
            'level', v_level_display,
            'grades', v_grades,
            'total_grades', jsonb_array_length(v_grades),
            'dry_run', true
        );
    END IF;

    FOR v_i IN 0..jsonb_array_length(v_grades) - 1 LOOP
        v_grade := v_grades->v_i;
        v_name := v_grade->>'name';
        v_ed_level := v_grade->>'level';
        v_order := (v_grade->>'order')::int;

        IF NOT EXISTS(SELECT 1 FROM grades WHERE level_name = v_name) THEN
            INSERT INTO grades (level_name, education_level, display_order)
            VALUES (v_name, v_ed_level, v_order);
            v_created := array_append(v_created, v_name);
            v_total_created := v_total_created + 1;
        ELSE
            v_skipped := array_append(v_skipped, v_name);
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'level', v_level_display,
        'total_created', v_total_created,
        'created', to_jsonb(v_created),
        'skipped', to_jsonb(v_skipped),
        'dry_run', false
    );
END;
$$;


-- ============================================
-- STATE TRANSITIONS
-- ============================================

-- Academic year: PLANNING -> REGISTRATION -> ACTIVE -> FINALIZED -> ARCHIVED
CREATE OR REPLACE FUNCTION public.transition_academic_year_status(
    p_year_id uuid,
    p_new_status varchar
)
RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
    v_current_status text;
BEGIN
    SELECT status INTO v_current_status
    FROM academic_years
    WHERE id = p_year_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Academic year not found';
    END IF;

    IF NOT (
        (v_current_status = 'PLANNING' AND p_new_status = 'REGISTRATION') OR
        (v_current_status = 'REGISTRATION' AND p_new_status = 'ACTIVE') OR
        (v_current_status = 'ACTIVE' AND p_new_status = 'FINALIZED') OR
        (v_current_status = 'FINALIZED' AND p_new_status = 'ARCHIVED')
    ) THEN
        RAISE EXCEPTION 'Invalid year transition: % -> %', v_current_status, p_new_status;
    END IF;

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

    IF p_new_status = 'ACTIVE' THEN
        UPDATE academic_years SET is_current = false WHERE status = 'ACTIVE';
        UPDATE academic_years
        SET status = 'ACTIVE', is_current = true
        WHERE id = p_year_id;
    ELSIF p_new_status = 'REGISTRATION' THEN
        UPDATE academic_years
        SET status = 'REGISTRATION', is_current = false
        WHERE id = p_year_id;
    ELSE
        UPDATE academic_years
        SET status = p_new_status, is_current = false
        WHERE id = p_year_id;
    END IF;
END;
$$;


-- Term: upcoming -> active -> grading -> closed -> finalized
CREATE OR REPLACE FUNCTION public.transition_term_status(
    p_term_id uuid,
    p_new_status varchar
)
RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
    v_current_status varchar;
    v_year_status varchar;
    v_academic_year_id uuid;
    v_term_number int;
BEGIN
    SELECT status, academic_year_id, term_number
    INTO v_current_status, v_academic_year_id, v_term_number
    FROM terms
    WHERE id = p_term_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Term not found';
    END IF;

    SELECT status INTO v_year_status
    FROM academic_years
    WHERE id = v_academic_year_id;

    IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN
        RAISE EXCEPTION 'Cannot modify term. Year is %', v_year_status;
    END IF;

    IF NOT (
        (v_current_status = 'upcoming' AND p_new_status = 'active') OR
        (v_current_status = 'active' AND p_new_status = 'grading') OR
        (v_current_status = 'grading' AND p_new_status = 'closed')
    ) THEN
        RAISE EXCEPTION 'Invalid transition: % -> %', v_current_status, p_new_status;
    END IF;

    IF p_new_status = 'active' THEN
        IF EXISTS (
            SELECT 1 FROM terms
            WHERE academic_year_id = v_academic_year_id
              AND status = 'active'
              AND id != p_term_id
        ) THEN
            RAISE EXCEPTION 'Another term is already active for this year';
        END IF;

        IF EXISTS (
            SELECT 1 FROM terms
            WHERE academic_year_id = v_academic_year_id
              AND term_number < v_term_number
              AND status != 'closed'
        ) THEN
            RAISE EXCEPTION 'Previous terms must be closed first';
        END IF;
    END IF;

    UPDATE terms
    SET status = p_new_status,
        is_locked = CASE WHEN p_new_status = 'closed' THEN true ELSE is_locked END,
        updated_at = NOW()
    WHERE id = p_term_id;
END;
$$;


-- ============================================
-- FINALIZE TERM RESULTS
-- ============================================

CREATE OR REPLACE FUNCTION public.finalize_term_results(
    p_section_id uuid,
    p_term_id uuid,
    p_finalized_by uuid
)
RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM terms
        WHERE id = p_term_id AND status = 'closed'
    ) THEN
        RAISE EXCEPTION 'TERM_NOT_CLOSED';
    END IF;

    DELETE FROM student_term_results
    WHERE section_id = p_section_id AND term_id = p_term_id;

    WITH subject_scores AS (
        SELECT
            enrollment_id, student_id, student_full_name,
            section_id, section_label,
            term_id, academic_year_id,
            subject_id, subject_name,
            final_score
        FROM vw_student_subject_totals
        WHERE section_id = p_section_id AND term_id = p_term_id
    ),
    student_averages AS (
        SELECT
            enrollment_id, student_id, section_id, term_id, academic_year_id,
            AVG(final_score) AS average,
            COUNT(DISTINCT subject_id) AS total_subjects
        FROM subject_scores
        GROUP BY enrollment_id, student_id, section_id, term_id, academic_year_id
    ),
    ranked AS (
        SELECT *, RANK() OVER (ORDER BY average DESC) AS rank
        FROM student_averages
    )
    INSERT INTO student_term_results (
        enrollment_id, student_id, section_id, term_id, academic_year_id,
        average, rank, total_subjects, subjects_snapshot,
        finalized_by, finalized_at
    )
    SELECT
        r.enrollment_id, r.student_id, r.section_id, r.term_id, r.academic_year_id,
        ROUND(r.average, 2), r.rank, r.total_subjects,
        COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'subject_id', ss.subject_id,
                    'subject_name', ss.subject_name,
                    'score', ss.final_score
                )
            ) FILTER (WHERE ss.student_id = r.student_id),
            '[]'::jsonb
        ) AS subjects_snapshot,
        p_finalized_by, now()
    FROM ranked r
    LEFT JOIN subject_scores ss
        ON ss.student_id = r.student_id AND ss.enrollment_id = r.enrollment_id
    GROUP BY r.enrollment_id, r.student_id, r.section_id, r.term_id,
             r.academic_year_id, r.average, r.rank, r.total_subjects;

    -- results are stored in student_term_results; term stays 'closed'
END;
$$;


GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;
