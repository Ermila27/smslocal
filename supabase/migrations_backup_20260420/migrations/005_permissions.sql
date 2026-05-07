-- 005_permissions.sql: Grants for anon/authenticated
SET search_path TO public;

REVOKE USAGE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO service_role;

-- Function grants
GRANT ALL ON FUNCTION activate_academic_year(uuid) TO anon;
GRANT ALL ON FUNCTION activate_academic_year(uuid) TO authenticated;
GRANT ALL ON FUNCTION activate_academic_year(uuid) TO service_role;

GRANT ALL ON FUNCTION create_term(uuid, integer) TO anon;
GRANT ALL ON FUNCTION create_term(uuid, integer) TO authenticated;
GRANT ALL ON FUNCTION create_term(uuid, integer) TO service_role;

GRANT ALL ON FUNCTION transition_academic_year_status(uuid, varchar) TO anon;
GRANT ALL ON FUNCTION transition_academic_year_status(uuid, varchar) TO authenticated;
GRANT ALL ON FUNCTION transition_academic_year_status(uuid, varchar) TO service_role;

GRANT ALL ON FUNCTION transition_term_status(uuid, varchar) TO anon;
GRANT ALL ON FUNCTION transition_term_status(uuid, varchar) TO authenticated;
GRANT ALL ON FUNCTION transition_term_status(uuid, varchar) TO service_role;

GRANT ALL ON FUNCTION generate_staff_id() TO anon;
GRANT ALL ON FUNCTION generate_staff_id() TO authenticated;
GRANT ALL ON FUNCTION generate_staff_id() TO service_role;

GRANT ALL ON FUNCTION generate_student_id() TO anon;
GRANT ALL ON FUNCTION generate_student_id() TO authenticated;
GRANT ALL ON FUNCTION generate_student_id() TO service_role;

GRANT ALL ON FUNCTION set_updated_at() TO anon;
GRANT ALL ON FUNCTION set_updated_at() TO authenticated;
GRANT ALL ON FUNCTION set_updated_at() TO service_role;

GRANT ALL ON FUNCTION validate_mark_score() TO anon;
GRANT ALL ON FUNCTION validate_mark_score() TO authenticated;
GRANT ALL ON FUNCTION validate_mark_score() TO service_role;

-- Table grants
GRANT ALL ON TABLE academic_years TO anon;
GRANT ALL ON TABLE academic_years TO authenticated;
GRANT ALL ON TABLE academic_years TO service_role;

GRANT ALL ON TABLE terms TO anon;
GRANT ALL ON TABLE terms TO authenticated;
GRANT ALL ON TABLE terms TO service_role;

GRANT ALL ON TABLE assessment_components TO anon;
GRANT ALL ON TABLE assessment_components TO authenticated;
GRANT ALL ON TABLE assessment_components TO service_role;

GRANT ALL ON TABLE assessment_schemes TO anon;
GRANT ALL ON TABLE assessment_schemes TO authenticated;
GRANT ALL ON TABLE assessment_schemes TO service_role;

GRANT ALL ON TABLE assignments TO anon;
GRANT ALL ON TABLE assignments TO authenticated;
GRANT ALL ON TABLE assignments TO service_role;

GRANT ALL ON TABLE enrollments TO anon;
GRANT ALL ON TABLE enrollments TO authenticated;
GRANT ALL ON TABLE enrollments TO service_role;

GRANT ALL ON TABLE grade_subject_schemes TO anon;
GRANT ALL ON TABLE grade_subject_schemes TO authenticated;
GRANT ALL ON TABLE grade_subject_schemes TO service_role;

GRANT ALL ON TABLE grades TO anon;
GRANT ALL ON TABLE grades TO authenticated;
GRANT ALL ON TABLE grades TO service_role;

GRANT ALL ON TABLE guardians TO anon;
GRANT ALL ON TABLE guardians TO authenticated;
GRANT ALL ON TABLE guardians TO service_role;

GRANT ALL ON TABLE id_counters TO anon;
GRANT ALL ON TABLE id_counters TO authenticated;
GRANT ALL ON TABLE id_counters TO service_role;

GRANT ALL ON TABLE marks TO anon;
GRANT ALL ON TABLE marks TO authenticated;
GRANT ALL ON TABLE marks TO service_role;

GRANT ALL ON TABLE sections TO anon;
GRANT ALL ON TABLE sections TO authenticated;
GRANT ALL ON TABLE sections TO service_role;

GRANT ALL ON TABLE staff TO anon;
GRANT ALL ON TABLE staff TO authenticated;
GRANT ALL ON TABLE staff TO service_role;

GRANT ALL ON TABLE student_guardians TO anon;
GRANT ALL ON TABLE student_guardians TO authenticated;
GRANT ALL ON TABLE student_guardians TO service_role;

GRANT ALL ON TABLE students TO anon;
GRANT ALL ON TABLE students TO authenticated;
GRANT ALL ON TABLE students TO service_role;

GRANT ALL ON TABLE subjects TO anon;
GRANT ALL ON TABLE subjects TO authenticated;
GRANT ALL ON TABLE subjects TO service_role;

GRANT ALL ON TABLE academic_years_with_stats TO anon;
GRANT ALL ON TABLE academic_years_with_stats TO authenticated;
GRANT ALL ON TABLE academic_years_with_stats TO service_role;

GRANT ALL ON TABLE section_status_summary TO anon;
GRANT ALL ON TABLE section_status_summary TO authenticated;
GRANT ALL ON TABLE section_status_summary TO service_role;

-- Default privileges
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;