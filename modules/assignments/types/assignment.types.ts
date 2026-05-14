// modules/assignments/types/assignment.types.ts

import type { Database } from '@/infrastructure/supabase/autoDbTypes';
import type { ActionResult } from '@/core/types/action-result.types';

/* -------------------------------------------------------------------------- */
/*                                 ENTITIES                                   */
/* -------------------------------------------------------------------------- */

export type TeachingAssignmentRow =
  Database['public']['Tables']['teaching_assignments']['Row'];

/* -------------------------------------------------------------------------- */
/*                                   DTOs                                     */
/* -------------------------------------------------------------------------- */

export interface CreateTeachingAssignmentDto {
  staff_id: string;

  grade_subject_id: string;

  section_id: string;

  term_id: string;

  created_by?: string | null;
}

export interface ReassignTeacherDto {
  assignment_id: string;

  new_staff_id: string;
}

/* -------------------------------------------------------------------------- */
/*                              QUERY PARAMS                                  */
/* -------------------------------------------------------------------------- */

export interface TeachingAssignmentLookupParams {
  grade_subject_id: string;

  section_id: string;

  term_id: string;
}

/* -------------------------------------------------------------------------- */
/*                               READ MODELS                                  */
/* -------------------------------------------------------------------------- */

export interface TeachingAssignmentDetails {
  id: string;

  staff_id: string;

  teacher_name: string;

  grade_subject_id: string;

  subject_name: string;

  subject_code: string | null;

  subject_category: string | null;

  grade_name: string;

  section_id: string;

  section_label: string;

  term_id: string;

  term_name: string;

  created_at: string | null;
}

export interface TeacherOption {
  id: string;

  name: string;

  staff_id_string: string;

  workload_count: number;
}

/* -------------------------------------------------------------------------- */
/*                         SECTION ASSIGNMENT VIEW                            */
/* -------------------------------------------------------------------------- */

export interface SectionTeachingAssignmentRow {
  assignment_id: string | null;

  grade_subject_id: string;

  subject_name: string;

  subject_code: string | null;

  subject_category: string | null;

  teacher_id: string | null;

  teacher_name: string | null;

  workload_count: number;

  status: 'assigned' | 'missing';
}

export interface SectionTeachingOverview {
  section: {
    id: string;

    label: string;
  };

  grade: {
    id: string;

    level_name: string;
  };

  term: {
    id: string;

    name: string;

    status: string | null;

    assignable: boolean;
  };

  stats: {
    total_subjects: number;

    assigned_subjects: number;

    missing_subjects: number;

    teachers_count: number;
  };

  assignments: SectionTeachingAssignmentRow[];
}

/* -------------------------------------------------------------------------- */
/*                             TEACHER ANALYTICS                              */
/* -------------------------------------------------------------------------- */

export interface TeacherTeachingLoad {
  total_assignments: number;

  sections_count: number;

  subjects_count: number;
}

/* -------------------------------------------------------------------------- */
/*                              ACTION RESULTS                                */
/* -------------------------------------------------------------------------- */

export type CreateTeachingAssignmentResult =
  ActionResult<TeachingAssignmentRow>;

export type ReassignTeacherResult =
  ActionResult<TeachingAssignmentRow>;

export type TeachingAssignmentsResult =
  ActionResult<TeachingAssignmentDetails[]>;

export type TeachingAssignmentDetailsResult =
  ActionResult<TeachingAssignmentDetails>;

export type SectionTeachingOverviewResult =
  ActionResult<SectionTeachingOverview>;
