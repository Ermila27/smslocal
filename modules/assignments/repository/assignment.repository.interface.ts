// modules/assignments/repository/assignment.repository.interface.ts
import type { AssignmentRow } from '../types/assignment.types';

export interface AssignmentWithJoins {
  id: string;
  staff_id: string | null;
  grade_subject_id: string;
  section_id: string;
  term_id: string;
  is_active: boolean | null;
  created_at: string;
  staff_first_name?: string;
  staff_middle_name?: string;
  staff_last_name?: string;
  subject_name?: string;
  subject_code?: string;
  subject_category?: string;
  grade_name?: string;
  section_label?: string;
}

export interface IAssignmentRepository {
  create(data: {
    staff_id: string | null;
    grade_subject_id: string;
    section_id: string;
    term_id: string;
  }): Promise<AssignmentRow>;

  findById(id: string): Promise<AssignmentRow | null>;

  exists(params: {
    grade_subject_id: string;
    section_id: string;
    term_id: string;
  }): Promise<boolean>;

  getMarksCount(assignmentId: string): Promise<number>;

  getBySectionAndTerm(sectionId: string, termId: string): Promise<AssignmentRow[]>;

  getByTeacherAndTerm(staffId: string, termId: string): Promise<AssignmentRow[]>;

  getBySectionsAndTerm(sectionIds: string[], termId: string): Promise<AssignmentRow[]>;

  getBySectionsAndTermWithJoins(sectionIds: string[], termId: string): Promise<AssignmentWithJoins[]>;

  updateStatus(assignmentId: string, is_active: boolean): Promise<void>;

  update(id: string, data: { staff_id: string }): Promise<AssignmentRow>;

  softDelete(id: string): Promise<void>;
}
