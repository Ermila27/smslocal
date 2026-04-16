// modules/assignments/service/assignment.service.ts
import { AssignmentRules } from '../rules/assignment.rules';
import { assignmentValidation } from '../validation/assignment.schema';
import type { AssignmentRow, AssignmentWithDetails } from '../types/assignment.types';
import type { IAssignmentRepository, AssignmentWithJoins } from '../repository/assignment.repository.interface';
import type { IAcademicRepository } from '@/modules/academic/repository/academic.repository.interface';
import type { IStaffRepository } from '@/modules/staff/repository/staff.repository.interface';
import { createError } from '@/core/errors';

export class AssignmentService {
  constructor(
    private readonly repository: IAssignmentRepository,
    private readonly academicRepository: IAcademicRepository,
    private readonly staffRepository: IStaffRepository
  ) {}

  async createAssignment(data: {
    staff_id: string | null;
    grade_subject_id: string;
    section_id: string;
    term_id: string;
  }): Promise<AssignmentRow> {
    const validated = assignmentValidation.createAssignment.parse(data);

    const term = await this.academicRepository.getTermById(validated.term_id);
    AssignmentRules.ensureTermIsOpen(term);

    const exists = await this.repository.exists({
      grade_subject_id: validated.grade_subject_id,
      section_id: validated.section_id,
      term_id: validated.term_id,
    });
    AssignmentRules.preventDuplicateAssignment(exists);

    const section = await this.academicRepository.getSectionById(validated.section_id);
    if (!section) {
      throw createError.notFound('Section not found.');
    }
    AssignmentRules.ensureSectionIsActive(section.is_active);

    const gradeSubject = await this.academicRepository.getGradeSubjectById(validated.grade_subject_id);
    if (!gradeSubject) {
      throw createError.notFound('Subject-grade combination not found.');
    }
    AssignmentRules.ensureGradeSubjectIsActive(gradeSubject.is_active);
    AssignmentRules.ensureSectionBelongsToGrade(section.grade_id, gradeSubject.grade_id);

    if (validated.staff_id) {
      const staff = await this.staffRepository.findById(validated.staff_id);
      if (!staff) {
        throw createError.notFound('Staff member not found.');
      }
      AssignmentRules.ensureStaffIsActive(staff.is_active);
      AssignmentRules.ensureStaffIsTeacher(staff.role);
    }

    const assignment = await this.repository.create({
      staff_id: validated.staff_id ?? null,
      grade_subject_id: validated.grade_subject_id,
      section_id: validated.section_id,
      term_id: validated.term_id,
    });

    return assignment;
  }

  async deactivateAssignment(assignmentId: string): Promise<void> {
    const marksCount = await this.repository.getMarksCount(assignmentId);
    AssignmentRules.preventDeactivateIfHasMarks(marksCount > 0);

    await this.repository.updateStatus(assignmentId, false);
  }

  async activateAssignment(assignmentId: string): Promise<void> {
    await this.repository.updateStatus(assignmentId, true);
  }

  async getAssignmentsBySectionAndTerm(sectionId: string, termId: string): Promise<AssignmentWithDetails[]> {
    const assignments = await this.repository.getBySectionAndTerm(sectionId, termId);

    const enrichedAssignments = await Promise.all(
      assignments.map(async (assignment) => {
        const [staff, gradeSubject] = await Promise.all([
          assignment.staff_id ? this.staffRepository.findById(assignment.staff_id) : null,
          this.academicRepository.getGradeSubjectById(assignment.grade_subject_id),
        ]);

        return {
          ...assignment,
          staff_name: staff ? `${staff.first_name} ${staff.middle_name || ''}` : undefined,
          subject_name: gradeSubject?.subject_name,
          grade_name: gradeSubject?.grade_name,
          section_name: undefined,
          term_name: undefined,
          marks_count: undefined,
        };
      })
    );

    return enrichedAssignments;
  }

  async getAssignmentsByTeacherAndTerm(staffId: string, termId: string): Promise<AssignmentRow[]> {
    return this.repository.getByTeacherAndTerm(staffId, termId);
  }

  async getAssignmentsBySectionsAndTerm(sectionIds: string[], termId: string): Promise<AssignmentWithJoins[]> {
    if (sectionIds.length === 0) {
      return [];
    }

    return this.repository.getBySectionsAndTermWithJoins(sectionIds, termId);
  }

  async reassignTeacher(assignmentId: string, newStaffId: string): Promise<AssignmentRow> {
    const assignment = await this.repository.findById(assignmentId);
    if (!assignment) {
      throw createError.notFound('Assignment not found.');
    }

    const marksCount = await this.repository.getMarksCount(assignmentId);
    if (marksCount > 0) {
      throw createError.businessRule(
        'Cannot reassign teacher because marks have been recorded. Remove marks first.'
      );
    }

    const staff = await this.staffRepository.findById(newStaffId);
    if (!staff) {
      throw createError.notFound('Staff member not found.');
    }
    AssignmentRules.ensureStaffIsActive(staff.is_active);
    AssignmentRules.ensureStaffIsTeacher(staff.role);

    return this.repository.update(assignmentId, { staff_id: newStaffId });
  }
}
