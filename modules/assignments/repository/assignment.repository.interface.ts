// modules/assignments/repository/assignment.repository.interface.ts

import type {
  CreateTeachingAssignmentDto,
  TeachingAssignmentDetails,
  TeachingAssignmentRow,
  SectionTeachingAssignmentRow,
  TeachingAssignmentLookupParams
} from '../types';

export interface ITeachingAssignmentRepository {
  /* ---------------------------------------------------------------------- */
  /*                              Entity Writes                             */
  /* ---------------------------------------------------------------------- */

  create(
    data: CreateTeachingAssignmentDto
  ): Promise<TeachingAssignmentRow>;

  updateTeacher(
    assignmentId: string,
    staffId: string
  ): Promise<TeachingAssignmentRow>;

  /* ---------------------------------------------------------------------- */
  /*                               Entity Reads                             */
  /* ---------------------------------------------------------------------- */

  findById(
    assignmentId: string
  ): Promise<TeachingAssignmentRow | null>;

  exists(
    params: TeachingAssignmentLookupParams
  ): Promise<boolean>;

  /* ---------------------------------------------------------------------- */
  /*                               Read Queries                             */
  /* ---------------------------------------------------------------------- */

  getAssignmentsBySection(
    sectionId: string,
    termId: string
  ): Promise<TeachingAssignmentDetails[]>;

  getAssignmentsBySections(
    sectionIds: string[],
    termId: string
  ): Promise<TeachingAssignmentDetails[]>;

  getAssignmentsByTeacher(
    staffId: string,
    termId: string
  ): Promise<TeachingAssignmentDetails[]>;

  /* ---------------------------------------------------------------------- */
  /*                              Aggregations                              */
  /* ---------------------------------------------------------------------- */

  countTeacherAssignments(
    teacherId: string,
    termId: string
  ): Promise<number>;

  getSectionTeachingRows(
  sectionId: string,
  termId: string
): Promise<SectionTeachingAssignmentRow[]>;
}
