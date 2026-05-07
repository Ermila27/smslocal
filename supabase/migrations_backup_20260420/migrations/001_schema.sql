-- ==========================================
-- Migration: 20260427192303_adjust_for_phase_based_flow.sql
-- Date: 2026-04-27
-- Description: Drop redundant DB permissions helpers to avoid split-brain with Frontend Truth Engine.
--   Keep only the core structural transition guards (fn_can_activate_year, transition_status, etc.)
-- ==========================================

BEGIN;

-- Drop redundant DB UI helpers as the Frontend Truth Engine manages these operational policies
DROP FUNCTION IF EXISTS fn_can_create_terms(uuid);
DROP FUNCTION IF EXISTS fn_can_create_grades(uuid);
DROP FUNCTION IF EXISTS fn_can_create_sections(uuid);
DROP FUNCTION IF EXISTS fn_can_register_students(uuid);
DROP FUNCTION IF EXISTS fn_can_assign_teachers(uuid);

-- Note: The following crucial state-management functions are INTENTIONALLY KEPT:
-- 1. transition_academic_year_status
-- 2. fn_can_open_registration
-- 3. fn_can_activate_year
-- 4. fn_get_setup_status
-- 5. All validation triggers (like validate_mark_score)


-- =========================
-- 1. SECTIONS → ADD YEAR
-- =========================

ALTER TABLE sections
ADD COLUMN academic_year_id uuid NOT NULL;

ALTER TABLE sections
ADD CONSTRAINT sections_year_fk
FOREIGN KEY (academic_year_id)
REFERENCES academic_years(id)
ON DELETE CASCADE;

ALTER TABLE sections
ADD CONSTRAINT unique_section_per_year
UNIQUE (academic_year_id, grade_id, label);

-- =========================
-- 2. ENROLLMENTS → REMOVE YEAR (derive via section)
-- =========================

ALTER TABLE enrollments
DROP COLUMN academic_year_id;

-- =========================
-- 3. ID COUNTERS → USE UUID FK
-- =========================

ALTER TABLE id_counters
DROP COLUMN year;

ALTER TABLE id_counters
ADD COLUMN year_id uuid NOT NULL;

ALTER TABLE id_counters
ADD CONSTRAINT id_counters_year_fk
FOREIGN KEY (year_id)
REFERENCES academic_years(id)
ON DELETE CASCADE;


COMMIT;
