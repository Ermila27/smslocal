


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_term"("p_academic_year_id" "uuid", "p_term_number" integer) RETURNS "uuid"
    LANGUAGE "plpgsql"
    AS $$
DECLARE v_year_status VARCHAR; v_exists_count INTEGER; v_new_term_id UUID;
BEGIN
  SELECT status INTO v_year_status FROM academic_years WHERE id = p_academic_year_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Academic year not found'; END IF;
  IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN RAISE EXCEPTION 'Cannot create term. Year is %', v_year_status; END IF;
  SELECT COUNT(*) INTO v_exists_count FROM terms WHERE academic_year_id = p_academic_year_id AND term_number = p_term_number;
  IF v_exists_count > 0 THEN RAISE EXCEPTION 'Term % already exists', p_term_number; END IF;
  INSERT INTO terms (academic_year_id, term_number, status) VALUES (p_academic_year_id, p_term_number, 'upcoming') RETURNING id INTO v_new_term_id;
  RETURN v_new_term_id;
END;
$$;


ALTER FUNCTION "public"."create_term"("p_academic_year_id" "uuid", "p_term_number" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."fn_can_activate_year"("p_year_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."fn_can_activate_year"("p_year_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."fn_can_open_registration"("p_year_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."fn_can_open_registration"("p_year_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."fn_get_grades_stats"("p_year_id" "uuid") RETURNS TABLE("id" "uuid", "level_name" character varying, "is_active" boolean, "created_at" timestamp with time zone, "updated_at" timestamp with time zone, "education_level" character varying, "display_order" integer, "sections_count" bigint, "students_count" bigint, "is_configured" boolean)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        g.id,
        g.level_name,
        g.is_active,
        g.created_at,
        g.updated_at,
        g.education_level,
        g.display_order,
        
        -- Count only sections associated with this specific academic year
        (SELECT COUNT(*) FROM sections s WHERE s.grade_id = g.id AND s.academic_year_id = p_year_id AND s.is_active = true) AS sections_count,
        
        -- Count only students enrolled in sections belonging to this year
        (
            SELECT COUNT(*) 
            FROM enrollments e 
            JOIN sections s ON e.section_id = s.id 
            WHERE s.grade_id = g.id AND s.academic_year_id = p_year_id AND e.status = 'Current'
        ) AS students_count,
        
        -- A grade is "configured" if it has at least one active subject mapping
        (SELECT COUNT(*) > 0 FROM grade_subject_schemes gss WHERE gss.grade_id = g.id AND gss.is_active = true) AS is_configured

    FROM grades g
    ORDER BY g.display_order;
END;
$$;


ALTER FUNCTION "public"."fn_get_grades_stats"("p_year_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."fn_get_setup_status"("p_year_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."fn_get_setup_status"("p_year_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_staff_id"() RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
DECLARE current_year TEXT := to_char(CURRENT_DATE, 'YYYY'); next_val INT;
BEGIN
  INSERT INTO id_counters (year, staff_seq) VALUES (current_year, 1) ON CONFLICT (year) DO UPDATE SET staff_seq = id_counters.staff_seq + 1 RETURNING staff_seq INTO next_val;
  RETURN 'STF/' || LPAD(next_val::TEXT, 4, '0') || '/' || current_year;
END;
$$;


ALTER FUNCTION "public"."generate_staff_id"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_student_id"() RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
DECLARE current_year TEXT := to_char(CURRENT_DATE, 'YYYY'); next_val INT;
BEGIN
  INSERT INTO id_counters (year, student_seq) VALUES (current_year, 1) ON CONFLICT (year) DO UPDATE SET student_seq = id_counters.student_seq + 1 RETURNING student_seq INTO next_val;
  RETURN 'NSR/' || LPAD(next_val::TEXT, 4, '0') || '/' || current_year;
END;
$$;


ALTER FUNCTION "public"."generate_student_id"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."seed_default_subjects"() RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_count INT;
  v_existing INT;
BEGIN
  SELECT COUNT(*) INTO v_existing FROM subjects;
  
  -- Languages
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('English', 'ENG', 'languages', true),
    ('Amharic', 'AMH', 'languages', true),
    ('Afan Oromo', 'ORO', 'languages', false),
    ('Somali', 'SOM', 'languages', false),
    ('Tigrinya', 'TGR', 'languages', false),
    ('French', 'FRN', 'languages', false)
  ON CONFLICT (name) DO NOTHING;

  -- Math & Sciences
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('Mathematics', 'MTH', 'mathematics', true),
    ('Environmental Science', 'ES', 'sciences', true),
    ('Physics', 'PHY', 'sciences', true),
    ('Chemistry', 'CHM', 'sciences', true),
    ('Biology', 'BIO', 'sciences', true)
  ON CONFLICT (name) DO NOTHING;

  -- Social Sciences
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('Social Studies', 'SS', 'social_sciences', true),
    ('History', 'HST', 'social_sciences', true),
    ('Geography', 'GEO', 'social_sciences', true),
    ('Civics', 'CVC', 'social_sciences', true),
    ('Economics', 'ECN', 'social_sciences', true)
  ON CONFLICT (name) DO NOTHING;

  -- Technical & Arts
  INSERT INTO subjects (name, code, category, is_core) VALUES
    ('Information Technology', 'IT', 'technical', false),
    ('Technical Drawing', 'TD', 'technical', false),
    ('Arts & Crafts', 'ART', 'arts', false),
    ('Music', 'MUS', 'arts', false),
    ('Physical Education', 'PE', 'other', true)
  ON CONFLICT (name) DO NOTHING;

  SELECT COUNT(*) INTO v_count FROM subjects;

  RETURN jsonb_build_object(
    'existing', v_existing,
    'total', v_count,
    'created', v_count - v_existing
  );
END;
$$;


ALTER FUNCTION "public"."seed_default_subjects"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."seed_grade_level"("p_level" "text", "p_dry_run" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_grades JSONB;
  v_level_display TEXT;
  v_created TEXT[] := '{}';
  v_skipped TEXT[] := '{}';
  v_total_created INT := 0;
  v_i INT;
  v_grade JSONB;
  v_name TEXT;
  v_ed_level TEXT;
  v_order INT;
BEGIN
  -- Validate input
  IF p_level NOT IN ('kindergarten', 'primary', 'middle', 'highschool', 'kg-to-8', 'all') THEN
    RAISE EXCEPTION 'Invalid level: %. Valid options: kindergarten, primary, middle, highschool, kg-to-8, all', p_level;
  END IF;

  -- Map level to display name
  v_level_display := CASE p_level
    WHEN 'kindergarten' THEN 'Kindergarten (KG-1 to KG-3)'
    WHEN 'primary' THEN 'Primary (Grade 1 to Grade 5)'
    WHEN 'middle' THEN 'Middle (Grade 6 to Grade 8)'
    WHEN 'highschool' THEN 'High School (Grade 9 to Grade 12)'
    WHEN 'kg-to-8' THEN 'KG to Grade 8 (KG-1 to Grade 8)'
    WHEN 'all' THEN 'Full School (KG-1 to Grade 12)'
    ELSE p_level
  END;

  -- Define grades per level
  v_grades := CASE p_level
    WHEN 'kindergarten' THEN '[
      {"name": "KG-1", "level": "kindergarten", "order": 1},
      {"name": "KG-2", "level": "kindergarten", "order": 2},
      {"name": "KG-3", "level": "kindergarten", "order": 3}
    ]'::JSONB
    
    WHEN 'primary' THEN '[
      {"name": "Grade 1", "level": "primary", "order": 4},
      {"name": "Grade 2", "level": "primary", "order": 5},
      {"name": "Grade 3", "level": "primary", "order": 6},
      {"name": "Grade 4", "level": "primary", "order": 7},
      {"name": "Grade 5", "level": "primary", "order": 8}
    ]'::JSONB
    
    WHEN 'middle' THEN '[
      {"name": "Grade 6", "level": "primary", "order": 9},
      {"name": "Grade 7", "level": "primary", "order": 10},
      {"name": "Grade 8", "level": "primary", "order": 11}
    ]'::JSONB
    
    WHEN 'highschool' THEN '[
      {"name": "Grade 9", "level": "highschool", "order": 12},
      {"name": "Grade 10", "level": "highschool", "order": 13},
      {"name": "Grade 11", "level": "highschool", "order": 14},
      {"name": "Grade 12", "level": "highschool", "order": 15}
    ]'::JSONB
    
    WHEN 'kg-to-8' THEN '[
      {"name": "KG-1", "level": "kindergarten", "order": 1},
      {"name": "KG-2", "level": "kindergarten", "order": 2},
      {"name": "KG-3", "level": "kindergarten", "order": 3},
      {"name": "Grade 1", "level": "primary", "order": 4},
      {"name": "Grade 2", "level": "primary", "order": 5},
      {"name": "Grade 3", "level": "primary", "order": 6},
      {"name": "Grade 4", "level": "primary", "order": 7},
      {"name": "Grade 5", "level": "primary", "order": 8},
      {"name": "Grade 6", "level": "primary", "order": 9},
      {"name": "Grade 7", "level": "primary", "order": 10},
      {"name": "Grade 8", "level": "primary", "order": 11}
    ]'::JSONB
    
    WHEN 'all' THEN '[
      {"name": "KG-1", "level": "kindergarten", "order": 1},
      {"name": "KG-2", "level": "kindergarten", "order": 2},
      {"name": "KG-3", "level": "kindergarten", "order": 3},
      {"name": "Grade 1", "level": "primary", "order": 4},
      {"name": "Grade 2", "level": "primary", "order": 5},
      {"name": "Grade 3", "level": "primary", "order": 6},
      {"name": "Grade 4", "level": "primary", "order": 7},
      {"name": "Grade 5", "level": "primary", "order": 8},
      {"name": "Grade 6", "level": "primary", "order": 9},
      {"name": "Grade 7", "level": "primary", "order": 10},
      {"name": "Grade 8", "level": "primary", "order": 11},
      {"name": "Grade 9", "level": "highschool", "order": 12},
      {"name": "Grade 10", "level": "highschool", "order": 13},
      {"name": "Grade 11", "level": "highschool", "order": 14},
      {"name": "Grade 12", "level": "highschool", "order": 15}
    ]'::JSONB
  END;

  -- If dry run, return what would be created
  IF p_dry_run THEN
    RETURN jsonb_build_object(
      'level', v_level_display,
      'grades', v_grades,
      'total_grades', jsonb_array_length(v_grades),
      'total_created', 0,
      'created', '[]'::JSONB,
      'skipped', '[]'::JSONB,
      'dry_run', TRUE
    );
  END IF;

  -- Insert grades (skip existing)
  FOR v_i IN 0..jsonb_array_length(v_grades) - 1 LOOP
    v_grade := v_grades->v_i;
    v_name := v_grade->>'name';
    v_ed_level := v_grade->>'level';
    v_order := (v_grade->>'order')::INT;
    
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
    'dry_run', FALSE
  );
END;
$$;


ALTER FUNCTION "public"."seed_grade_level"("p_level" "text", "p_dry_run" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;


ALTER FUNCTION "public"."set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transition_academic_year_status"("p_year_id" "uuid", "p_new_status" character varying) RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."transition_academic_year_status"("p_year_id" "uuid", "p_new_status" character varying) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transition_academic_year_status"("pnewstatus" character varying, "pyearid" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."transition_academic_year_status"("pnewstatus" character varying, "pyearid" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transition_term_status"("p_term_id" "uuid", "p_new_status" character varying) RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
DECLARE v_current_status VARCHAR; v_year_status VARCHAR; v_academic_year_id UUID;
BEGIN
  SELECT status, academic_year_id INTO v_current_status, v_academic_year_id FROM terms WHERE id = p_term_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Term not found'; END IF;
  SELECT status INTO v_year_status FROM academic_years WHERE id = v_academic_year_id;
  IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN RAISE EXCEPTION 'Cannot modify term. Year is %', v_year_status; END IF;
  UPDATE terms SET status = p_new_status, updated_at = NOW() WHERE id = p_term_id;
END;
$$;


ALTER FUNCTION "public"."transition_term_status"("p_term_id" "uuid", "p_new_status" character varying) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_mark_score"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE max_val NUMERIC;
BEGIN
  SELECT max_mark INTO max_val FROM assessment_components WHERE id = NEW.component_id;
  IF max_val IS NULL THEN RAISE EXCEPTION 'Invalid component_id'; END IF;
  IF NEW.raw_score IS NOT NULL AND NEW.raw_score > max_val THEN RAISE EXCEPTION 'raw_score (%) exceeds max_mark (%)', NEW.raw_score, max_val; END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."validate_mark_score"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."academic_years" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "label" character varying NOT NULL,
    "is_current" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "status" character varying DEFAULT 'PLANNING'::character varying NOT NULL
);


ALTER TABLE "public"."academic_years" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."terms" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "academic_year_id" "uuid" NOT NULL,
    "term_number" integer NOT NULL,
    "status" character varying DEFAULT 'upcoming'::character varying NOT NULL,
    "start_date" "date",
    "end_date" "date",
    "is_locked" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."terms" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."academic_years_with_stats" AS
 SELECT "id",
    "label",
    "status",
    "is_current",
    "created_at",
    "updated_at",
    ( SELECT "count"(*) AS "count"
           FROM "public"."terms" "t"
          WHERE ("t"."academic_year_id" = "ay"."id")) AS "terms_count"
   FROM "public"."academic_years" "ay";


ALTER VIEW "public"."academic_years_with_stats" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."assessment_components" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "scheme_id" "uuid" NOT NULL,
    "label" character varying NOT NULL,
    "max_mark" numeric(5,2) NOT NULL,
    "weight_percentage" integer NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."assessment_components" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."assessment_schemes" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" character varying NOT NULL,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."assessment_schemes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."assignments" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "staff_id" "uuid",
    "grade_subject_id" "uuid" NOT NULL,
    "section_id" "uuid" NOT NULL,
    "term_id" "uuid" NOT NULL,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid"
);


ALTER TABLE "public"."assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."enrollments" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "student_id" "uuid" NOT NULL,
    "section_id" "uuid" NOT NULL,
    "status" character varying DEFAULT 'Active'::character varying NOT NULL,
    "final_average" numeric(5,2),
    "conduct_grade" character varying(2),
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."enrollments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."grade_subject_schemes" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "grade_id" "uuid" NOT NULL,
    "subject_id" "uuid" NOT NULL,
    "scheme_id" "uuid" NOT NULL,
    "is_optional" boolean DEFAULT false,
    "is_active" boolean DEFAULT true,
    "effective_from" timestamp with time zone DEFAULT "now"(),
    "effective_until" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "stream_type" character varying(20)
);


ALTER TABLE "public"."grade_subject_schemes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."grades" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "level_name" character varying NOT NULL,
    "education_level" character varying(20) DEFAULT 'primary'::character varying NOT NULL,
    "display_order" integer DEFAULT 0 NOT NULL,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."grades" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."guardians" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "full_name" character varying NOT NULL,
    "phone" character varying,
    "relation" character varying,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."guardians" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."id_counters" (
    "student_seq" integer DEFAULT 0,
    "staff_seq" integer DEFAULT 0,
    "year_id" "uuid" NOT NULL
);


ALTER TABLE "public"."id_counters" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."marks" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "enrollment_id" "uuid" NOT NULL,
    "assignment_id" "uuid" NOT NULL,
    "component_id" "uuid" NOT NULL,
    "raw_score" numeric(5,2),
    "status" character varying DEFAULT 'present'::character varying NOT NULL,
    "recorded_by" "uuid",
    "change_history" "jsonb" DEFAULT '[]'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."marks" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."sections" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "grade_id" "uuid" NOT NULL,
    "label" character varying NOT NULL,
    "max_capacity" integer DEFAULT 50,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "academic_year_id" "uuid" NOT NULL
);


ALTER TABLE "public"."sections" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."section_status_summary" AS
 SELECT "s"."id" AS "section_id",
    "s"."label" AS "section_name",
    "g"."level_name",
    "s"."max_capacity",
    ("count"("e"."id"))::integer AS "current_students",
    (("s"."max_capacity" - "count"("e"."id")))::integer AS "remaining_spots",
        CASE
            WHEN ("count"("e"."id") >= "s"."max_capacity") THEN 'Over Capacity'::"text"
            WHEN (("count"("e"."id"))::numeric >= (("s"."max_capacity")::numeric * 0.9)) THEN 'Near Full'::"text"
            ELSE 'Normal'::"text"
        END AS "status"
   FROM (("public"."sections" "s"
     JOIN "public"."grades" "g" ON (("s"."grade_id" = "g"."id")))
     LEFT JOIN "public"."enrollments" "e" ON ((("s"."id" = "e"."section_id") AND (("e"."status")::"text" = 'Current'::"text"))))
  GROUP BY "s"."id", "s"."label", "g"."level_name", "s"."max_capacity";


ALTER VIEW "public"."section_status_summary" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid",
    "staff_id_string" character varying DEFAULT "public"."generate_staff_id"() NOT NULL,
    "first_name" character varying NOT NULL,
    "last_name" character varying NOT NULL,
    "role" character varying NOT NULL,
    "is_active" boolean DEFAULT true,
    "deleted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "username" character varying,
    "middle_name" character varying,
    "must_change_password" boolean DEFAULT true,
    "department" character varying,
    "national_id" character varying
);


ALTER TABLE "public"."staff" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."student_guardians" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "student_id" "uuid" NOT NULL,
    "guardian_id" "uuid" NOT NULL,
    "is_primary" boolean DEFAULT false
);


ALTER TABLE "public"."student_guardians" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."students" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid",
    "student_id_string" character varying NOT NULL,
    "first_name" character varying NOT NULL,
    "father_name" character varying NOT NULL,
    "grand_father_name" character varying,
    "date_of_birth" "date",
    "gender" character varying,
    "phone" character varying,
    "address" "text",
    "is_active" boolean DEFAULT true,
    "deleted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."students" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."subjects" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" character varying NOT NULL,
    "code" character varying(10),
    "category" character varying(50) DEFAULT 'other'::character varying,
    "is_core" boolean DEFAULT false,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."subjects" OWNER TO "postgres";


ALTER TABLE ONLY "public"."academic_years"
    ADD CONSTRAINT "academic_years_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."assessment_components"
    ADD CONSTRAINT "assessment_components_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."assessment_components"
    ADD CONSTRAINT "assessment_components_scheme_id_label_key" UNIQUE ("scheme_id", "label");



ALTER TABLE ONLY "public"."assessment_schemes"
    ADD CONSTRAINT "assessment_schemes_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."assessment_schemes"
    ADD CONSTRAINT "assessment_schemes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."grade_subject_schemes"
    ADD CONSTRAINT "grade_subject_schemes_grade_subject_unique" UNIQUE ("grade_id", "subject_id");



ALTER TABLE ONLY "public"."grade_subject_schemes"
    ADD CONSTRAINT "grade_subject_schemes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."grades"
    ADD CONSTRAINT "grades_level_name_key" UNIQUE ("level_name");



ALTER TABLE ONLY "public"."grades"
    ADD CONSTRAINT "grades_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."guardians"
    ADD CONSTRAINT "guardians_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_enrollment_id_assignment_id_component_id_key" UNIQUE ("enrollment_id", "assignment_id", "component_id");



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."sections"
    ADD CONSTRAINT "sections_grade_id_label_key" UNIQUE ("grade_id", "label");



ALTER TABLE ONLY "public"."sections"
    ADD CONSTRAINT "sections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_staff_id_string_key" UNIQUE ("staff_id_string");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."student_guardians"
    ADD CONSTRAINT "student_guardians_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."student_guardians"
    ADD CONSTRAINT "student_guardians_student_id_guardian_id_key" UNIQUE ("student_id", "guardian_id");



ALTER TABLE ONLY "public"."students"
    ADD CONSTRAINT "students_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."students"
    ADD CONSTRAINT "students_student_id_string_key" UNIQUE ("student_id_string");



ALTER TABLE ONLY "public"."students"
    ADD CONSTRAINT "students_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."terms"
    ADD CONSTRAINT "terms_academic_year_id_term_number_key" UNIQUE ("academic_year_id", "term_number");



ALTER TABLE ONLY "public"."terms"
    ADD CONSTRAINT "terms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "unique_assignment_per_term" UNIQUE ("grade_subject_id", "section_id", "term_id");



ALTER TABLE ONLY "public"."sections"
    ADD CONSTRAINT "unique_section_per_year" UNIQUE ("academic_year_id", "grade_id", "label");



CREATE INDEX "idx_assignments_active" ON "public"."assignments" USING "btree" ("is_active");



CREATE INDEX "idx_assignments_grade_subject" ON "public"."assignments" USING "btree" ("grade_subject_id");



CREATE INDEX "idx_assignments_section_term" ON "public"."assignments" USING "btree" ("section_id", "term_id");



CREATE INDEX "idx_assignments_teacher_term" ON "public"."assignments" USING "btree" ("staff_id", "term_id");



CREATE INDEX "idx_grade_subject_lookup" ON "public"."grade_subject_schemes" USING "btree" ("grade_id", "subject_id") WHERE ("is_active" = true);



CREATE INDEX "idx_grade_subject_schemes_stream" ON "public"."grade_subject_schemes" USING "btree" ("grade_id", "stream_type") WHERE ("stream_type" IS NOT NULL);



CREATE INDEX "idx_grade_subject_stream" ON "public"."grade_subject_schemes" USING "btree" ("grade_id", "stream_type");



CREATE INDEX "idx_grades_display_order" ON "public"."grades" USING "btree" ("display_order");



CREATE INDEX "idx_marks_assignment" ON "public"."marks" USING "btree" ("assignment_id");



CREATE INDEX "idx_marks_enrollment" ON "public"."marks" USING "btree" ("enrollment_id");



CREATE INDEX "idx_marks_enrollment_assignment" ON "public"."marks" USING "btree" ("enrollment_id", "assignment_id");



CREATE INDEX "idx_sections_grade" ON "public"."sections" USING "btree" ("grade_id");



CREATE INDEX "idx_staff_active" ON "public"."staff" USING "btree" ("is_active");



CREATE INDEX "idx_staff_role" ON "public"."staff" USING "btree" ("role");



CREATE INDEX "idx_staff_user_id" ON "public"."staff" USING "btree" ("user_id");



CREATE INDEX "idx_staff_username" ON "public"."staff" USING "btree" ("username");



CREATE INDEX "idx_student_guardians_student" ON "public"."student_guardians" USING "btree" ("student_id");



CREATE INDEX "idx_students_name_father" ON "public"."students" USING "btree" ("first_name", "father_name");



CREATE INDEX "idx_students_student_id_string" ON "public"."students" USING "btree" ("student_id_string");



CREATE INDEX "idx_students_user_id" ON "public"."students" USING "btree" ("user_id");



CREATE INDEX "idx_subjects_category" ON "public"."subjects" USING "btree" ("category");



CREATE INDEX "idx_terms_academic_year" ON "public"."terms" USING "btree" ("academic_year_id");



CREATE UNIQUE INDEX "unique_active_term_per_year" ON "public"."terms" USING "btree" ("academic_year_id") WHERE (("status")::"text" = 'active'::"text");



CREATE UNIQUE INDEX "unique_grading_term_per_year" ON "public"."terms" USING "btree" ("academic_year_id") WHERE (("status")::"text" = 'grading'::"text");



CREATE UNIQUE INDEX "uq_one_active_year" ON "public"."academic_years" USING "btree" ("status") WHERE (("status")::"text" = 'ACTIVE'::"text");



CREATE OR REPLACE TRIGGER "trg_academic_years_set_updated_at" BEFORE UPDATE ON "public"."academic_years" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_assessment_components_set_updated_at" BEFORE UPDATE ON "public"."assessment_components" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_assessment_schemes_set_updated_at" BEFORE UPDATE ON "public"."assessment_schemes" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_assignments_set_updated_at" BEFORE UPDATE ON "public"."assignments" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_enrollments_set_updated_at" BEFORE UPDATE ON "public"."enrollments" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_grade_subject_schemes_set_updated_at" BEFORE UPDATE ON "public"."grade_subject_schemes" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_grades_set_updated_at" BEFORE UPDATE ON "public"."grades" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_marks_set_updated_at" BEFORE UPDATE ON "public"."marks" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_marks_validate_score" BEFORE INSERT OR UPDATE ON "public"."marks" FOR EACH ROW EXECUTE FUNCTION "public"."validate_mark_score"();



CREATE OR REPLACE TRIGGER "trg_sections_set_updated_at" BEFORE UPDATE ON "public"."sections" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_staff_set_updated_at" BEFORE UPDATE ON "public"."staff" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_students_set_updated_at" BEFORE UPDATE ON "public"."students" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_subjects_set_updated_at" BEFORE UPDATE ON "public"."subjects" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_terms_set_updated_at" BEFORE UPDATE ON "public"."terms" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



ALTER TABLE ONLY "public"."assessment_components"
    ADD CONSTRAINT "assessment_components_scheme_id_fkey" FOREIGN KEY ("scheme_id") REFERENCES "public"."assessment_schemes"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_grade_subject_id_fkey" FOREIGN KEY ("grade_subject_id") REFERENCES "public"."grade_subject_schemes"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "public"."sections"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "public"."terms"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "public"."sections"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."grade_subject_schemes"
    ADD CONSTRAINT "grade_subject_schemes_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "public"."grades"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."grade_subject_schemes"
    ADD CONSTRAINT "grade_subject_schemes_scheme_id_fkey" FOREIGN KEY ("scheme_id") REFERENCES "public"."assessment_schemes"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."grade_subject_schemes"
    ADD CONSTRAINT "grade_subject_schemes_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."id_counters"
    ADD CONSTRAINT "id_counters_year_fk" FOREIGN KEY ("year_id") REFERENCES "public"."academic_years"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_component_id_fkey" FOREIGN KEY ("component_id") REFERENCES "public"."assessment_components"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "public"."enrollments"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."sections"
    ADD CONSTRAINT "sections_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "public"."grades"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."sections"
    ADD CONSTRAINT "sections_year_fk" FOREIGN KEY ("academic_year_id") REFERENCES "public"."academic_years"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_guardians"
    ADD CONSTRAINT "student_guardians_guardian_id_fkey" FOREIGN KEY ("guardian_id") REFERENCES "public"."guardians"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_guardians"
    ADD CONSTRAINT "student_guardians_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."students"
    ADD CONSTRAINT "students_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."terms"
    ADD CONSTRAINT "terms_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "public"."academic_years"("id") ON DELETE CASCADE;



REVOKE USAGE ON SCHEMA "public" FROM PUBLIC;
GRANT ALL ON SCHEMA "public" TO "anon";
GRANT ALL ON SCHEMA "public" TO "authenticated";
GRANT ALL ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."create_term"("p_academic_year_id" "uuid", "p_term_number" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."create_term"("p_academic_year_id" "uuid", "p_term_number" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_term"("p_academic_year_id" "uuid", "p_term_number" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."fn_can_activate_year"("p_year_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."fn_can_activate_year"("p_year_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."fn_can_activate_year"("p_year_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."fn_can_open_registration"("p_year_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."fn_can_open_registration"("p_year_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."fn_can_open_registration"("p_year_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."fn_get_grades_stats"("p_year_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."fn_get_grades_stats"("p_year_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."fn_get_grades_stats"("p_year_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."fn_get_setup_status"("p_year_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."fn_get_setup_status"("p_year_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."fn_get_setup_status"("p_year_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_staff_id"() TO "anon";
GRANT ALL ON FUNCTION "public"."generate_staff_id"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_staff_id"() TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_student_id"() TO "anon";
GRANT ALL ON FUNCTION "public"."generate_student_id"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_student_id"() TO "service_role";



GRANT ALL ON FUNCTION "public"."seed_default_subjects"() TO "anon";
GRANT ALL ON FUNCTION "public"."seed_default_subjects"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."seed_default_subjects"() TO "service_role";



GRANT ALL ON FUNCTION "public"."seed_grade_level"("p_level" "text", "p_dry_run" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."seed_grade_level"("p_level" "text", "p_dry_run" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."seed_grade_level"("p_level" "text", "p_dry_run" boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."transition_academic_year_status"("p_year_id" "uuid", "p_new_status" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."transition_academic_year_status"("p_year_id" "uuid", "p_new_status" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."transition_academic_year_status"("p_year_id" "uuid", "p_new_status" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."transition_academic_year_status"("pnewstatus" character varying, "pyearid" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."transition_academic_year_status"("pnewstatus" character varying, "pyearid" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."transition_academic_year_status"("pnewstatus" character varying, "pyearid" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."transition_term_status"("p_term_id" "uuid", "p_new_status" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."transition_term_status"("p_term_id" "uuid", "p_new_status" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."transition_term_status"("p_term_id" "uuid", "p_new_status" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_mark_score"() TO "anon";
GRANT ALL ON FUNCTION "public"."validate_mark_score"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_mark_score"() TO "service_role";



GRANT ALL ON TABLE "public"."academic_years" TO "anon";
GRANT ALL ON TABLE "public"."academic_years" TO "authenticated";
GRANT ALL ON TABLE "public"."academic_years" TO "service_role";



GRANT ALL ON TABLE "public"."terms" TO "anon";
GRANT ALL ON TABLE "public"."terms" TO "authenticated";
GRANT ALL ON TABLE "public"."terms" TO "service_role";



GRANT ALL ON TABLE "public"."academic_years_with_stats" TO "anon";
GRANT ALL ON TABLE "public"."academic_years_with_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."academic_years_with_stats" TO "service_role";



GRANT ALL ON TABLE "public"."assessment_components" TO "anon";
GRANT ALL ON TABLE "public"."assessment_components" TO "authenticated";
GRANT ALL ON TABLE "public"."assessment_components" TO "service_role";



GRANT ALL ON TABLE "public"."assessment_schemes" TO "anon";
GRANT ALL ON TABLE "public"."assessment_schemes" TO "authenticated";
GRANT ALL ON TABLE "public"."assessment_schemes" TO "service_role";



GRANT ALL ON TABLE "public"."assignments" TO "anon";
GRANT ALL ON TABLE "public"."assignments" TO "authenticated";
GRANT ALL ON TABLE "public"."assignments" TO "service_role";



GRANT ALL ON TABLE "public"."enrollments" TO "anon";
GRANT ALL ON TABLE "public"."enrollments" TO "authenticated";
GRANT ALL ON TABLE "public"."enrollments" TO "service_role";



GRANT ALL ON TABLE "public"."grade_subject_schemes" TO "anon";
GRANT ALL ON TABLE "public"."grade_subject_schemes" TO "authenticated";
GRANT ALL ON TABLE "public"."grade_subject_schemes" TO "service_role";



GRANT ALL ON TABLE "public"."grades" TO "anon";
GRANT ALL ON TABLE "public"."grades" TO "authenticated";
GRANT ALL ON TABLE "public"."grades" TO "service_role";



GRANT ALL ON TABLE "public"."guardians" TO "anon";
GRANT ALL ON TABLE "public"."guardians" TO "authenticated";
GRANT ALL ON TABLE "public"."guardians" TO "service_role";



GRANT ALL ON TABLE "public"."id_counters" TO "anon";
GRANT ALL ON TABLE "public"."id_counters" TO "authenticated";
GRANT ALL ON TABLE "public"."id_counters" TO "service_role";



GRANT ALL ON TABLE "public"."marks" TO "anon";
GRANT ALL ON TABLE "public"."marks" TO "authenticated";
GRANT ALL ON TABLE "public"."marks" TO "service_role";



GRANT ALL ON TABLE "public"."sections" TO "anon";
GRANT ALL ON TABLE "public"."sections" TO "authenticated";
GRANT ALL ON TABLE "public"."sections" TO "service_role";



GRANT ALL ON TABLE "public"."section_status_summary" TO "anon";
GRANT ALL ON TABLE "public"."section_status_summary" TO "authenticated";
GRANT ALL ON TABLE "public"."section_status_summary" TO "service_role";



GRANT ALL ON TABLE "public"."staff" TO "anon";
GRANT ALL ON TABLE "public"."staff" TO "authenticated";
GRANT ALL ON TABLE "public"."staff" TO "service_role";



GRANT ALL ON TABLE "public"."student_guardians" TO "anon";
GRANT ALL ON TABLE "public"."student_guardians" TO "authenticated";
GRANT ALL ON TABLE "public"."student_guardians" TO "service_role";



GRANT ALL ON TABLE "public"."students" TO "anon";
GRANT ALL ON TABLE "public"."students" TO "authenticated";
GRANT ALL ON TABLE "public"."students" TO "service_role";



GRANT ALL ON TABLE "public"."subjects" TO "anon";
GRANT ALL ON TABLE "public"."subjects" TO "authenticated";
GRANT ALL ON TABLE "public"."subjects" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";




