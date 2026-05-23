-- ==========================================
-- 016: Refactor marks — remove teacher ownership
-- Marks are institutional records, not teacher-owned.
-- ==========================================

-- 1. Drop old unique constraint (included teaching_assignment_id)
ALTER TABLE marks
DROP CONSTRAINT IF EXISTS uq_marks_unique;

-- 2. Add audit columns as nullable initially so we can backfill
ALTER TABLE marks
ADD COLUMN created_by uuid REFERENCES staff(id),
ADD COLUMN updated_by uuid REFERENCES staff(id);

-- 3. Backfill created_by from the teaching_assignment's teacher (best-effort inference)
UPDATE marks m
SET created_by = ta.staff_id
FROM teaching_assignments ta
WHERE ta.id = m.teaching_assignment_id;

-- 4. Deduplicate: same (enrollment, component, term) may exist under different TAs.
--    Keep the row with the lowest id per group.
DELETE FROM marks
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (
      PARTITION BY enrollment_id, component_id, term_id
      ORDER BY id
    ) AS rn
    FROM marks
  ) sub
  WHERE rn > 1
);

-- 5. Mark created_by NOT NULL now that backfill + dedup is done
ALTER TABLE marks
ALTER COLUMN created_by SET NOT NULL;

-- 6. Replace view FIRST to break dependency on teaching_assignment_id column
--    before we drop it.
DROP VIEW IF EXISTS vw_student_subject_totals;

CREATE VIEW vw_student_subject_totals AS
SELECT
    -- Student Identifiers
    s.id AS student_id,
    e.id AS enrollment_id,
    TRIM(CONCAT(
        COALESCE(s.first_name, ''), ' ',
        COALESCE(s.father_name, ''), ' ',
        COALESCE(s.grand_father_name, '')
    )) AS student_full_name,

    -- Academic Boundaries
    t.id AS term_id,
    ay.id AS academic_year_id,

    -- Section Information
    sec.id AS section_id,
    sec.label AS section_label,

    -- Subject Information
    sub.id AS subject_id,
    sub.name AS subject_name,

    -- Teaching Assignment Context
    ta.id AS teaching_assignment_id,

    -- Final Computed Weighted Total (Safe and Fault-Tolerant)
    ROUND(
        SUM(
            CASE
                -- ABSENT or explicit NULL score evaluates safely to zero contribution
                WHEN m.mark_status = 'ABSENT' THEN 0
                WHEN m.raw_score IS NULL THEN 0

                -- Guarded division calculation prevents zero-division crashes
                ELSE (
                    (m.raw_score / NULLIF(ac.max_mark, 0))
                    * ac.weight_percentage
                )
            END
        ),
        2
    ) AS final_score

-- Start with the root structural records so no student disappears
FROM enrollments e

INNER JOIN students s
    ON s.id = e.student_id

-- Bridge through section allocations to reach assignment matrices
INNER JOIN sections sec
    ON sec.id = e.section_id

INNER JOIN academic_years ay
    ON ay.id = sec.academic_year_id

INNER JOIN teaching_assignments ta
    ON ta.section_id = sec.id

INNER JOIN grade_subject_schemes gss
    ON gss.id = ta.grade_subject_id

INNER JOIN subjects sub
    ON sub.id = gss.subject_id

-- Use LEFT JOIN on transactional tables so rows exist before grades are put in
LEFT JOIN marks m
    ON m.enrollment_id = e.id

-- Terms and Component configurations follow the marks join path safely
LEFT JOIN assessment_components ac
    ON ac.id = m.component_id

LEFT JOIN terms t
    ON t.id = m.term_id

GROUP BY
    s.id,
    e.id,
    s.first_name,
    s.father_name,
    s.grand_father_name,
    t.id,
    ay.id,
    sec.id,
    sec.label,
    sub.id,
    sub.name,
    ta.id;

-- 7. Remove teaching_assignment_id from marks (view no longer depends on it)
ALTER TABLE marks
DROP COLUMN teaching_assignment_id;

-- 8. Add new unique constraint (mark identity = enrollment + component + term)
ALTER TABLE marks
ADD CONSTRAINT uq_marks_unique
UNIQUE (enrollment_id, component_id, term_id);

-- 9. Trigger: preserve created_by on update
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

CREATE TRIGGER trg_preserve_mark_created_by
    BEFORE UPDATE ON marks
    FOR EACH ROW
    EXECUTE FUNCTION public.preserve_mark_created_by();

-- ================================================================
-- 10. ENFORCE STRICT YEAR STATUS SEQUENCE
--     PLANNING → REGISTRATION → ACTIVE → FINALIZED → ARCHIVED
-- ================================================================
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

    -- 2. STRICT SEQUENCE VALIDATION (forward only)
    IF NOT (
        (v_current_status = 'PLANNING' AND p_new_status = 'REGISTRATION') OR
        (v_current_status = 'REGISTRATION' AND p_new_status = 'ACTIVE') OR
        (v_current_status = 'ACTIVE' AND p_new_status = 'FINALIZED') OR
        (v_current_status = 'FINALIZED' AND p_new_status = 'ARCHIVED')
    ) THEN
        RAISE EXCEPTION 'Invalid year transition: % → %', v_current_status, p_new_status;
    END IF;

    -- 3. SETUP CHECKS
    IF p_new_status = 'REGISTRATION' THEN
        IF NOT fn_can_open_registration(p_year_id) THEN
            RAISE EXCEPTION 'Cannot open registration. Define at least 1 term.';
        END IF;
    ELSIF p_new_status = 'ACTIVE' THEN
        IF NOT EXISTS (
            SELECT 1 FROM sections WHERE academic_year_id = p_year_id
        ) THEN
            RAISE EXCEPTION 'Cannot activate. No sections created.';
        END IF;
    END IF;

    -- 4. APPLY TRANSITION
    IF p_new_status = 'ACTIVE' THEN
        UPDATE academic_years SET is_current = false;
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

-- ================================================================
-- 11. DB-LEVEL UNIQUE CONSTRAINTS FOR YEARS
-- ================================================================

-- Dedup ACTIVE: keep the one with is_current=true, or the newest
WITH keep AS (
    SELECT id FROM academic_years
    WHERE status = 'ACTIVE'
    ORDER BY is_current DESC, created_at DESC
    LIMIT 1
)
DELETE FROM academic_years a
WHERE status = 'ACTIVE'
  AND a.id NOT IN (SELECT id FROM keep)
  AND (SELECT COUNT(*) FROM academic_years WHERE status = 'ACTIVE') > 1;

-- Dedup REGISTRATION: keep the newest
WITH keep AS (
    SELECT id FROM academic_years
    WHERE status = 'REGISTRATION'
    ORDER BY created_at DESC
    LIMIT 1
)
DELETE FROM academic_years a
WHERE status = 'REGISTRATION'
  AND a.id NOT IN (SELECT id FROM keep)
  AND (SELECT COUNT(*) FROM academic_years WHERE status = 'REGISTRATION') > 1;

CREATE UNIQUE INDEX idx_one_active_year
ON academic_years (status)
WHERE status = 'ACTIVE';

CREATE UNIQUE INDEX idx_one_registration_year
ON academic_years (status)
WHERE status = 'REGISTRATION';

-- ================================================================
-- 12. DB-LEVEL UNIQUE CONSTRAINT FOR TERMS
--     Only one active term per academic year
-- ================================================================

-- Dedup: if multiple active terms in same year, keep highest term_number
DELETE FROM terms
WHERE status = 'active'
  AND id IN (
    SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY academic_year_id
            ORDER BY term_number DESC
        ) AS rn
        FROM terms WHERE status = 'active'
    ) sub WHERE rn > 1
  );

CREATE UNIQUE INDEX idx_one_active_term_per_year
ON terms (academic_year_id, status)
WHERE status = 'active';

-- ================================================================
-- 13. FIX MISSING FK ON teaching_assignments.staff_id
-- ================================================================

-- Remove orphaned assignments (point to non-existent staff)
DELETE FROM teaching_assignments
WHERE staff_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM staff WHERE staff.id = teaching_assignments.staff_id);

ALTER TABLE teaching_assignments
ADD CONSTRAINT fk_teaching_assignments_staff
FOREIGN KEY (staff_id)
REFERENCES staff(id);
