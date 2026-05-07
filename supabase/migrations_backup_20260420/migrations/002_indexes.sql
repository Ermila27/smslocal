-- 002_indexes.sql: All performance indexes
SET search_path TO public;

CREATE INDEX idx_assignments_active ON assignments USING btree (is_active);
CREATE INDEX idx_assignments_grade_subject ON assignments USING btree (grade_subject_id);
CREATE INDEX idx_assignments_section_term ON assignments USING btree (section_id, term_id);
CREATE INDEX idx_assignments_teacher_term ON assignments USING btree (staff_id, term_id);

CREATE INDEX idx_enrollments_section_year ON enrollments USING btree (section_id, academic_year_id);
CREATE INDEX idx_enrollments_student_year ON enrollments USING btree (student_id, academic_year_id);
CREATE INDEX idx_enrollments_student_year_status ON enrollments USING btree (student_id, academic_year_id, status);

CREATE INDEX idx_grade_subject_lookup ON grade_subject_schemes USING btree (grade_id, subject_id) WHERE is_active = true;
CREATE INDEX idx_grade_subject_schemes_stream ON grade_subject_schemes USING btree (grade_id, stream_type) WHERE stream_type IS NOT NULL;
CREATE INDEX idx_grade_subject_stream ON grade_subject_schemes USING btree (grade_id, stream_type);

CREATE INDEX idx_grades_display_order ON grades USING btree (display_order);

CREATE INDEX idx_marks_assignment ON marks USING btree (assignment_id);
CREATE INDEX idx_marks_enrollment ON marks USING btree (enrollment_id);
CREATE INDEX idx_marks_enrollment_assignment ON marks USING btree (enrollment_id, assignment_id);

CREATE INDEX idx_sections_grade ON sections USING btree (grade_id);

CREATE INDEX idx_staff_active ON staff USING btree (is_active);
CREATE INDEX idx_staff_role ON staff USING btree (role);
CREATE INDEX idx_staff_user_id ON staff USING btree (user_id);
CREATE INDEX idx_staff_username ON staff USING btree (username);

CREATE INDEX idx_student_guardians_student ON student_guardians USING btree (student_id);

CREATE INDEX idx_students_name_father ON students USING btree (first_name, father_name);
CREATE INDEX idx_students_student_id_string ON students USING btree (student_id_string);
CREATE INDEX idx_students_user_id ON students USING btree (user_id);

CREATE INDEX idx_subjects_category ON subjects USING btree (category);

CREATE INDEX idx_terms_academic_year ON terms USING btree (academic_year_id);

CREATE UNIQUE INDEX unique_active_term_per_year ON terms USING btree (academic_year_id) WHERE status = 'active';
CREATE UNIQUE INDEX unique_grading_term_per_year ON terms USING btree (academic_year_id) WHERE status = 'grading';
CREATE UNIQUE INDEX uq_one_active_year ON academic_years USING btree (status) WHERE status = 'ACTIVE';