CREATE OR REPLACE VIEW vw_student_subject_totals AS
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
   AND m.teaching_assignment_id = ta.id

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