-- =========================================
-- FIX_PERMISSION: Complete Reset (20260414101531)
-- Run this ONCE to fix all permission issues
-- =========================================

-- 1. Reset Schema Ownership
ALTER SCHEMA public OWNER TO postgres;

-- 2. Grant Schema Usage to ALL Supabase Roles
GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;

-- 3. Grant Usage on extensions schema (needed for uuid-ossp)
GRANT USAGE ON SCHEMA extensions TO anon;
GRANT USAGE ON SCHEMA extensions TO authenticated;
GRANT USAGE ON SCHEMA extensions TO service_role;

-- 4. Set Search Path for all roles
ALTER ROLE anon SET search_path TO public, extensions;
ALTER ROLE authenticated SET search_path TO public, extensions;
ALTER ROLE service_role SET search_path TO public, extensions;

-- 5. Grant ALL on ALL existing tables to ALL roles
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- 6. Grant ALL on ALL sequences to ALL roles
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 7. Grant EXECUTE on ALL functions to ALL roles
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- 8. CRITICAL: Set Default Privileges for FUTURE tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role;

-- 9. DISABLE Row Level Security on ALL tables (CRITICAL FIX)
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
ALTER TABLE id_counters DISABLE ROW LEVEL SECURITY;

-- 10. Verify ownership (tables should be owned by postgres)
ALTER TABLE id_counters OWNER TO postgres;
ALTER TABLE staff OWNER TO postgres;
ALTER TABLE students OWNER TO postgres;
ALTER TABLE academic_years OWNER TO postgres;
ALTER TABLE terms OWNER TO postgres;
ALTER TABLE grades OWNER TO postgres;
ALTER TABLE sections OWNER TO postgres;
ALTER TABLE subjects OWNER TO postgres;
ALTER TABLE assessment_schemes OWNER TO postgres;
ALTER TABLE assessment_components OWNER TO postgres;
ALTER TABLE grade_subject_schemes OWNER TO postgres;
ALTER TABLE enrollments OWNER TO postgres;
ALTER TABLE assignments OWNER TO postgres;
ALTER TABLE marks OWNER TO postgres;

-- 11. Set default privileges for extensions schema too
ALTER DEFAULT PRIVILEGES IN SCHEMA extensions GRANT USAGE ON SCHEMAS TO authenticated;
