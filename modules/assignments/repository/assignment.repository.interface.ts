// modules/assignments/repository/assignment.repository.interface.ts

import type {
  CreateTeachingAssignmentDto,
  TeachingAssignmentDetails,
  TeachingAssignmentRow,
  SectionTeachingAssignmentRow,
} from '../types';

export interface ITeachingAssignmentRepository {
  /* ---------------------------------------------------------------------- */
  /*                              ENTITY WRITES                             */
  /* ---------------------------------------------------------------------- */

  /*
    Create NEW assignment row.

    Used for:
    - initial assignment
    - teacher replacement
  */
  create(
    data: CreateTeachingAssignmentDto
  ): Promise<TeachingAssignmentRow>;

  /*
    Close assignment lifecycle.

    DOES NOT DELETE.
    DOES NOT overwrite teacher.

    Sets:
    - is_active = false
    - ended_at = now()
  */
  deactivateAssignment(
    assignmentId: string
  ): Promise<void>;

  /* ---------------------------------------------------------------------- */
  /*                               ENTITY READS                             */
  /* ---------------------------------------------------------------------- */

  /*
    Get assignment by primary id.
  */
  findById(
    assignmentId: string
  ): Promise<TeachingAssignmentRow | null>;

  /*
    Find CURRENT active assignment
    for section + subject.

    Used to enforce:
    ONLY ONE ACTIVE TEACHER.
  */
  findActiveAssignment(params: {
    section_id: string;

    grade_subject_id: string;
  }): Promise<TeachingAssignmentRow | null>;

  /* ---------------------------------------------------------------------- */
  /*                             SECTION QUERIES                            */
  /* ---------------------------------------------------------------------- */

  /*
    Current ACTIVE assignments
    for a section.
  */
  getAssignmentsBySection(
    sectionId: string
  ): Promise<TeachingAssignmentDetails[]>;

  /*
    Batch section assignment lookup.
  */
  getAssignmentsBySections(
    sectionIds: string[]
  ): Promise<TeachingAssignmentDetails[]>;

  /* ---------------------------------------------------------------------- */
  /*                             TEACHER QUERIES                            */
  /* ---------------------------------------------------------------------- */

  /*
    Current ACTIVE teaching load
    for teacher.
  */
  getAssignmentsByTeacher(
    teacherId: string,
    sectionIds?: string[]
  ): Promise<TeachingAssignmentDetails[]>;

  /*
    Teacher workload analytics.
  */
  countTeacherAssignments(
    teacherId: string
  ): Promise<number>;

  /* ---------------------------------------------------------------------- */
  /*                        SECTION OPERATION VIEW                          */
  /* ---------------------------------------------------------------------- */

  /*
    Section operational teaching board.

    Includes:
    - assigned subjects
    - missing teachers
    - teacher names
    - workload stats
  */
  getSectionTeachingRows(
    sectionId: string
  ): Promise<SectionTeachingAssignmentRow[]>;

  /* ---------------------------------------------------------------------- */
  /*                         HISTORICAL / AUDIT                             */
  /* ---------------------------------------------------------------------- */

  /*
    Full assignment history.

    Used for:
    - audit
    - teacher replacement tracking
    - historical reporting
  */
  getAssignmentHistory(
    sectionId: string,
    gradeSubjectId?: string
  ): Promise<TeachingAssignmentDetails[]>;
}