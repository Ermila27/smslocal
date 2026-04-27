-- =========================================
-- TERM STATUS CONSTRAINTS
-- Enforce only one ACTIVE and one GRADING term per academic year
-- =========================================

-- Ensure only ONE ACTIVE term per academic year
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_term_per_year
ON terms (academic_year_id)
WHERE status = 'active';

-- Ensure only ONE GRADING term per academic year
CREATE UNIQUE INDEX IF NOT EXISTS unique_grading_term_per_year
ON terms (academic_year_id)
WHERE status = 'grading';
