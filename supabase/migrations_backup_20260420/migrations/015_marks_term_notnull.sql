-- ==========================================
-- 015: Marks term_id NOT NULL + Auto-lock
-- ==========================================

-- 1. Backfill marks.term_id for existing NULL rows
--    Determines academic year via enrollment → section → academic_year_id,
--    then assigns the first term (lowest term_number) for that year.
UPDATE marks m
SET term_id = subq.term_id
FROM (
    SELECT DISTINCT ON (m2.id)
        m2.id AS mark_id,
        t.id AS term_id
    FROM marks m2
    INNER JOIN enrollments e ON e.id = m2.enrollment_id
    INNER JOIN sections s ON s.id = e.section_id
    INNER JOIN terms t ON t.academic_year_id = s.academic_year_id
    WHERE m2.term_id IS NULL
    ORDER BY m2.id, t.term_number ASC
) subq
WHERE m.id = subq.mark_id
  AND m.term_id IS NULL;

-- 2. Make term_id required
ALTER TABLE marks
ALTER COLUMN term_id SET NOT NULL;

-- 3. Add index on term_id for grading queries
CREATE INDEX IF NOT EXISTS idx_marks_term ON marks(term_id);

-- 4. Add updated_at column to marks for basic audit trail
ALTER TABLE marks
ADD COLUMN updated_at timestamptz DEFAULT now();

-- 5. Auto-lock term when status transitions to closed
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
        RAISE EXCEPTION 'Invalid transition: % -> %', v_current_status, p_new_status;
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
