-- =========================================
-- TRIGGERS: Auto timestamps + validation (FINAL)
-- =========================================

SET search_path TO public, extensions;

-- ======================
-- UPDATED_AT TRIGGERS (ALL TABLES)
-- ======================

CREATE TRIGGER trg_staff_set_updated_at
BEFORE UPDATE ON staff
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_students_set_updated_at
BEFORE UPDATE ON students
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_academic_years_set_updated_at
BEFORE UPDATE ON academic_years
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_terms_set_updated_at
BEFORE UPDATE ON terms
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_grades_set_updated_at
BEFORE UPDATE ON grades
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_sections_set_updated_at
BEFORE UPDATE ON sections
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_subjects_set_updated_at
BEFORE UPDATE ON subjects
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_assessment_schemes_set_updated_at
BEFORE UPDATE ON assessment_schemes
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_assessment_components_set_updated_at
BEFORE UPDATE ON assessment_components
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_grade_subject_schemes_set_updated_at
BEFORE UPDATE ON grade_subject_schemes
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_enrollments_set_updated_at
BEFORE UPDATE ON enrollments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_assignments_set_updated_at
BEFORE UPDATE ON assignments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_marks_set_updated_at
BEFORE UPDATE ON marks
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ======================
-- MARK VALIDATION TRIGGER (HARD BUSINESS RULE)
-- ======================

CREATE OR REPLACE FUNCTION validate_mark_score()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  max_val NUMERIC;
BEGIN
  -- Ensure component exists
  SELECT max_mark INTO max_val
  FROM assessment_components
  WHERE id = NEW.component_id;

  IF max_val IS NULL THEN
    RAISE EXCEPTION 'Invalid component_id: %', NEW.component_id;
  END IF;

  -- Prevent negative values (extra safety)
  IF NEW.raw_score IS NOT NULL AND NEW.raw_score < 0 THEN
    RAISE EXCEPTION 'raw_score cannot be negative';
  END IF;

  -- Prevent exceeding max
  IF NEW.raw_score IS NOT NULL AND NEW.raw_score > max_val THEN
    RAISE EXCEPTION
      'raw_score (%) exceeds max_mark (%) for component %',
      NEW.raw_score, max_val, NEW.component_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_marks_validate_score
BEFORE INSERT OR UPDATE ON marks
FOR EACH ROW
EXECUTE FUNCTION validate_mark_score();