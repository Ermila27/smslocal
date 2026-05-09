// infrastructure/supabase/repositories/assignment.repository.ts

import { supabaseAdmin } from '../admin';

import type { Database } from '../autoDbTypes';

import type { ITeachingAssignmentRepository } from '@/modules/assignments/repository/assignment.repository.interface';

import type {
  CreateTeachingAssignmentDto,
  SectionTeachingAssignmentRow,
  TeachingAssignmentDetails,
  TeachingAssignmentLookupParams,
  TeachingAssignmentRow,
} from '@/modules/assignments/types';

type TeachingAssignmentInsert =
  Database['public']['Tables']['teaching_assignments']['Insert'];

export class TeachingAssignmentRepository
  implements ITeachingAssignmentRepository
{
  /* -------------------------------------------------------------------------- */
  /*                                   CREATE                                   */
  /* -------------------------------------------------------------------------- */

  async create(
    data: CreateTeachingAssignmentDto
  ): Promise<TeachingAssignmentRow> {
    const payload: TeachingAssignmentInsert = {
      grade_subject_id: data.grade_subject_id,
      section_id: data.section_id,
      term_id: data.term_id,
      staff_id: data.staff_id,
      created_by: data.created_by ?? null,
    };

    const { data: assignment, error } = await supabaseAdmin
      .from('teaching_assignments')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(
        `Failed to create teaching assignment: ${error.message}`
      );
    }

    if (!assignment) {
      throw new Error('Teaching assignment was not created');
    }

    return assignment as TeachingAssignmentRow;
  }

  /* -------------------------------------------------------------------------- */
  /*                              UPDATE TEACHER                                */
  /* -------------------------------------------------------------------------- */

  async updateTeacher(
    assignmentId: string,
    staffId: string
  ): Promise<TeachingAssignmentRow> {
    const { data: assignment, error } = await supabaseAdmin
      .from('teaching_assignments')
      .update({
        staff_id: staffId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', assignmentId)
      .select('*')
      .single();

    if (error) {
      throw new Error(
        `Failed to update assignment teacher: ${error.message}`
      );
    }

    if (!assignment) {
      throw new Error('Teaching assignment not found');
    }

    return assignment as TeachingAssignmentRow;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   EXISTS                                   */
  /* -------------------------------------------------------------------------- */

  async exists(
    params: TeachingAssignmentLookupParams
  ): Promise<boolean> {
    const { data, error } = await supabaseAdmin
      .from('teaching_assignments')
      .select('id')
      .eq('grade_subject_id', params.grade_subject_id)
      .eq('section_id', params.section_id)
      .eq('term_id', params.term_id)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to check teaching assignment existence: ${error.message}`
      );
    }

    return !!data;
  }

  /* -------------------------------------------------------------------------- */
  /*                                  FIND ONE                                  */
  /* -------------------------------------------------------------------------- */

  async findById(
    assignmentId: string
  ): Promise<TeachingAssignmentRow | null> {
    const { data, error } = await supabaseAdmin
      .from('teaching_assignments')
      .select('*')
      .eq('id', assignmentId)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to fetch teaching assignment: ${error.message}`
      );
    }

    return (data || null) as TeachingAssignmentRow | null;
  }

  /* -------------------------------------------------------------------------- */
  /*                           SECTION ASSIGNMENTS                              */
  /* -------------------------------------------------------------------------- */

  async getAssignmentsBySection(
    sectionId: string,
    termId: string
  ): Promise<TeachingAssignmentDetails[]> {
    const { data, error } = await supabaseAdmin
      .from('teaching_assignments')
      .select(`
        id,
        term_id,
        section_id,
        grade_subject_id,
        staff_id,
        created_at,

        section:sections (
          id,
          label
        ),

        staff:staff (
          id,
          first_name,
          middle_name,
          last_name
        ),

        grade_subject:grade_subject_schemes (
          id,

          subject:subjects (
            id,
            name,
            code,
            category
          ),

          grade:grades (
            id,
            level_name
          )
        ),

        term:terms (
          id,
          name
        )
      `)
      .eq('section_id', sectionId)
      .eq('term_id', termId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch section assignments: ${error.message}`
      );
    }

    return this.mapAssignments(data || []);
  }

  /* -------------------------------------------------------------------------- */
  /*                          MULTI SECTION ASSIGNMENTS                         */
  /* -------------------------------------------------------------------------- */

  async getAssignmentsBySections(
    sectionIds: string[],
    termId: string
  ): Promise<TeachingAssignmentDetails[]> {
    if (sectionIds.length === 0) {
      return [];
    }

    const { data, error } = await supabaseAdmin
      .from('teaching_assignments')
      .select(`
        id,
        term_id,
        section_id,
        grade_subject_id,
        staff_id,
        created_at,

        section:sections (
          id,
          label
        ),

        staff:staff (
          id,
          first_name,
          middle_name,
          last_name
        ),

        grade_subject:grade_subject_schemes (
          id,

          subject:subjects (
            id,
            name,
            code,
            category
          ),

          grade:grades (
            id,
            level_name
          )
        ),

        term:terms (
          id,
          name
        )
      `)
      .in('section_id', sectionIds)
      .eq('term_id', termId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch multi-section assignments: ${error.message}`
      );
    }

    return this.mapAssignments(data || []);
  }

  /* -------------------------------------------------------------------------- */
  /*                           TEACHER ASSIGNMENTS                              */
  /* -------------------------------------------------------------------------- */

  async getAssignmentsByTeacher(
    staffId: string,
    termId: string
  ): Promise<TeachingAssignmentDetails[]> {
    const { data, error } = await supabaseAdmin
      .from('teaching_assignments')
      .select(`
        id,
        term_id,
        section_id,
        grade_subject_id,
        staff_id,
        created_at,

        section:sections (
          id,
          label
        ),

        staff:staff (
          id,
          first_name,
          middle_name,
          last_name
        ),

        grade_subject:grade_subject_schemes (
          id,

          subject:subjects (
            id,
            name,
            code,
            category
          ),

          grade:grades (
            id,
            level_name
          )
        ),

        term:terms (
          id,
          name
        )
      `)
      .eq('staff_id', staffId)
      .eq('term_id', termId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch teacher assignments: ${error.message}`
      );
    }

    return this.mapAssignments(data || []);
  }

  /* -------------------------------------------------------------------------- */
  /*                                  MAPPERS                                   */
  /* -------------------------------------------------------------------------- */

  private mapAssignments(rows: any[]): TeachingAssignmentDetails[] {
    return rows.map((row) => ({
      id: row.id,

      term_id: row.term_id,
      section_id: row.section_id,
      grade_subject_id: row.grade_subject_id,
      staff_id: row.staff_id,

      created_at: row.created_at,

      subject_name: row.grade_subject?.subject?.name ?? '',
      subject_code: row.grade_subject?.subject?.code ?? '',
      subject_category: row.grade_subject?.subject?.category ?? null,

      grade_name: row.grade_subject?.grade?.level_name ?? '',

      section_label: row.section?.label ?? '',

      term_name: row.term?.name ?? '',

      teacher_name: [
        row.staff?.first_name,
        row.staff?.middle_name,
        row.staff?.last_name,
      ]
        .filter(Boolean)
        .join(' '),
    }));
  }

  /* -------------------------------------------------------------------------- */
  /*                         SECTION TEACHING OVERVIEW ROWS                     */
  /* -------------------------------------------------------------------------- */

  async getSectionTeachingRows(
    sectionId: string,
    termId: string
  ): Promise<SectionTeachingAssignmentRow[]> {
    const { data: section, error: sectionError } = await supabaseAdmin
      .from('sections')
      .select('id, grade_id, academic_year_id')
      .eq('id', sectionId)
      .maybeSingle();

    if (sectionError) {
      throw new Error(
        `Failed to fetch section for teaching rows: ${sectionError.message}`
      );
    }

    if (!section) {
      throw new Error('Section not found');
    }

    const { data: gradeSubjects, error: gradeSubjectsError } =
      await supabaseAdmin
        .from('grade_subject_schemes')
        .select(`
          id,
          subject:subjects (
            id,
            name,
            code,
            category
          )
        `)
        .eq('grade_id', section.grade_id)
        .eq('academic_year_id', section.academic_year_id)
        .eq('is_active', true);

    if (gradeSubjectsError) {
      throw new Error(
        `Failed to fetch grade subjects for section: ${gradeSubjectsError.message}`
      );
    }

    const { data: assignments, error: assignmentsError } =
      await supabaseAdmin
        .from('teaching_assignments')
        .select(`
          id,
          grade_subject_id,
          staff_id
        `)
        .eq('section_id', sectionId)
        .eq('term_id', termId);

    if (assignmentsError) {
      throw new Error(
        `Failed to fetch teaching assignments for section: ${assignmentsError.message}`
      );
    }

    const assignmentByGradeSubject = new Map(
      (assignments ?? []).map((assignment) => [
        assignment.grade_subject_id,
        assignment,
      ])
    );

    const teacherIds = Array.from(
      new Set(
        (assignments ?? [])
          .map((assignment) => assignment.staff_id)
          .filter(Boolean)
      )
    );

    const staffById = new Map<
      string,
      {
        first_name: string;
        middle_name: string | null;
        last_name: string;
      }
    >();

    if (teacherIds.length > 0) {
      const { data: staffRows, error: staffError } =
        await supabaseAdmin
          .from('staff')
          .select('id, first_name, middle_name, last_name')
          .in('id', teacherIds);

      if (staffError) {
        throw new Error(
          `Failed to fetch assigned teachers: ${staffError.message}`
        );
      }

      for (const staff of staffRows ?? []) {
        staffById.set(staff.id, staff);
      }
    }

    const workloadByTeacher = new Map<string, number>();

    if (teacherIds.length > 0) {
      const { data: workloadRows, error: workloadError } =
        await supabaseAdmin
          .from('teaching_assignments')
          .select('staff_id')
          .eq('term_id', termId)
          .in('staff_id', teacherIds);

      if (workloadError) {
        throw new Error(
          `Failed to fetch teacher workloads: ${workloadError.message}`
        );
      }

      for (const row of workloadRows ?? []) {
        workloadByTeacher.set(
          row.staff_id,
          (workloadByTeacher.get(row.staff_id) ?? 0) + 1
        );
      }
    }

    return (gradeSubjects ?? [])
      .map((gradeSubject) => {
        const assignment = assignmentByGradeSubject.get(gradeSubject.id);
        const staff = assignment?.staff_id
          ? staffById.get(assignment.staff_id)
          : null;
        const teacherName = staff
          ? [
              staff.first_name,
              staff.middle_name,
              staff.last_name,
            ]
              .filter(Boolean)
              .join(' ')
          : null;

        return {
          assignment_id: assignment?.id ?? null,
          grade_subject_id: gradeSubject.id,
          subject_name: gradeSubject.subject?.name ?? '',
          subject_code: gradeSubject.subject?.code ?? null,
          subject_category: gradeSubject.subject?.category ?? null,
          teacher_id: assignment?.staff_id ?? null,
          teacher_name: teacherName,
          workload_count: assignment?.staff_id
            ? workloadByTeacher.get(assignment.staff_id) ?? 0
            : 0,
          status: assignment ? 'assigned' : 'missing',
        } satisfies SectionTeachingAssignmentRow;
      })
      .sort((a, b) => a.subject_name.localeCompare(b.subject_name));
  }
  


  async countTeacherAssignments(
  teacherId: string,
  termId: string
): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('teaching_assignments')
    .select('*', {
      count: 'exact',
      head: true,
    })
    .eq('staff_id', teacherId)
    .eq('term_id', termId);

  if (error) {
    throw new Error(
      `Failed to count teacher assignments: ${error.message}`
    );
  }

  return count || 0;
}
}


