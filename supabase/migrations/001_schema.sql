-- 001_schema.sql: Extensions, functions, tables, primary keys, foreign keys
-- Date: 2026-04-22

SET search_path TO public, extensions;

-- ==========================================
-- FUNCTIONS
-- ==========================================

CREATE OR REPLACE FUNCTION activate_academic_year(p_year_id uuid)
RETURNS void AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM academic_years WHERE status = 'ACTIVE' AND id != p_year_id) THEN
    RAISE EXCEPTION 'Cannot activate. Another year is currently active. Please finalize it first.';
  END IF;
  UPDATE academic_years SET is_current = false WHERE id != p_year_id;
  UPDATE academic_years SET status = 'ACTIVE', is_current = true WHERE id = p_year_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION transition_academic_year_status(p_year_id uuid, p_new_status varchar)
RETURNS void AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM academic_years WHERE id = p_year_id) THEN
    RAISE EXCEPTION 'Academic year not found.';
  END IF;
  IF p_new_status = 'FINALIZED' THEN
    UPDATE academic_years SET status = p_new_status, is_current = false WHERE id = p_year_id;
  ELSE
    UPDATE academic_years SET status = p_new_status WHERE id = p_year_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION create_term(p_academic_year_id uuid, p_term_number integer)
RETURNS uuid AS $$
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
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION transition_term_status(p_term_id uuid, p_new_status varchar)
RETURNS void AS $$
DECLARE v_current_status VARCHAR; v_year_status VARCHAR; v_academic_year_id UUID;
BEGIN
  SELECT status, academic_year_id INTO v_current_status, v_academic_year_id FROM terms WHERE id = p_term_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Term not found'; END IF;
  SELECT status INTO v_year_status FROM academic_years WHERE id = v_academic_year_id;
  IF v_year_status IN ('FINALIZED', 'ARCHIVED') THEN RAISE EXCEPTION 'Cannot modify term. Year is %', v_year_status; END IF;
  UPDATE terms SET status = p_new_status, updated_at = NOW() WHERE id = p_term_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_staff_id()
RETURNS text AS $$
DECLARE current_year TEXT := to_char(CURRENT_DATE, 'YYYY'); next_val INT;
BEGIN
  INSERT INTO id_counters (year, staff_seq) VALUES (current_year, 1) ON CONFLICT (year) DO UPDATE SET staff_seq = id_counters.staff_seq + 1 RETURNING staff_seq INTO next_val;
  RETURN 'STF/' || LPAD(next_val::TEXT, 4, '0') || '/' || current_year;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_student_id()
RETURNS text AS $$
DECLARE current_year TEXT := to_char(CURRENT_DATE, 'YYYY'); next_val INT;
BEGIN
  INSERT INTO id_counters (year, student_seq) VALUES (current_year, 1) ON CONFLICT (year) DO UPDATE SET student_seq = id_counters.student_seq + 1 RETURNING student_seq INTO next_val;
  RETURN 'NSR/' || LPAD(next_val::TEXT, 4, '0') || '/' || current_year;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION validate_mark_score()
RETURNS trigger AS $$
DECLARE max_val NUMERIC;
BEGIN
  SELECT max_mark INTO max_val FROM assessment_components WHERE id = NEW.component_id;
  IF max_val IS NULL THEN RAISE EXCEPTION 'Invalid component_id'; END IF;
  IF NEW.raw_score IS NOT NULL AND NEW.raw_score > max_val THEN RAISE EXCEPTION 'raw_score (%) exceeds max_mark (%)', NEW.raw_score, max_val; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- TABLES
-- ==========================================

CREATE TABLE IF NOT EXISTS academic_years (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    label varchar NOT NULL,
    is_current boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    status varchar DEFAULT 'PLANNING' NOT NULL
);

CREATE TABLE IF NOT EXISTS terms (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    academic_year_id uuid NOT NULL,
    term_number integer NOT NULL,
    status varchar DEFAULT 'upcoming' NOT NULL,
    start_date date,
    end_date date,
    is_locked boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessment_components (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    scheme_id uuid NOT NULL,
    label varchar NOT NULL,
    max_mark numeric(5,2) NOT NULL,
    weight_percentage integer NOT NULL,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessment_schemes (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    name varchar NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assignments (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    staff_id uuid,
    grade_subject_id uuid NOT NULL,
    section_id uuid NOT NULL,
    term_id uuid NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    created_by uuid
);

CREATE TABLE IF NOT EXISTS enrollments (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    student_id uuid NOT NULL,
    section_id uuid NOT NULL,
    academic_year_id uuid NOT NULL,
    status varchar DEFAULT 'Active' NOT NULL,
    final_average numeric(5,2),
    conduct_grade varchar(2),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS grade_subject_schemes (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    grade_id uuid NOT NULL,
    subject_id uuid NOT NULL,
    scheme_id uuid NOT NULL,
    is_optional boolean DEFAULT false,
    is_active boolean DEFAULT true,
    effective_from timestamptz DEFAULT now(),
    effective_until timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    stream_type varchar(20)
);

CREATE TABLE IF NOT EXISTS grades (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    level_name varchar NOT NULL,
    education_level varchar(20) DEFAULT 'primary' NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guardians (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    full_name varchar NOT NULL,
    phone varchar,
    relation varchar,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS id_counters (
    year varchar NOT NULL,
    student_seq integer DEFAULT 0,
    staff_seq integer DEFAULT 0
);

CREATE TABLE IF NOT EXISTS marks (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    enrollment_id uuid NOT NULL,
    assignment_id uuid NOT NULL,
    component_id uuid NOT NULL,
    raw_score numeric(5,2),
    status varchar DEFAULT 'present' NOT NULL,
    recorded_by uuid,
    change_history jsonb DEFAULT '[]'::jsonb,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sections (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    grade_id uuid NOT NULL,
    label varchar NOT NULL,
    max_capacity integer DEFAULT 50,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    user_id uuid,
    staff_id_string varchar DEFAULT generate_staff_id() NOT NULL,
    first_name varchar NOT NULL,
    last_name varchar NOT NULL,
    role varchar NOT NULL,
    is_active boolean DEFAULT true,
    deleted_at timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    username varchar,
    middle_name varchar,
    must_change_password boolean DEFAULT true,
    department varchar,
    national_id varchar
);

CREATE TABLE IF NOT EXISTS student_guardians (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    student_id uuid NOT NULL,
    guardian_id uuid NOT NULL,
    is_primary boolean DEFAULT false
);

CREATE TABLE IF NOT EXISTS students (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    user_id uuid,
    student_id_string varchar NOT NULL,
    first_name varchar NOT NULL,
    father_name varchar NOT NULL,
    grand_father_name varchar,
    date_of_birth date,
    gender varchar,
    phone varchar,
    address text,
    is_active boolean DEFAULT true,
    deleted_at timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subjects (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    name varchar NOT NULL,
    code varchar(10),
    category varchar(50) DEFAULT 'other',
    is_core boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- ==========================================
-- PRIMARY KEYS
-- ==========================================

ALTER TABLE academic_years ADD CONSTRAINT academic_years_pkey PRIMARY KEY (id);
ALTER TABLE terms ADD CONSTRAINT terms_pkey PRIMARY KEY (id);
ALTER TABLE assessment_components ADD CONSTRAINT assessment_components_pkey PRIMARY KEY (id);
ALTER TABLE assessment_schemes ADD CONSTRAINT assessment_schemes_pkey PRIMARY KEY (id);
ALTER TABLE assignments ADD CONSTRAINT assignments_pkey PRIMARY KEY (id);
ALTER TABLE enrollments ADD CONSTRAINT enrollments_pkey PRIMARY KEY (id);
ALTER TABLE grade_subject_schemes ADD CONSTRAINT grade_subject_schemes_pkey PRIMARY KEY (id);
ALTER TABLE grades ADD CONSTRAINT grades_pkey PRIMARY KEY (id);
ALTER TABLE guardians ADD CONSTRAINT guardians_pkey PRIMARY KEY (id);
ALTER TABLE id_counters ADD CONSTRAINT id_counters_pkey PRIMARY KEY (year);
ALTER TABLE marks ADD CONSTRAINT marks_pkey PRIMARY KEY (id);
ALTER TABLE sections ADD CONSTRAINT sections_pkey PRIMARY KEY (id);
ALTER TABLE staff ADD CONSTRAINT staff_pkey PRIMARY KEY (id);
ALTER TABLE student_guardians ADD CONSTRAINT student_guardians_pkey PRIMARY KEY (id);
ALTER TABLE students ADD CONSTRAINT students_pkey PRIMARY KEY (id);
ALTER TABLE subjects ADD CONSTRAINT subjects_pkey PRIMARY KEY (id);

-- ==========================================
-- UNIQUE CONSTRAINTS
-- ==========================================

ALTER TABLE assessment_components ADD CONSTRAINT assessment_components_scheme_id_label_key UNIQUE (scheme_id, label);
ALTER TABLE assessment_schemes ADD CONSTRAINT assessment_schemes_name_key UNIQUE (name);
ALTER TABLE enrollments ADD CONSTRAINT enrollments_student_id_academic_year_id_key UNIQUE (student_id, academic_year_id);
ALTER TABLE grade_subject_schemes ADD CONSTRAINT grade_subject_schemes_grade_subject_unique UNIQUE (grade_id, subject_id);
ALTER TABLE grades ADD CONSTRAINT grades_level_name_key UNIQUE (level_name);
ALTER TABLE marks ADD CONSTRAINT marks_enrollment_id_assignment_id_component_id_key UNIQUE (enrollment_id, assignment_id, component_id);
ALTER TABLE sections ADD CONSTRAINT sections_grade_id_label_key UNIQUE (grade_id, label);
ALTER TABLE staff ADD CONSTRAINT staff_staff_id_string_key UNIQUE (staff_id_string);
ALTER TABLE staff ADD CONSTRAINT staff_user_id_key UNIQUE (user_id);
ALTER TABLE staff ADD CONSTRAINT staff_username_key UNIQUE (username);
ALTER TABLE student_guardians ADD CONSTRAINT student_guardians_student_id_guardian_id_key UNIQUE (student_id, guardian_id);
ALTER TABLE students ADD CONSTRAINT students_student_id_string_key UNIQUE (student_id_string);
ALTER TABLE students ADD CONSTRAINT students_user_id_key UNIQUE (user_id);
ALTER TABLE subjects ADD CONSTRAINT subjects_code_key UNIQUE (code);
ALTER TABLE subjects ADD CONSTRAINT subjects_name_key UNIQUE (name);
ALTER TABLE terms ADD CONSTRAINT terms_academic_year_id_term_number_key UNIQUE (academic_year_id, term_number);
ALTER TABLE assignments ADD CONSTRAINT unique_assignment_per_term UNIQUE (grade_subject_id, section_id, term_id);

-- ==========================================
-- FOREIGN KEYS
-- ==========================================

ALTER TABLE assessment_components ADD CONSTRAINT assessment_components_scheme_id_fkey FOREIGN KEY (scheme_id) REFERENCES assessment_schemes(id) ON DELETE RESTRICT;
ALTER TABLE assignments ADD CONSTRAINT assignments_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE assignments ADD CONSTRAINT assignments_grade_subject_id_fkey FOREIGN KEY (grade_subject_id) REFERENCES grade_subject_schemes(id) ON DELETE RESTRICT;
ALTER TABLE assignments ADD CONSTRAINT assignments_section_id_fkey FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE RESTRICT;
ALTER TABLE assignments ADD CONSTRAINT assignments_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT;
ALTER TABLE assignments ADD CONSTRAINT assignments_term_id_fkey FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE RESTRICT;
ALTER TABLE enrollments ADD CONSTRAINT enrollments_academic_year_id_fkey FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE RESTRICT;
ALTER TABLE enrollments ADD CONSTRAINT enrollments_section_id_fkey FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE RESTRICT;
ALTER TABLE enrollments ADD CONSTRAINT enrollments_student_id_fkey FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT;
ALTER TABLE grade_subject_schemes ADD CONSTRAINT grade_subject_schemes_grade_id_fkey FOREIGN KEY (grade_id) REFERENCES grades(id) ON DELETE RESTRICT;
ALTER TABLE grade_subject_schemes ADD CONSTRAINT grade_subject_schemes_scheme_id_fkey FOREIGN KEY (scheme_id) REFERENCES assessment_schemes(id) ON DELETE RESTRICT;
ALTER TABLE grade_subject_schemes ADD CONSTRAINT grade_subject_schemes_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT;
ALTER TABLE marks ADD CONSTRAINT marks_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE RESTRICT;
ALTER TABLE marks ADD CONSTRAINT marks_component_id_fkey FOREIGN KEY (component_id) REFERENCES assessment_components(id) ON DELETE RESTRICT;
ALTER TABLE marks ADD CONSTRAINT marks_enrollment_id_fkey FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE RESTRICT;
ALTER TABLE marks ADD CONSTRAINT marks_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES auth.users(id);
ALTER TABLE sections ADD CONSTRAINT sections_grade_id_fkey FOREIGN KEY (grade_id) REFERENCES grades(id) ON DELETE RESTRICT;
ALTER TABLE staff ADD CONSTRAINT staff_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE student_guardians ADD CONSTRAINT student_guardians_guardian_id_fkey FOREIGN KEY (guardian_id) REFERENCES guardians(id) ON DELETE CASCADE;
ALTER TABLE student_guardians ADD CONSTRAINT student_guardians_student_id_fkey FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
ALTER TABLE students ADD CONSTRAINT students_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE terms ADD CONSTRAINT terms_academic_year_id_fkey FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE;