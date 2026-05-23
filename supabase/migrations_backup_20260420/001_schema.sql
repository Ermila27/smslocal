-- =========================================
-- SCHEMA: Extensions, Functions, Tables
-- =========================================

SET search_path TO public, extensions;

-- =========================================
-- EXTENSIONS
-- =========================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" SCHEMA extensions;

-- =========================================
-- COMMON FUNCTIONS
-- =========================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Validate mark score against component max
CREATE OR REPLACE FUNCTION validate_mark_score()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  max_val NUMERIC;
BEGIN
  SELECT max_mark INTO max_val
  FROM assessment_components
  WHERE id = NEW.component_id;

  IF NEW.raw_score IS NOT NULL AND NEW.raw_score > max_val THEN
    RAISE EXCEPTION
      'raw_score (%) exceeds max_mark (%) for component %',
      NEW.raw_score, max_val, NEW.component_id;
  END IF;

  RETURN NEW;
END;
$$;

-- =========================================
-- ID GENERATION (PER YEAR SAFE)
-- =========================================

CREATE TABLE id_counters (
    year TEXT PRIMARY KEY,
    student_seq INT DEFAULT 0,
    staff_seq INT DEFAULT 0
);

CREATE OR REPLACE FUNCTION generate_student_id()
RETURNS TEXT AS $$
DECLARE
    current_year TEXT := to_char(CURRENT_DATE, 'YYYY');
    next_val INT;
BEGIN
    INSERT INTO id_counters (year, student_seq)
    VALUES (current_year, 1)
    ON CONFLICT (year)
    DO UPDATE SET student_seq = id_counters.student_seq + 1
    RETURNING student_seq INTO next_val;

    RETURN 'NSR/' || LPAD(next_val::TEXT, 4, '0') || '/' || current_year;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_staff_id()
RETURNS TEXT AS $$
DECLARE
    current_year TEXT := to_char(CURRENT_DATE, 'YYYY');
    next_val INT;
BEGIN
    INSERT INTO id_counters (year, staff_seq)
    VALUES (current_year, 1)
    ON CONFLICT (year)
    DO UPDATE SET staff_seq = id_counters.staff_seq + 1
    RETURNING staff_seq INTO next_val;

    RETURN 'STF/' || LPAD(next_val::TEXT, 4, '0') || '/' || current_year;
END;
$$ LANGUAGE plpgsql;

-- =========================================
-- PEOPLE
-- =========================================

CREATE TABLE staff (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    staff_id_string VARCHAR NOT NULL UNIQUE,
    first_name VARCHAR NOT NULL,
    last_name VARCHAR NOT NULL,
    role VARCHAR NOT NULL CHECK (role IN ('admin','registrar','teacher')),
    is_active BOOLEAN DEFAULT TRUE,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE students (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id_string VARCHAR NOT NULL UNIQUE,
    first_name VARCHAR NOT NULL,
    middle_name VARCHAR,
    last_name VARCHAR NOT NULL,
    father_name VARCHAR NOT NULL,
    grand_father_name VARCHAR,
    date_of_birth DATE,
    gender VARCHAR CHECK (gender IN ('Male','Female')),
    phone VARCHAR,
    address TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =========================================
-- ACADEMIC STRUCTURE
-- =========================================

CREATE TABLE academic_years (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    label VARCHAR NOT NULL UNIQUE,
    is_current BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Only one current year
CREATE UNIQUE INDEX uq_one_current_year
ON academic_years (is_current)
WHERE is_current = true;

CREATE TABLE terms (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    academic_year_id uuid NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    term_number INT NOT NULL CHECK (term_number IN (1,2,3)),
    status VARCHAR NOT NULL DEFAULT 'upcoming'
        CHECK (status IN ('upcoming','active','grading','closed')),
    start_date DATE,
    end_date DATE,
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(academic_year_id, term_number),
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE grades (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    level_name VARCHAR NOT NULL UNIQUE,
    education_level VARCHAR(20)
        CHECK (education_level IN ('kindergarten','primary','middle','highschool'))
        NOT NULL DEFAULT 'primary',
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE sections (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    grade_id uuid NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
    label VARCHAR NOT NULL,
    max_capacity INT DEFAULT 50,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(grade_id, label)
);

CREATE TABLE subjects (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR NOT NULL UNIQUE,
    code VARCHAR(10) UNIQUE,
    category VARCHAR(50)
        CHECK (category IN ('languages','sciences','mathematics','social_sciences','arts','technical','other'))
        DEFAULT 'other',
    is_core BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =========================================
-- GRADING STRUCTURE
-- =========================================

CREATE TABLE assessment_schemes (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE assessment_components (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    scheme_id uuid NOT NULL REFERENCES assessment_schemes(id) ON DELETE RESTRICT,
    label VARCHAR NOT NULL,
    max_mark NUMERIC(5,2) NOT NULL CHECK (max_mark > 0),
    weight_percentage INT NOT NULL CHECK (weight_percentage > 0 AND weight_percentage <= 100),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(scheme_id, label)
);

CREATE TABLE grade_subject_schemes (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    grade_id uuid NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
    subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
    scheme_id uuid NOT NULL REFERENCES assessment_schemes(id) ON DELETE RESTRICT,
    is_optional BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    effective_from TIMESTAMPTZ DEFAULT now(),
    effective_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =========================================
-- ENROLLMENT & ASSIGNMENTS
-- =========================================

CREATE TABLE enrollments (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    section_id uuid NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    academic_year_id uuid NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
    status VARCHAR CHECK (status IN ('Current','Promoted','Failed','Withdrawn')),
    final_average NUMERIC(5,2),
    conduct_grade VARCHAR(2)
        CHECK (conduct_grade IN ('A','B','C','D','F')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(student_id, academic_year_id)
);

CREATE TABLE assignments (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
    grade_subject_id uuid NOT NULL REFERENCES grade_subject_schemes(id) ON DELETE RESTRICT,
    section_id uuid NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    term_id uuid NOT NULL REFERENCES terms(id) ON DELETE RESTRICT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =========================================
-- MARKS (CRITICAL TABLE)
-- =========================================

CREATE TABLE marks (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    enrollment_id uuid NOT NULL REFERENCES enrollments(id) ON DELETE RESTRICT,
    assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE RESTRICT,
    component_id uuid NOT NULL REFERENCES assessment_components(id) ON DELETE RESTRICT,
    raw_score NUMERIC(5,2) CHECK (raw_score >= 0),
    status VARCHAR NOT NULL DEFAULT 'present'
        CHECK (status IN ('present','absent','exempt','makeup','medical')),
    recorded_by uuid REFERENCES auth.users(id),
    change_history JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Prevent invalid logic
    CHECK (
      (status = 'present' AND raw_score IS NOT NULL)
      OR
      (status <> 'present' AND raw_score IS NULL)
    ),

    UNIQUE(enrollment_id, assignment_id, component_id)
);

-- =========================================
-- SEED (MINIMAL)
-- =========================================

INSERT INTO assessment_schemes (id, name, is_active)
VALUES (uuid_generate_v4(), 'Ethiopian National Curriculum', TRUE)
ON CONFLICT (name) DO NOTHING;