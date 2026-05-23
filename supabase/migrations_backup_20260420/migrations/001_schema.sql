SET search_path TO public;
-- =========================
-- Academic Years
-- =========================
CREATE TABLE academic_years (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    label varchar(50) NOT NULL UNIQUE,

    is_current boolean DEFAULT false,

    status varchar(20) NOT NULL DEFAULT 'PLANNING'
        CHECK (
            status IN (
                'PLANNING',
                'REGISTRATION',
                'ACTIVE',
                'FINALIZED',
                'ARCHIVED'
            )
        ),

    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Only ONE current year
CREATE UNIQUE INDEX idx_one_current_year
ON academic_years (is_current)
WHERE is_current = true;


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


-- =========================
-- Subjects (GLOBAL)
-- =========================
CREATE TABLE subjects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(100) NOT NULL,
    code varchar(10) UNIQUE,
    category varchar(30) DEFAULT 'other',
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Optional but useful lookup
CREATE INDEX idx_subjects_name ON subjects(name);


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

    -- prevent duplicates per year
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

    grade_id uuid NOT NULL
        REFERENCES grades(id) ON DELETE RESTRICT,

    subject_id uuid NOT NULL
        REFERENCES subjects(id) ON DELETE RESTRICT,

    scheme_id uuid NOT NULL
        REFERENCES assessment_schemes(id) ON DELETE RESTRICT,

    academic_year_id uuid NOT NULL
        REFERENCES academic_years(id) ON DELETE CASCADE,

    is_optional boolean DEFAULT false,
    is_active boolean DEFAULT true,

    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),

    -- ONE subject per grade per year
    UNIQUE (grade_id, subject_id, academic_year_id)
);

-- Only ONE active mapping

CREATE INDEX idx_gss_grade ON grade_subject_schemes(grade_id);
CREATE INDEX idx_gss_subject ON grade_subject_schemes(subject_id);

CREATE INDEX idx_gss_year 
ON grade_subject_schemes(academic_year_id);

CREATE INDEX idx_gss_grade_year 
ON grade_subject_schemes(grade_id, academic_year_id);

CREATE INDEX idx_gss_subject_year 
ON grade_subject_schemes(subject_id, academic_year_id);


-- =========================
-- Students / Guardians
-- =========================
CREATE TABLE students (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id uuid NULL, -- optional login link

    student_id varchar(20) NOT NULL UNIQUE, -- human-readable ID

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

    relationship varchar(30), -- father, mother, uncle, etc
    is_primary boolean DEFAULT false,

    created_at timestamptz DEFAULT now(),

    UNIQUE (student_id, guardian_id)
);

CREATE UNIQUE INDEX one_primary_guardian_per_student
ON student_guardians (student_id)
WHERE is_primary = true;

CREATE INDEX idx_student_guardians_student 
ON student_guardians(student_id);

CREATE INDEX idx_student_guardians_guardian 
ON student_guardians(guardian_id);


-- =========================
-- Enrollments (CORE)
-- =========================
CREATE TABLE enrollments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES students(id),
    section_id uuid NOT NULL REFERENCES sections(id),
    status varchar(20) DEFAULT 'Active'
        CHECK (status IN ('Active','Transferred','Withdrawn')),
    created_at timestamptz DEFAULT now(),

    -- prevents duplicate enrollment
    UNIQUE (student_id, section_id)
);
/* for later check status status varchar(20)
CHECK (
  status IN (
    'ACTIVE',
    'COMPLETED',
    'LEFT'
  )
)*/

CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_enrollments_section ON enrollments(section_id);


-- =========================
-- Assignments
-- =========================
CREATE TABLE public.teaching_assignments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    grade_subject_id uuid NOT NULL REFERENCES public.grade_subject_schemes(id),
    section_id uuid NOT NULL REFERENCES public.sections(id),
    term_id uuid NOT NULL REFERENCES public.terms(id) ON DELETE CASCADE,

    staff_id uuid NOT NULL,

    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),

    created_by uuid,

    UNIQUE (term_id, grade_subject_id, section_id) 
);

CREATE INDEX idx_assignments_section ON teaching_assignments(section_id);
CREATE INDEX idx_assignments_term ON teaching_assignments(term_id);


-- =========================
-- Marks
-- =========================
CREATE TABLE marks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id uuid NOT NULL REFERENCES enrollments(id),
    teaching_assignment_id uuid NOT NULL REFERENCES teaching_assignments(id),
    component_id uuid NOT NULL REFERENCES assessment_components(id),
    raw_score numeric(5,2),
    created_at timestamptz DEFAULT now(),

    UNIQUE (enrollment_id, teaching_assignment_id, component_id)
);

CREATE INDEX idx_marks_enrollment ON marks(enrollment_id);


-- =========================
-- ID Counters
-- =========================
CREATE TABLE id_counters (
    id_type TEXT NOT NULL,
    year_id uuid NOT NULL REFERENCES academic_years(id),
    seq integer DEFAULT 0,
    PRIMARY KEY (id_type, year_id)
);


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

    role varchar NOT NULL,
    department varchar,

    phone varchar,
    national_id varchar,

    username varchar UNIQUE,

    is_active boolean DEFAULT true,
    deleted_at timestamptz,

    must_change_password boolean DEFAULT true,

    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);



grade is not tied to year it is just school level asset not belong to year GLOBAL GRADES is the correct design. students.user_id is uuid NULL with no FK constraint to auth.users for student table we are not setup auth we come later

The enrollments table unique constraint (student_id, section_id) prevents re-enrolling the same student in the same section, even if they were withdrawn. Should consider a partial unique index WHERE status = 'Active' instead.

generate_staff_id and  generate_student_id  must use new table id_counter not need wrong way so if the function may need adjustment to fit for the table
schema see id counter new table schem that is the correct one_primary_guardian_per_student

seed_grade_level (lines 257-305): Again references academic_year_id on grades table which doesn't exist. same grade not need year 
section_status_summary doesn't filter by academic_year_id, so may be need adjustment

stream_type to grade_subject_schemes which has a UNIQUE constraint on (grade_id, subject_id, academic_year_id). If the same subject can be offered to both natural and social streams, then the unique constraint needs to include stream_type. Otherwise you can't have "Mathematics" for both natural and social in the same grade/year. This is likely a design flaw but might be  yes one subject may be shard by both natual and social stuent so it need fix
007_add_iscore_columninsubjecttable.sql just we have no data in prodjction safe to overite b/c db have no data



008_update_staff.sql
- Adding email column without UNIQUE constraint could lead to duplicates.
just consider email just simple for now we don't use it for identifer it just to be place only not must to have
010_update_idcounter.sql so we may adjust the fun to use new column
011_creating_enrollment_result_table.sql it just to carry final term result fof stuen 

The marks_teaching_assignment_id_fkey constraint is dropped and re-added. This works but is risky with CASCAD i don't got it i need 
i don't got this totaly ALTER TABLE marks
ADD CONSTRAINT marks_teaching_assignment_id_fkey
FOREIGN KEY (teaching_assignment_id)
REFERENCES teaching_assignments(id); b/c makr tale is not more depnd on teacher id  pls mark is not tied to teacer id i need clean expalination

_vw_student_subject_totals.sql this  

b/c mark is not carry teachign assigment the view is almost not correct 

so i need clar explainaionn for mark table how view work 