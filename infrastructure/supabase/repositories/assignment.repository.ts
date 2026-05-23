import { createSupabaseServerClient } from '../server';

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

import type { Database } from '../autoDbTypes';

export class TeachingAssignmentRepository
  implements ITeachingAssignmentRepository
{
  private async getClient() {
    return createSupabaseServerClient();
  }

  async create(
    data: CreateTeachingAssignmentDto
  ): Promise<TeachingAssignmentRow> {
    const payload: TeachingAssignmentInsert = {
      grade_subject_id: data.grade_subject_id,
      section_id: data.section_id,
      staff_id: data.staff_id,
      created_by: data.created_by ?? null,
    };

    const { data: assignment, error } = await (await this.getClient())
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

  async deactivateAssignment(
    assignmentId: string
  ): Promise<void> {
    const { error } = await (await this.getClient())
      .from('teaching_assignments')
      .update({
        is_active: false,
        ended_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', assignmentId);

    if (error) {
      throw new Error(
        `Failed to deactivate teaching assignment: ${error.message}`
      );
    }
  }

  async findById(
    assignmentId: string
  ): Promise<TeachingAssignmentRow | null> {
    const { data, error } = await (await this.getClient())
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

  async findActiveAssignment(
    params: TeachingAssignmentLookupParams
  ): Promise<TeachingAssignmentRow | null> {
    const { data, error } = await (await this.getClient())
      .from('teaching_assignments')
      .select('*')
      .eq('grade_subject_id', params.grade_subject_id)
      .eq('section_id', params.section_id)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to find active assignment: ${error.message}`
      );
    }

    return (data || null) as TeachingAssignmentRow | null;
  }

  async getAssignmentsBySection(
    sectionId: string
  ): Promise<TeachingAssignmentDetails[]> {
    const { data, error } = await (await this.getClient())
      .from('teaching_assignments')
      .select(`
        id,
        section_id,
        grade_subject_id,
        staff_id,
        is_active,
        assigned_at,
        ended_at,
        created_at,
        updated_at,

        section:sections (
          id,
          label
        ),

        staff:staff!teaching_assignments_staff_id_fkey (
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
        )
      `)
      .eq('section_id', sectionId)
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch section assignments: ${error.message}`
      );
    }

    return this.mapAssignments(data || []);
  }

  async getAssignmentsBySections(
    sectionIds: string[]
  ): Promise<TeachingAssignmentDetails[]> {
    if (sectionIds.length === 0) {
      return [];
    }

    const { data, error } = await (await this.getClient())
      .from('teaching_assignments')
      .select(`
        id,
        section_id,
        grade_subject_id,
        staff_id,
        is_active,
        assigned_at,
        ended_at,
        created_at,
        updated_at,

        section:sections (
          id,
          label
        ),

        staff:staff!teaching_assignments_staff_id_fkey (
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
        )
      `)
      .in('section_id', sectionIds)
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch multi-section assignments: ${error.message}`
      );
    }

    return this.mapAssignments(data || []);
  }

  async getAssignmentsByTeacher(
    teacherId: string,
    sectionIds?: string[]
  ): Promise<TeachingAssignmentDetails[]> {
    let query = (await this.getClient())
      .from('teaching_assignments')
      .select(`
        id,
        section_id,
        grade_subject_id,
        staff_id,
        is_active,
        assigned_at,
        ended_at,
        created_at,
        updated_at,

        section:sections (
          id,
          label
        ),

        staff:staff!teaching_assignments_staff_id_fkey (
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
        )
      `)
      .eq('staff_id', teacherId)
      .eq('is_active', true);

    if (sectionIds && sectionIds.length > 0) {
      query = query.in('section_id', sectionIds);
    }

    const { data, error } = await query.order('created_at', { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch teacher assignments: ${error.message}`
      );
    }

    return this.mapAssignments(data || []);
  }

  async countTeacherAssignments(
    teacherId: string
  ): Promise<number> {
    const { count, error } = await (await this.getClient())
      .from('teaching_assignments')
      .select('*', { count: 'exact', head: true })
      .eq('staff_id', teacherId)
      .eq('is_active', true);

    if (error) {
      throw new Error(
        `Failed to count teacher assignments: ${error.message}`
      );
    }

    return count || 0;
  }

  async getSectionTeachingRows(
    sectionId: string
  ): Promise<SectionTeachingAssignmentRow[]> {
    const { data: section, error: sectionError } = await (await this.getClient())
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

    const supabase = await this.getClient();

    const [{ data: gradeSubjects, error: gradeSubjectsError }, { data: assignments, error: assignmentsError }] =
      await Promise.all([
        supabase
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
          .eq('is_active', true),
        supabase
          .from('teaching_assignments')
          .select(`
            id,
            grade_subject_id,
            staff_id,
            is_active
          `)
          .eq('section_id', sectionId)
          .eq('is_active', true),
      ]);

    if (gradeSubjectsError) {
      throw new Error(
        `Failed to fetch grade subjects for section: ${gradeSubjectsError.message}`
      );
    }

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
      { first_name: string; middle_name: string | null; last_name: string; staff_id_string: string | null }
    >();

    const workloadByTeacher = new Map<string, number>();

    if (teacherIds.length > 0) {
      const supabase = await this.getClient();

      const [{ data: staffRows, error: staffError }, { data: workloadRows, error: workloadError }] =
        await Promise.all([
          supabase
            .from('staff')
            .select('id, first_name, middle_name, last_name, staff_id_string')
            .in('id', teacherIds),
          supabase
            .from('teaching_assignments')
            .select('staff_id')
            .eq('is_active', true)
            .in('staff_id', teacherIds),
        ]);

      if (staffError) {
        throw new Error(
          `Failed to fetch assigned teachers: ${staffError.message}`
        );
      }

      if (workloadError) {
        throw new Error(
          `Failed to fetch teacher workloads: ${workloadError.message}`
        );
      }

      for (const staff of staffRows ?? []) {
        staffById.set(staff.id, staff);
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
          ? [staff.first_name, staff.middle_name, staff.last_name]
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
          teacher_staff_id: staff?.staff_id_string ?? null,
          workload_count: assignment?.staff_id
            ? workloadByTeacher.get(assignment.staff_id) ?? 0
            : 0,
          is_active: assignment?.is_active ?? false,
          status: assignment ? 'assigned' : 'missing',
        } satisfies SectionTeachingAssignmentRow;
      })
      .sort((a, b) => a.subject_name.localeCompare(b.subject_name));
  }

  async getAssignmentHistory(
    sectionId: string,
    gradeSubjectId?: string
  ): Promise<TeachingAssignmentDetails[]> {
    let query = (await this.getClient())
      .from('teaching_assignments')
      .select(`
        id,
        section_id,
        grade_subject_id,
        staff_id,
        is_active,
        assigned_at,
        ended_at,
        created_at,
        updated_at,

        section:sections (
          id,
          label
        ),

        staff:staff!teaching_assignments_staff_id_fkey (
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
        )
      `)
      .eq('section_id', sectionId)
      .order('assigned_at', { ascending: false });

    if (gradeSubjectId) {
      query = query.eq('grade_subject_id', gradeSubjectId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(
        `Failed to fetch assignment history: ${error.message}`
      );
    }

    return this.mapAssignments(data || []);
  }

  private mapAssignments(rows: any[]): TeachingAssignmentDetails[] {
    return rows.map((row) => ({
      id: row.id,
      section_id: row.section_id,
      grade_subject_id: row.grade_subject_id,
      staff_id: row.staff_id,
      is_active: row.is_active ?? true,
      assigned_at: row.assigned_at ?? null,
      ended_at: row.ended_at ?? null,
      created_at: row.created_at,
      updated_at: row.updated_at,
      subject_name: row.grade_subject?.subject?.name ?? '',
      subject_code: row.grade_subject?.subject?.code ?? '',
      subject_category: row.grade_subject?.subject?.category ?? null,
      grade_name: row.grade_subject?.grade?.level_name ?? '',
      section_label: row.section?.label ?? '',
      teacher_name: [row.staff?.first_name, row.staff?.middle_name, row.staff?.last_name]
        .filter(Boolean)
        .join(' '),
    }));
  }
}
