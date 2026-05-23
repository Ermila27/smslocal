// modules/assignments/service/assignment.service.ts

import { createError } from '@/core/errors';

import { AssignmentRules } from '../rules/assignment.rules';

import { assignmentValidation } from '../validation/assignment.schema';

import type {
  CreateTeachingAssignmentDto,
  TeachingAssignmentDetails,
  TeachingAssignmentRow,
  SectionTeachingOverview,
} from '../types';

import type { ITeachingAssignmentRepository } from '../repository/assignment.repository.interface';

import type { IAcademicRepository } from '@/modules/academic/repository/academic.repository.interface';

import type { IStaffRepository } from '@/modules/staff/repository/staff.repository.interface';

export class TeachingAssignmentService {
  constructor(
    private readonly repository: ITeachingAssignmentRepository,

    private readonly academicRepository: IAcademicRepository,

    private readonly staffRepository: IStaffRepository
  ) {}

  /* -------------------------------------------------------------------------- */
  /*                            CREATE ASSIGNMENT                               */
  /* -------------------------------------------------------------------------- */
  /*
    PURPOSE:
    Create the FIRST active teacher assignment
    for a section subject.

    IMPORTANT:
    - Never overwrites old assignments
    - Creates operational teaching ownership
    - Only ONE active assignment allowed
  */

  async assignTeacher(
    payload: CreateTeachingAssignmentDto
  ): Promise<TeachingAssignmentRow> {
    const validated =
      assignmentValidation.createAssignment.parse(payload);

    /* ---------------------------------------------------------------------- */
    /*                               SECTION                                  */
    /* ---------------------------------------------------------------------- */

    const section =
      await this.academicRepository.getSectionById(
        validated.section_id
      );

    if (!section) {
      throw createError.notFound('Section not found.');
    }

    AssignmentRules.ensureSectionIsActive(
      section.is_active
    );

    /* ---------------------------------------------------------------------- */
    /*                          CURRICULUM MAPPING                            */
    /* ---------------------------------------------------------------------- */

    const gradeSubject =
      await this.academicRepository.getGradeSubjectById(
        validated.grade_subject_id
      );

    if (!gradeSubject) {
      throw createError.notFound(
        'Curriculum mapping not found.'
      );
    }

    AssignmentRules.ensureGradeSubjectIsActive(
      gradeSubject.is_active
    );

    AssignmentRules.ensureSectionBelongsToGrade(
      section.grade_id,
      gradeSubject.grade_id
    );

    /* ---------------------------------------------------------------------- */
    /*                       SAME ACADEMIC YEAR                               */
    /* ---------------------------------------------------------------------- */

    AssignmentRules.ensureSameAcademicYear(
      section.academic_year_id,
      gradeSubject.academic_year_id
    );

    /* ---------------------------------------------------------------------- */
    /*                                STAFF                                   */
    /* ---------------------------------------------------------------------- */

    const teacher =
      await this.staffRepository.findById(
        validated.staff_id
      );

    if (!teacher) {
      throw createError.notFound(
        'Teacher not found.'
      );
    }

    AssignmentRules.ensureStaffIsActive(
      teacher.is_active
    );

    AssignmentRules.ensureStaffIsTeacher(
      teacher.role
    );

    /* ---------------------------------------------------------------------- */
    /*                     ACTIVE ASSIGNMENT CHECK                            */
    /* ---------------------------------------------------------------------- */

    const existingActiveAssignment =
      await this.repository.findActiveAssignment({
        section_id: validated.section_id,
        grade_subject_id:
          validated.grade_subject_id,
      });

    AssignmentRules.preventDuplicateActiveAssignment(
      !!existingActiveAssignment
    );

    /* ---------------------------------------------------------------------- */
    /*                               CREATE                                   */
    /* ---------------------------------------------------------------------- */

    return this.repository.create({
      section_id: validated.section_id,

      grade_subject_id:
        validated.grade_subject_id,

      staff_id: validated.staff_id,

      created_by: validated.created_by,
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                           REPLACE TEACHER                                  */
  /* -------------------------------------------------------------------------- */
  /*
    PURPOSE:
    Replace teacher WITHOUT destroying history.

    IMPORTANT:
    NEVER updates old assignment staff_id.

    FLOW:
    1. deactivate old assignment
    2. create new assignment

    RESULT:
    Historical marks remain correctly attached
    to previous teacher assignment.
  */

  async replaceTeacher(
    assignmentId: string,
    newTeacherId: string,
    replacedBy?: string
  ): Promise<TeachingAssignmentRow> {
    /* ---------------------------------------------------------------------- */
    /*                        EXISTING ASSIGNMENT                             */
    /* ---------------------------------------------------------------------- */

    const currentAssignment =
      await this.repository.findById(
        assignmentId
      );

    if (!currentAssignment) {
      throw createError.notFound(
        'Teaching assignment not found.'
      );
    }

    AssignmentRules.ensureAssignmentIsActive(
      currentAssignment.is_active
    );

    /* ---------------------------------------------------------------------- */
    /*                              NEW TEACHER                               */
    /* ---------------------------------------------------------------------- */

    const newTeacher =
      await this.staffRepository.findById(
        newTeacherId
      );

    if (!newTeacher) {
      throw createError.notFound(
        'New teacher not found.'
      );
    }

    AssignmentRules.ensureStaffIsActive(
      newTeacher.is_active
    );

    AssignmentRules.ensureStaffIsTeacher(
      newTeacher.role
    );

    AssignmentRules.preventSelfReplacement(
      currentAssignment.staff_id,
      newTeacherId
    );

    /* ---------------------------------------------------------------------- */
    /*                     CLOSE CURRENT ASSIGNMENT                           */
    /* ---------------------------------------------------------------------- */

    await this.repository.deactivateAssignment(
      assignmentId
    );

    /* ---------------------------------------------------------------------- */
    /*                       CREATE NEW ASSIGNMENT                            */
    /* ---------------------------------------------------------------------- */

    return this.repository.create({
      section_id:
        currentAssignment.section_id,

      grade_subject_id:
        currentAssignment.grade_subject_id,

      staff_id: newTeacherId,

      created_by: replacedBy ?? null,
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                        DEACTIVATE ASSIGNMENT                               */
  /* -------------------------------------------------------------------------- */
  /*
    PURPOSE:
    Stop teaching assignment without replacement.

    EXAMPLE:
    - teacher resigned
    - awaiting replacement
    - temporary operational pause
  */

  async deactivateAssignment(
    assignmentId: string
  ): Promise<void> {
    const assignment =
      await this.repository.findById(
        assignmentId
      );

    if (!assignment) {
      throw createError.notFound(
        'Teaching assignment not found.'
      );
    }

    AssignmentRules.ensureAssignmentIsActive(
      assignment.is_active
    );

    await this.repository.deactivateAssignment(
      assignmentId
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                        SECTION ASSIGNMENTS                                 */
  /* -------------------------------------------------------------------------- */
  /*
    PURPOSE:
    Get CURRENT ACTIVE assignments
    for a section.
  */

  async getSectionAssignments(
    sectionId: string
  ): Promise<TeachingAssignmentDetails[]> {
    return this.repository.getAssignmentsBySection(
      sectionId
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                         TEACHER ASSIGNMENTS                                */
  /* -------------------------------------------------------------------------- */
  /*
    PURPOSE:
    Get ACTIVE teaching load
    for a teacher.
  */

  async getTeacherAssignments(
    teacherId: string
  ): Promise<TeachingAssignmentDetails[]> {
    const currentYear = await this.academicRepository.getCurrentAcademicYear();
    if (!currentYear) throw createError.businessRule('No academic year is currently active. Please contact the administration.');

    const sections = await this.academicRepository.getSectionsByAcademicYear(currentYear.id);
    const sectionIds = sections.map(s => s.id);
    if (sectionIds.length === 0) return [];

    return this.repository.getAssignmentsByTeacher(
      teacherId,
      sectionIds
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                    SECTION TEACHING OVERVIEW                               */
  /* -------------------------------------------------------------------------- */
  /*
    PURPOSE:
    Operational section dashboard.

    Shows:
    - assigned subjects
    - missing teachers
    - teaching coverage
  */

  async getSectionTeachingOverview(
    sectionId: string
  ): Promise<SectionTeachingOverview> {
    /* ---------------------------------------------------------------------- */
    /*                               SECTION                                  */
    /* ---------------------------------------------------------------------- */

    const section =
      await this.academicRepository.getSectionById(
        sectionId
      );

    if (!section) {
      throw createError.notFound(
        'Section not found.'
      );
    }

    /* ---------------------------------------------------------------------- */
    /*                                GRADE                                   */
    /* ---------------------------------------------------------------------- */

    const grade =
      await this.academicRepository.getGradeById(
        section.grade_id
      );

    if (!grade) {
      throw createError.notFound(
        'Grade not found.'
      );
    }

    /* ---------------------------------------------------------------------- */
    /*                             OVERVIEW ROWS                              */
    /* ---------------------------------------------------------------------- */

    const rows =
      await this.repository.getSectionTeachingRows(
        sectionId
      );

    const assignedRows =
      rows.filter(
        (row) => row.status === 'assigned'
      );

    return {
      section: {
        id: section.id,
        label: section.label,
      },

      grade: {
        id: grade.id,
        level_name: grade.level_name,
      },

      stats: {
        total_subjects: rows.length,

        assigned_subjects:
          assignedRows.length,

        missing_subjects:
          rows.length - assignedRows.length,

        teachers_count: new Set(
          assignedRows
            .map((row) => row.teacher_id)
            .filter(Boolean)
        ).size,
      },

      assignments: rows,
    };
  }
}