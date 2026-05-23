SET search_path TO public;

-- =========================
-- Academic Years
-- =========================
CREATE TABLE academic_years (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    label varchar(50) NOT NULL UNIQUE,
    is_current boolean DEFAULT false,
    status varchar(20) NOT NULL DEFAULT 'PLANNING'
        CHECK (status IN (
            'PLANNING','REGISTRATION','ACTIVE','FINALIZED','ARCHIVED'
        )),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX idx_one_current_year
ON academic_years (is_current)
WHERE is_current = true;

CREATE UNIQUE INDEX idx_one_active_year
ON academic_years (status)
WHERE status = 'ACTIVE';

CREATE UNIQUE INDEX idx_one_registration_year
ON academic_years (status)
WHERE status = 'REGISTRATION';


-- =========================
-- Terms
-- =========================
CREATE TABLE terms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    academic_year_id uuid NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    term_number integer NOT NULL,
    status varchar(20) DEFAULT 'upcoming'
        CHECK (status IN ('upcoming','active','grading','closed')),
    start_date date,
    end_date date,
    is_locked boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE (academic_year_id, term_number)
);

CREATE INDEX idx_terms_year ON terms(academic_year_id);

CREATE UNIQUE INDEX idx_one_active_term_per_year
ON terms (academic_year_id, status)
WHERE status = 'active';


-- =========================
-- Subjects (GLOBAL)
-- =========================
CREATE TABLE subjects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(100) NOT NULL UNIQUE,
    code varchar(10) UNIQUE,
    category varchar(30) DEFAULT 'other'
        CHECK (category IN (
            'languages','sciences','mathematics','social_sciences',
            'arts','technical','other'
        )),
    is_core boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);


-- =========================
-- Grades (GLOBAL)
-- =========================
CREATE TABLE grades (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    level_name varchar(50) NOT NULL UNIQUE,
    education_level varchar(20) DEFAULT 'primary',
    display_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_grades_active ON grades(is_active);


-- =========================
-- Sections (YEAR-SCOPED)
-- =========================
CREATE TABLE sections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    grade_id uuid NOT NULL REFERENCES grades(id),
    academic_year_id uuid NOT NULL REFERENCES academic_years(id),
    label varchar(50) NOT NULL,
    max_capacity integer DEFAULT 50,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE (grade_id, academic_year_id, label)
);

CREATE INDEX idx_sections_year ON sections(academic_year_id);
CREATE INDEX idx_sections_grade ON sections(grade_id);


-- =========================
-- Assessment
-- =========================
CREATE TABLE assessment_schemes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(100) NOT NULL UNIQUE,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE assessment_components (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id uuid NOT NULL REFERENCES assessment_schemes(id) ON DELETE CASCADE,
    label varchar(50) NOT NULL,
    max_mark numeric(5,2) NOT NULL,
    weight_percentage integer NOT NULL CHECK (weight_percentage > 0 AND weight_percentage <= 100),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE (scheme_id, label)
);

CREATE INDEX idx_components_scheme ON assessment_components(scheme_id);


-- =========================
-- Grade Subject Mapping (VERSIONED)
-- =========================
CREATE TABLE grade_subject_schemes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    grade_id uuid NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
    subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
    scheme_id uuid NOT NULL REFERENCES assessment_schemes(id) ON DELETE RESTRICT,
    academic_year_id uuid NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    stream_type varchar(20) NULL
        CHECK (stream_type IN ('natural', 'social') OR stream_type IS NULL),
    is_optional boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE (grade_id, subject_id, academic_year_id, stream_type)
);

COMMENT ON COLUMN grade_subject_schemes.stream_type
    IS 'NULL = all streams, natural = Natural Science, social = Social Science';

CREATE INDEX idx_gss_grade ON grade_subject_schemes(grade_id);
CREATE INDEX idx_gss_subject ON grade_subject_schemes(subject_id);
CREATE INDEX idx_gss_year ON grade_subject_schemes(academic_year_id);
CREATE INDEX idx_gss_grade_year ON grade_subject_schemes(grade_id, academic_year_id);
CREATE INDEX idx_gss_subject_year ON grade_subject_schemes(subject_id, academic_year_id);
CREATE INDEX idx_grade_subject_stream ON grade_subject_schemes(grade_id, stream_type);


-- =========================
-- Students / Guardians
-- =========================
CREATE TABLE students (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NULL,
    student_id varchar(20) NOT NULL UNIQUE,
    first_name varchar(50) NOT NULL,
    father_name varchar(50) NOT NULL,
    grand_father_name varchar(50),
    date_of_birth date,
    gender varchar(10),
    phone varchar(20),
    address text,
    is_active boolean DEFAULT true,
    deleted_at timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE TABLE guardians (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name varchar(100) NOT NULL,
    last_name varchar(100) NOT NULL,
    relation_type varchar(20),
    phone varchar(20),
    created_at timestamptz DEFAULT now()
);

CREATE TABLE student_guardians (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    guardian_id uuid NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
    relationship varchar(30),
    is_primary boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    UNIQUE (student_id, guardian_id)
);

CREATE UNIQUE INDEX one_primary_guardian_per_student
ON student_guardians (student_id)
WHERE is_primary = true;

CREATE INDEX idx_student_guardians_student ON student_guardians(student_id);
CREATE INDEX idx_student_guardians_guardian ON student_guardians(guardian_id);


-- =========================
-- Enrollments (CORE)
-- =========================
CREATE TABLE enrollments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES students(id),
    section_id uuid NOT NULL REFERENCES sections(id),
    status varchar(20) DEFAULT 'Active'
        CHECK (status IN ('Active','Transferred','Withdrawn')),
    created_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX uq_active_enrollment
ON enrollments (student_id, section_id)
WHERE status = 'Active';

CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_enrollments_section ON enrollments(section_id);


-- =========================
-- Staff
-- =========================
CREATE TABLE staff (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid,
    staff_id_string varchar UNIQUE NOT NULL,
    first_name varchar NOT NULL,
    last_name varchar NOT NULL,
    middle_name varchar,
    role varchar NOT NULL
        CHECK (role IN ('admin', 'teacher', 'registrar')),
    department varchar,
    phone varchar,
    email varchar,
    gender varchar(10),
    photo_url text,
    hire_date date,
    national_id varchar,
    username varchar UNIQUE,
    is_active boolean DEFAULT true,
    deleted_at timestamptz,
    must_change_password boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_staff_role ON staff(role);
CREATE INDEX idx_staff_active ON staff(is_active);


-- =========================
-- ID Counters
-- =========================
CREATE TABLE id_counters (
    id_type text NOT NULL,
    year integer NOT NULL,
    seq integer DEFAULT 0,
    PRIMARY KEY (id_type, year)
);


-- =========================
-- Teaching Assignments (LIFECYCLE)
-- =========================
CREATE TABLE teaching_assignments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    grade_subject_id uuid NOT NULL REFERENCES grade_subject_schemes(id),
    section_id uuid NOT NULL REFERENCES sections(id),
    staff_id uuid NOT NULL REFERENCES staff(id),
    assigned_at timestamptz NOT NULL DEFAULT now(),
    ended_at timestamptz NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_by uuid NULL REFERENCES staff(id),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    CONSTRAINT chk_assignment_dates CHECK (ended_at IS NULL OR ended_at >= assigned_at)
);

CREATE UNIQUE INDEX uq_active_assignment
ON teaching_assignments (grade_subject_id, section_id)
WHERE is_active = true;

CREATE INDEX idx_assignment_section ON teaching_assignments(section_id);
CREATE INDEX idx_assignment_staff ON teaching_assignments(staff_id);
CREATE INDEX idx_assignment_grade_subject ON teaching_assignments(grade_subject_id);
CREATE INDEX idx_assignment_active ON teaching_assignments(is_active);


-- =========================
-- Marks
-- =========================
CREATE TABLE marks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id uuid NOT NULL REFERENCES enrollments(id),
    teaching_assignment_id uuid NOT NULL REFERENCES teaching_assignments(id),
    component_id uuid NOT NULL REFERENCES assessment_components(id),
    term_id uuid NOT NULL REFERENCES terms(id),
    raw_score numeric(5,2),
    mark_status varchar(20) CHECK (mark_status IN ('ABSENT')),
    created_by uuid NOT NULL REFERENCES staff(id),
    updated_by uuid REFERENCES staff(id),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    CONSTRAINT chk_absent_no_score CHECK (mark_status != 'ABSENT' OR raw_score IS NULL),
    UNIQUE (enrollment_id, teaching_assignment_id, component_id, term_id)
);

CREATE INDEX idx_marks_enrollment ON marks(enrollment_id);
CREATE INDEX idx_marks_term ON marks(term_id);


-- =========================
-- Enrollment Results (YEARLY)
-- =========================
CREATE TABLE enrollment_results (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id uuid NOT NULL UNIQUE REFERENCES enrollments(id),
    final_average numeric(5,2),
    recommended_outcome varchar(20) NOT NULL
        CHECK (recommended_outcome IN ('PROMOTED', 'REPEATED', 'FINISHED')),
    official_outcome varchar(20) NOT NULL
        CHECK (official_outcome IN ('PROMOTED', 'REPEATED', 'FINISHED')),
    decided_by uuid NULL REFERENCES staff(id),
    decided_at timestamptz DEFAULT now(),
    remarks text NULL,
    created_at timestamptz DEFAULT now()
);


-- =========================
-- Term Results (SNAPSHOT)
-- =========================
CREATE TABLE student_term_results (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id uuid NOT NULL REFERENCES enrollments(id),
    student_id uuid NOT NULL REFERENCES students(id),
    section_id uuid NOT NULL REFERENCES sections(id),
    term_id uuid NOT NULL REFERENCES terms(id),
    academic_year_id uuid NOT NULL REFERENCES academic_years(id),
    average numeric(5,2) NOT NULL,
    rank integer NOT NULL,
    total_subjects integer NOT NULL,
    subjects_snapshot jsonb DEFAULT '[]'::jsonb,
    finalized_at timestamptz NOT NULL DEFAULT now(),
    finalized_by uuid NOT NULL,
    UNIQUE (enrollment_id, term_id)
);

CREATE INDEX idx_term_results_section_term
ON student_term_results(section_id, term_id);

CREATE INDEX idx_term_results_student
ON student_term_results(student_id);
