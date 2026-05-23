CREATE OR REPLACE VIEW public.section_status_summary AS
SELECT 
    s.id AS section_id,
    s.label AS section_name,
    g.level_name,
    s.max_capacity,

    COUNT(e.id) AS current_students,

    (s.max_capacity - COUNT(e.id)) AS remaining_spots,

    CASE
        WHEN COUNT(e.id) >= s.max_capacity THEN 'Over Capacity'
        WHEN COUNT(e.id) >= s.max_capacity * 0.9 THEN 'Near Full'
        ELSE 'Normal'
    END AS status

FROM public.sections s
JOIN public.grades g 
    ON s.grade_id = g.id

LEFT JOIN public.enrollments e 
    ON s.id = e.section_id 
   AND e.status = 'Active'

GROUP BY 
    s.id, 
    s.label, 
    g.level_name, 
    s.max_capacity;