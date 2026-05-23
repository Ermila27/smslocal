-- ============================================
-- Section Capacity Summary
-- ============================================
CREATE OR REPLACE VIEW public.section_status_summary AS
SELECT
    s.id AS section_id,
    s.label AS section_name,
    g.level_name,
    s.max_capacity,
    s.academic_year_id,
    COUNT(e.id) AS current_students,
    (s.max_capacity - COUNT(e.id)) AS remaining_spots,
    CASE
        WHEN COUNT(e.id) > s.max_capacity THEN 'Over Capacity'
        WHEN COUNT(e.id) >= s.max_capacity * 0.9 THEN 'Near Full'
        ELSE 'Normal'
    END AS status
FROM public.sections s
JOIN public.grades g ON s.grade_id = g.id
LEFT JOIN public.enrollments e
    ON s.id = e.section_id AND e.status = 'Active'
GROUP BY s.id, s.label, g.level_name, s.max_capacity, s.academic_year_id;


-- ============================================
-- Student Subject Totals (weighted scores)
-- ============================================
CREATE OR REPLACE VIEW public.vw_student_subject_totals AS
SELECT
    s.id AS student_id,
    e.id AS enrollment_id,
    TRIM(CONCAT(
        COALESCE(s.first_name, ''), ' ',
        COALESCE(s.father_name, ''), ' ',
        COALESCE(s.grand_father_name, '')
    )) AS student_full_name,
    m.term_id AS term_id,
    ay.id AS academic_year_id,
    sec.id AS section_id,
    sec.label AS section_label,
    sub.id AS subject_id,
    sub.name AS subject_name,
    ta.id AS teaching_assignment_id,
    ROUND(
        SUM(
            CASE
                WHEN m.mark_status = 'ABSENT' THEN 0
                WHEN m.raw_score IS NULL THEN 0
                ELSE (m.raw_score / NULLIF(ac.max_mark, 0)) * ac.weight_percentage
            END
        ),
        2
    ) AS final_score
FROM enrollments e
INNER JOIN students s ON s.id = e.student_id
INNER JOIN sections sec ON sec.id = e.section_id
INNER JOIN academic_years ay ON ay.id = sec.academic_year_id
INNER JOIN teaching_assignments ta ON ta.section_id = sec.id
INNER JOIN grade_subject_schemes gss ON gss.id = ta.grade_subject_id
INNER JOIN subjects sub ON sub.id = gss.subject_id
LEFT JOIN marks m
    ON m.enrollment_id = e.id
    AND m.teaching_assignment_id = ta.id
LEFT JOIN assessment_components ac ON ac.id = m.component_id
GROUP BY
    s.id, e.id, s.first_name, s.father_name, s.grand_father_name,
    m.term_id, ay.id, sec.id, sec.label, sub.id, sub.name, ta.id;
