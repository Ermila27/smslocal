-- 004_views.sql: Views
SET search_path TO public;

CREATE OR REPLACE VIEW academic_years_with_stats AS
SELECT ay.id, ay.label, ay.status, ay.is_current, ay.created_at, ay.updated_at,
  (SELECT count(*) FROM terms t WHERE t.academic_year_id = ay.id) AS terms_count
FROM academic_years ay;

CREATE OR REPLACE VIEW section_status_summary AS
SELECT s.id AS section_id, s.label AS section_name, g.level_name, s.max_capacity,
  count(e.id)::integer AS current_students,
  (s.max_capacity - count(e.id))::integer AS remaining_spots,
  CASE
    WHEN count(e.id) >= s.max_capacity THEN 'Over Capacity'
    WHEN count(e.id)::numeric >= s.max_capacity * 0.9 THEN 'Near Full'
    ELSE 'Normal'
  END AS status
FROM sections s
JOIN grades g ON s.grade_id = g.id
LEFT JOIN enrollments e ON s.id = e.section_id AND e.status = 'Current'
GROUP BY s.id, s.label, g.level_name, s.max_capacity;