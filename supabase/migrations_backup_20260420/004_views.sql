-- =========================================
-- VIEWS: Read-only summary views
-- =========================================

CREATE OR REPLACE VIEW section_status_summary AS
SELECT 
    s.id as section_id,
    s.label as section_name,
    g.level_name,
    s.max_capacity,
    COUNT(e.id)::INT as current_students,
    (s.max_capacity - COUNT(e.id))::INT as remaining_spots,
    CASE 
        WHEN COUNT(e.id) >= s.max_capacity THEN 'Over Capacity'
        WHEN COUNT(e.id) >= s.max_capacity * 0.9 THEN 'Near Full'
        ELSE 'Normal'
    END as status
FROM sections s
JOIN grades g ON s.grade_id = g.id
LEFT JOIN enrollments e ON s.id = e.section_id AND e.status = 'Current'
GROUP BY s.id, s.label, g.level_name, s.max_capacity;