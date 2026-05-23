-- =========================================
-- 002_permissions_phase1_simple.sql
-- Simple & Safe Permissions for Phase 1
-- All RLS disabled + full access for authenticated users
-- =========================================

-- 1. Grant basic schema access
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO anon;

-- 2. Give full access to authenticated users (this is what you need)
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- 3. Minimal read access for anon (safe default)
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- 4. Set default privileges for any future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON TABLES TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT SELECT ON TABLES TO anon;

-- 5. DISABLE RLS on ALL tables (consistent - no mix)
ALTER TABLE staff DISABLE ROW LEVEL SECURITY;
ALTER TABLE students DISABLE ROW LEVEL SECURITY;
ALTER TABLE academic_years DISABLE ROW LEVEL SECURITY;
ALTER TABLE terms DISABLE ROW LEVEL SECURITY;
ALTER TABLE grades DISABLE ROW LEVEL SECURITY;
ALTER TABLE sections DISABLE ROW LEVEL SECURITY;
ALTER TABLE subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_schemes DISABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_components DISABLE ROW LEVEL SECURITY;
ALTER TABLE grade_subject_schemes DISABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments DISABLE ROW LEVEL SECURITY;
ALTER TABLE assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE marks DISABLE ROW LEVEL SECURITY;
ALTER TABLE id_counters DISABLE ROW LEVEL SECURITY;   -- important for your new ID generator

-- 6. Make sure service_role has full access (used by your admin actions)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;