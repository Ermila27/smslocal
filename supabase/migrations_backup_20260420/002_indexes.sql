-- =========================================
-- INDEXES: Optimized for real usage (Phase 1)
-- =========================================

-- ======================
-- STAFF
-- ======================
CREATE INDEX idx_staff_user_id ON staff(user_id);

-- ======================
-- STUDENTS
-- ======================
CREATE INDEX idx_students_user_id ON students(user_id);

-- ======================
-- TERMS
-- ======================
CREATE INDEX idx_terms_academic_year ON terms(academic_year_id);

-- ======================
-- GRADES
-- ======================
CREATE INDEX idx_grades_display_order ON grades(display_order);

-- ======================
-- SECTIONS
-- ======================
CREATE INDEX idx_sections_grade ON sections(grade_id);

-- ======================
-- SUBJECTS
-- ======================
CREATE INDEX idx_subjects_category ON subjects(category);

-- ======================
-- ENROLLMENTS (CRITICAL)
-- ======================
CREATE INDEX idx_enrollments_student_year 
ON enrollments(student_id, academic_year_id);

CREATE INDEX idx_enrollments_section_year 
ON enrollments(section_id, academic_year_id);

-- ======================
-- ASSIGNMENTS (CRITICAL)
-- ======================
CREATE INDEX idx_assignments_teacher_term 
ON assignments(staff_id, term_id);

CREATE INDEX idx_assignments_section_term 
ON assignments(section_id, term_id);

CREATE INDEX idx_assignments_grade_subject 
ON assignments(grade_subject_id);

-- ======================
-- GRADE-SUBJECT SCHEMES
-- ======================
CREATE INDEX idx_grade_subject_lookup 
ON grade_subject_schemes(grade_id, subject_id)
WHERE is_active = TRUE;

-- ======================
-- MARKS (MOST CRITICAL)
-- ======================
CREATE INDEX idx_marks_assignment 
ON marks(assignment_id);

CREATE INDEX idx_marks_enrollment 
ON marks(enrollment_id);

CREATE INDEX idx_marks_enrollment_assignment 
ON marks(enrollment_id, assignment_id);