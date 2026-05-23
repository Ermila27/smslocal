CREATE TABLE student_term_results (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    -- identity
    enrollment_id uuid NOT NULL REFERENCES enrollments(id),
    student_id uuid NOT NULL REFERENCES students(id),

    section_id uuid NOT NULL REFERENCES sections(id),
    term_id uuid NOT NULL REFERENCES terms(id),

    academic_year_id uuid NOT NULL REFERENCES academic_years(id),

    -- computed results
    average numeric(5,2) NOT NULL,
    rank integer NOT NULL,

    total_subjects integer NOT NULL,

    -- optional traceability (VERY IMPORTANT)
    subjects_snapshot jsonb DEFAULT '[]'::jsonb,

    -- finalization metadata
    finalized_at timestamptz NOT NULL DEFAULT now(),
    finalized_by uuid NOT NULL,

    -- safety: prevent duplicates
    UNIQUE (enrollment_id, term_id)
);

CREATE INDEX idx_term_results_section_term
ON student_term_results(section_id, term_id);

CREATE INDEX idx_term_results_student
ON student_term_results(student_id);







CREATE OR REPLACE FUNCTION finalize_term_results(
    p_section_id uuid,
    p_term_id uuid,
    p_finalized_by uuid
)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN

    -- =========================================
    -- 1. SAFETY CHECK: term must be closed
    -- =========================================
    IF NOT EXISTS (
        SELECT 1 FROM terms
        WHERE id = p_term_id
        AND status = 'CLOSED'
    ) THEN
        RAISE EXCEPTION 'TERM_NOT_CLOSED';
    END IF;

    -- =========================================
    -- 2. REMOVE PREVIOUS SNAPSHOT (IDEMPOTENCY)
    -- =========================================
    DELETE FROM student_term_results
    WHERE section_id = p_section_id
      AND term_id = p_term_id;

    -- =========================================
    -- 3. BUILD AGGREGATED RESULTS FROM VIEW
    -- =========================================
    WITH subject_scores AS (
        SELECT
            enrollment_id,
            student_id,
            student_full_name,
            section_id,
            section_label,
            term_id,
            academic_year_id,
            subject_id,
            subject_name,
            MAX(final_score) AS final_score
        FROM vw_student_subject_totals
        WHERE section_id = p_section_id
          AND term_id = p_term_id
        GROUP BY
            enrollment_id,
            student_id,
            student_full_name,
            section_id,
            section_label,
            term_id,
            academic_year_id,
            subject_id,
            subject_name
    ),

    student_averages AS (
        SELECT
            enrollment_id,
            student_id,
            section_id,
            term_id,
            academic_year_id,

            AVG(final_score) AS average,
            COUNT(DISTINCT subject_id) AS total_subjects

        FROM subject_scores
        GROUP BY
            enrollment_id,
            student_id,
            section_id,
            term_id,
            academic_year_id
    ),

    ranked AS (
        SELECT
            *,
            RANK() OVER (ORDER BY average DESC) AS rank
        FROM student_averages
    )

    -- =========================================
    -- 4. INSERT FINAL SNAPSHOT
    -- =========================================
    INSERT INTO student_term_results (
        enrollment_id,
        student_id,
        section_id,
        term_id,
        academic_year_id,
        average,
        rank,
        total_subjects,
        subjects_snapshot,
        finalized_by,
        finalized_at
    )
    SELECT
        r.enrollment_id,
        r.student_id,
        r.section_id,
        r.term_id,
        r.academic_year_id,
        ROUND(r.average, 2),
        r.rank,
        r.total_subjects,

        -- lightweight traceability (optional)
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

        p_finalized_by,
        now()

    FROM ranked r
    LEFT JOIN subject_scores ss
        ON ss.student_id = r.student_id
        AND ss.enrollment_id = r.enrollment_id
    GROUP BY
        r.enrollment_id,
        r.student_id,
        r.section_id,
        r.term_id,
        r.academic_year_id,
        r.average,
        r.rank,
        r.total_subjects;

    -- =========================================
    -- 5. MARK TERM AS FINALIZED
    -- =========================================
    UPDATE terms
    SET status = 'FINALIZED'
    WHERE id = p_term_id;

END;
$$;