// modules/assignments/types/assignment.types.ts

import type { Database } from '@/infrastructure/supabase/autoDbTypes';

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

  created_by?: string | null;
}

/* -------------------------------------------------------------------------- */
/*                              QUERY PARAMS                                  */
/* -------------------------------------------------------------------------- */

export interface TeachingAssignmentLookupParams {
  grade_subject_id: string;

  section_id: string;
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

  is_active: boolean;

  assigned_at: string | null;

  ended_at: string | null;

  created_at: string | null;

  updated_at: string | null;
}

/* -------------------------------------------------------------------------- */
/*                            TEACHER SELECTION                               */
/* -------------------------------------------------------------------------- */

export interface TeacherOption {
  id: string;

  name: string;

  staff_id_string: string;

  workload_count: number;
}

/* -------------------------------------------------------------------------- */
/*                         SECTION ASSIGNMENT VIEW   
Show me all subjects in Grade 9 and their teacher status                         */
/* -------------------------------------------------------------------------- */

export interface SectionTeachingAssignmentRow {
  assignment_id: string | null;

  grade_subject_id: string;

  subject_name: string;

  subject_code: string | null;

  subject_category: string | null;

  teacher_id: string | null;

  teacher_name: string | null;

  teacher_staff_id: string | null;

  workload_count: number;

  is_active: boolean;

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

