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
  /*                              ASSIGN TEACHER                                */
  /* -------------------------------------------------------------------------- */

  async assignTeacher(
    payload: CreateTeachingAssignmentDto
  ): Promise<TeachingAssignmentRow> {
    const validated =
      assignmentValidation.createAssignment.parse(payload);

    /* ---------------------------------------------------------------------- */
    /*                                TERM                                    */
    /* ---------------------------------------------------------------------- */

    const term = await this.academicRepository.getTermById(
      validated.term_id
    );

    if (!term) {
      throw createError.notFound('Term not found.');
    }

    AssignmentRules.ensureTermIsOpen({
      status: term.status,
      is_locked: term.is_locked,
    });

    /* ---------------------------------------------------------------------- */
    /*                               SECTION                                  */
    /* ---------------------------------------------------------------------- */

    const section = await this.academicRepository.getSectionById(
      validated.section_id
    );

    if (!section) {
      throw createError.notFound('Section not found.');
    }

    AssignmentRules.ensureSectionIsActive(
      section.is_active
    );

    /* ---------------------------------------------------------------------- */
    /*                           GRADE SUBJECT                                */
    /* ---------------------------------------------------------------------- */

    const gradeSubject =
      await this.academicRepository.getGradeSubjectById(
        validated.grade_subject_id
      );

    if (!gradeSubject) {
      throw createError.notFound(
        'Grade subject mapping not found.'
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
    /*                        ACADEMIC YEAR INTEGRITY                         */
    /* ---------------------------------------------------------------------- */

    AssignmentRules.ensureSameAcademicYear(
      section.academic_year_id,
      term.academic_year_id,
      gradeSubject.academic_year_id
    );

    /* ---------------------------------------------------------------------- */
    /*                                STAFF                                   */
    /* ---------------------------------------------------------------------- */

    const staff = await this.staffRepository.findById(
      validated.staff_id
    );

    if (!staff) {
      throw createError.notFound(
        'Teacher not found.'
      );
    }

    AssignmentRules.ensureStaffIsActive(
      staff.is_active
    );

    AssignmentRules.ensureStaffIsTeacher(
      staff.role
    );

    /* ---------------------------------------------------------------------- */
    /*                          DUPLICATE CHECK                               */
    /* ---------------------------------------------------------------------- */

    const exists = await this.repository.exists({
      grade_subject_id: validated.grade_subject_id,
      section_id: validated.section_id,
      term_id: validated.term_id,
    });

    AssignmentRules.preventDuplicateAssignment(exists);

    /* ---------------------------------------------------------------------- */
    /*                               CREATE                                   */
    /* ---------------------------------------------------------------------- */

    return this.repository.create({
      grade_subject_id: validated.grade_subject_id,
      section_id: validated.section_id,
      term_id: validated.term_id,
      staff_id: validated.staff_id,
      created_by: validated.created_by,
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                             REASSIGN TEACHER                               */
  /* -------------------------------------------------------------------------- */

  async reassignTeacher(
    assignmentId: string,
    newStaffId: string
  ): Promise<TeachingAssignmentRow> {
    const assignment =
      await this.repository.findById(assignmentId);

    if (!assignment) {
      throw createError.notFound(
        'Teaching assignment not found.'
      );
    }

    const staff =
      await this.staffRepository.findById(newStaffId);

    if (!staff) {
      throw createError.notFound(
        'Teacher not found.'
      );
    }

    AssignmentRules.ensureStaffIsActive(
      staff.is_active
    );

    AssignmentRules.ensureStaffIsTeacher(
      staff.role
    );

    return this.repository.updateTeacher(
      assignmentId,
      newStaffId
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                         SECTION ASSIGNMENTS                                */
  /* -------------------------------------------------------------------------- */

  async getSectionAssignments(
    sectionId: string,
    termId: string
  ): Promise<TeachingAssignmentDetails[]> {
    return this.repository.getAssignmentsBySection(
      sectionId,
      termId
    );
  }



  /* -------------------------------------------------------------------------- */
/*                         TEACHER ASSIGNMENTS                                */
/* -------------------------------------------------------------------------- */

async getTeacherAssignments(
  staffId: string,
  termId: string
): Promise<TeachingAssignmentDetails[]> {
  return this.repository.getAssignmentsByTeacher(
    staffId,
    termId
  );
}

/* -------------------------------------------------------------------------- */
/*                      SECTION TEACHING OVERVIEW                             */
/* -------------------------------------------------------------------------- */

async getSectionTeachingOverview(
  sectionId: string,
  termId: string
): Promise<SectionTeachingOverview> {
  const section =
    await this.academicRepository.getSectionById(sectionId);

  if (!section) {
    throw createError.notFound('Section not found.');
  }

  const term =
    await this.academicRepository.getTermById(termId);

  if (!term) {
    throw createError.notFound('Term not found.');
  }

  const grade =
    await this.academicRepository.getGradeById(section.grade_id);

  if (!grade) {
    throw createError.notFound('Grade not found.');
  }

  const rows =
    await this.repository.getSectionTeachingRows(
      sectionId,
      termId
    );

  const assignedRows =
    rows.filter((r) => r.status === 'assigned');

  return {
    section: {
      id: section.id,
      label: section.label,
    },

    grade: {
      id: grade.id,
      level_name: grade.level_name,
    },

    term: {
      id: term.id,
      name: `Term ${term.term_number}`,
      status: term.status,
      assignable: term.status !== 'closed' && term.is_locked !== true,
    },

    stats: {
      total_subjects: rows.length,

      assigned_subjects: assignedRows.length,

      missing_subjects:
        rows.length - assignedRows.length,

      teachers_count: new Set(
        assignedRows
          .map((r) => r.teacher_id)
          .filter(Boolean)
      ).size,
    },

    assignments: rows,
  };
}

async getSectionTeachingOverviewForCurrentTerm(
  sectionId: string
): Promise<SectionTeachingOverview> {
  const section =
    await this.academicRepository.getSectionById(sectionId);

  if (!section) {
    throw createError.notFound('Section not found.');
  }

  const terms =
    await this.academicRepository.getTermsByAcademicYear(
      section.academic_year_id
    );

  if (terms.length === 0) {
    throw createError.businessRule(
      'No terms exist for this academic year. Create a term before assigning teachers.'
    );
  }

  const unlockedActive = terms.find(
    (term) =>
      term.status === 'active' &&
      term.is_locked !== true
  );

  const unlockedUpcoming = terms.find(
    (term) =>
      term.status === 'upcoming' &&
      term.is_locked !== true
  );

  const bestTerm =
    unlockedActive ?? unlockedUpcoming ?? terms[0];

  const assignable =
    bestTerm === unlockedActive || bestTerm === unlockedUpcoming;

  const overview = await this.getSectionTeachingOverview(
    sectionId,
    bestTerm.id
  );

  return {
    ...overview,
    term: {
      ...overview.term,
      assignable,
    },
  };
}
}
