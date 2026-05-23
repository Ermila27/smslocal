-- Add term reference
ALTER TABLE marks
ADD COLUMN term_id uuid
REFERENCES terms(id);

-- Make term required after backfilling if needed
-- ALTER TABLE marks
-- ALTER COLUMN term_id SET NOT NULL;


-- Add simple absence status
ALTER TABLE marks
ADD COLUMN mark_status varchar(20)
CHECK (
    mark_status IN ('ABSENT')
);


-- Remove old uniqueness
ALTER TABLE marks
DROP CONSTRAINT marks_enrollment_id_teaching_assignment_id_component_id_key;


-- Add new uniqueness including term
ALTER TABLE marks
ADD CONSTRAINT uq_marks_unique
UNIQUE (
    enrollment_id,
    teaching_assignment_id,
    component_id,
    term_id
);