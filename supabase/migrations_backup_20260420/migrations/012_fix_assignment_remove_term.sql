-- ==========================================
-- Teaching Assignments (lifecycle model)
-- ==========================================
-- Drops old term-based table, creates
-- historical lifecycle version.
-- Safe: no production data.

DROP TABLE IF EXISTS teaching_assignments CASCADE;

CREATE TABLE teaching_assignments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    grade_subject_id uuid NOT NULL
        REFERENCES grade_subject_schemes(id),

    section_id uuid NOT NULL
        REFERENCES sections(id), 

    staff_id uuid NOT NULL
        REFERENCES staff(id),

    -- assignment lifecycle
    assigned_at timestamptz NOT NULL DEFAULT now(),

    ended_at timestamptz NULL,

    is_active boolean NOT NULL DEFAULT true,

    created_by uuid NULL
        REFERENCES staff(id),

    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Only ONE active teacher
-- per subject + section

CREATE UNIQUE INDEX uq_active_assignment
ON teaching_assignments (
    grade_subject_id,
    section_id
)
WHERE is_active = true;

CREATE INDEX idx_assignment_section
ON teaching_assignments(section_id);

CREATE INDEX idx_assignment_staff
ON teaching_assignments(staff_id);

CREATE INDEX idx_assignment_grade_subject
ON teaching_assignments(grade_subject_id);

CREATE INDEX idx_assignment_active
ON teaching_assignments(is_active);

-- Re-create FK on marks (dropped by CASCADE above)
ALTER TABLE marks
DROP CONSTRAINT IF EXISTS marks_teaching_assignment_id_fkey;

ALTER TABLE marks
ADD CONSTRAINT marks_teaching_assignment_id_fkey
FOREIGN KEY (teaching_assignment_id)
REFERENCES teaching_assignments(id);