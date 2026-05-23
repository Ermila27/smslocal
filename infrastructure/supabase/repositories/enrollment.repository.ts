import { createSupabaseServerClient } from '../server';
import type { IEnrollmentRepository } from '@/modules/enrollment/repository';
import type {
  EnrollmentRow,
  EnrollmentWithDetails,
  EnrolledStudentWithDetails,
  PreviousEnrollment,
  SectionCapacity,
} from '@/modules/enrollment/types';

export class EnrollmentRepository implements IEnrollmentRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }

  async findByStudentAndYear(student_id: string, academic_year_id: string): Promise<EnrollmentRow | null> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('enrollments')
      .select(`
        id,
        student_id,
        section_id,
        status,
        created_at,
        section:section_id!inner(
          academic_year_id
        )
      `)
      .eq('student_id', student_id)
      .eq('section.academic_year_id', academic_year_id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find enrollment: ${error.message}`);
    }

    if (!data) return null;

    return {
      id: data.id,
      student_id: data.student_id,
      section_id: data.section_id,
      status: data.status,
      created_at: data.created_at,
    };
  }

  async getPreviousEnrollment(student_id: string, current_academic_year_id: string): Promise<PreviousEnrollment | null> {
    const supabase = await this.getClient();
    const { data: enrollment, error } = await supabase
      .from('enrollments')
      .select(`
        id,
        created_at,
        section:sections!inner(
          academic_year_id,
          label,
          academic_year:academic_year_id(label),
          grade:grade_id!inner(level_name)
        )
      `)
      .eq('student_id', student_id)
      .neq('section.academic_year_id', current_academic_year_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch previous enrollment: ${error.message}`);
    }

    if (!enrollment) return null;

    const sec = enrollment.section as {
      label: string;
      academic_year: { label: string };
      grade: { level_name: string };
    };

    const { data: result } = await supabase
      .from('enrollment_results')
      .select('final_average, recommended_outcome')
      .eq('enrollment_id', enrollment.id)
      .maybeSingle();

    return {
      enrollment_id: enrollment.id,
      academic_year_label: sec.academic_year?.label || '',
      grade_name: sec.grade?.level_name || '',
      section_label: sec.label || '',
      final_average: result?.final_average ?? null,
      outcome: (result?.recommended_outcome as 'PROMOTED' | 'REPEATED' | 'FINISHED') ?? null,
    };
  }

  async getSectionsByGradesWithCapacity(grade_ids: string[], academic_year_id: string): Promise<Record<string, SectionCapacity[]>> {
    const supabase = await this.getClient();

    const { data: sections, error: sectionsError } = await supabase
      .from('sections')
      .select('id, label, max_capacity, grade_id')
      .in('grade_id', grade_ids)
      .eq('academic_year_id', academic_year_id)
      .eq('is_active', true);

    if (sectionsError) {
      throw new Error(`Failed to load sections: ${sectionsError.message}`);
    }

    if (!sections || sections.length === 0) {
      const result: Record<string, SectionCapacity[]> = {};
      for (const id of grade_ids) result[id] = [];
      return result;
    }

    const sectionIds = sections.map(s => s.id);

    const { data: enrollments, error: countsError } = await supabase
      .from('enrollments')
      .select('section_id')
      .in('section_id', sectionIds)
      .eq('status', 'Active');

    if (countsError) {
      throw new Error(`Failed to load enrollment counts: ${countsError.message}`);
    }

    const countBySection = new Map<string, number>();
    for (const row of enrollments || []) {
      countBySection.set(row.section_id, (countBySection.get(row.section_id) || 0) + 1);
    }

    const grouped: Record<string, SectionCapacity[]> = {};
    for (const id of grade_ids) grouped[id] = [];

    for (const section of sections) {
      const currentStudents = countBySection.get(section.id) || 0;
      const maxCap = section.max_capacity ?? 40;
      const remaining = maxCap - currentStudents;

      let status: SectionCapacity['status'] = 'Normal';
      if (remaining <= 0) status = 'Over Capacity';
      else if (remaining <= 5) status = 'Near Full';

      grouped[section.grade_id].push({
        id: section.id,
        label: section.label,
        max_capacity: maxCap,
        current_students: currentStudents,
        remaining_spots: remaining,
        status,
      });
    }

    return grouped;
  }

  async getSectionsByGradeWithCapacity(grade_id: string, academic_year_id: string): Promise<SectionCapacity[]> {
    const supabase = await this.getClient();
    const { data: sections, error: sectionsError } = await supabase
      .from('sections')
      .select('id, label, max_capacity')
      .eq('grade_id', grade_id)
      .eq('academic_year_id', academic_year_id)
      .eq('is_active', true);

    if (sectionsError) {
      throw new Error(`Failed to load sections: ${sectionsError.message}`);
    }

    if (!sections || sections.length === 0) return [];

    const sectionIds = sections.map(s => s.id);

    const { data: enrollments, error: countsError } = await supabase
      .from('enrollments')
      .select('section_id')
      .in('section_id', sectionIds)
      .eq('status', 'Active');

    if (countsError) {
      throw new Error(`Failed to load enrollment counts: ${countsError.message}`);
    }

    const countBySection = new Map<string, number>();
    for (const row of enrollments || []) {
      countBySection.set(row.section_id, (countBySection.get(row.section_id) || 0) + 1);
    }

    return sections.map(section => {
      const currentStudents = countBySection.get(section.id) || 0;
      const maxCap = section.max_capacity ?? 40;
      const remaining = maxCap - currentStudents;

      let status: SectionCapacity['status'] = 'Normal';
      if (remaining <= 0) status = 'Over Capacity';
      else if (remaining <= 5) status = 'Near Full';

      return {
        id: section.id,
        label: section.label,
        max_capacity: maxCap,
        current_students: currentStudents,
        remaining_spots: remaining,
        status,
      };
    });
  }

  async createEnrollment(dto: { student_id: string; section_id: string }): Promise<EnrollmentRow> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('enrollments')
      .insert({
        student_id: dto.student_id,
        section_id: dto.section_id,
        status: 'Active',
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create enrollment: ${error.message}`);
    }

    return data;
  }

  async getEnrollmentsBySection(section_id: string): Promise<EnrolledStudentWithDetails[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('enrollments')
      .select(`
        id,
        student_id,
        status,
        created_at,
        student:student_id!inner(
          student_id,
          first_name,
          father_name,
          grand_father_name
        )
      `)
      .eq('section_id', section_id)
      .eq('status', 'Active')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load enrollments: ${error.message}`);
    }

    return (data || []).map((row) => {
      const student = row.student as {
        student_id: string;
        first_name: string;
        father_name: string;
        grand_father_name: string | null;
      };
      return {
        enrollment_id: row.id,
        student_id: row.student_id,
        student_first_name: student?.first_name ?? '',
        student_father_name: student?.father_name ?? '',
        student_grand_father_name: student?.grand_father_name ?? null,
        student_identifier: student?.student_id ?? '',
        status: row.status,
        enrolled_at: row.created_at,
      };
    });
  }

  async getStudentEnrollments(student_id: string): Promise<EnrollmentWithDetails[]> {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from('enrollments')
      .select(`
        id,
        student_id,
        section_id,
        status,
        created_at,
        section:sections!inner(
          label,
          max_capacity,
          academic_year_id,
          grade:grade_id!inner(
            id,
            level_name
          ),
          academic_year:academic_year_id(
            id,
            label,
            is_current
          )
        )
      `)
      .eq('student_id', student_id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch student enrollments: ${error.message}`);
    }

    if (!data) return [];

    return data.map((row: Record<string, unknown>) => {
      const sec = row.section as {
        label: string;
        max_capacity: number;
        academic_year_id: string;
        grade: { id: string; level_name: string };
        academic_year: { id: string; label: string; is_current: boolean };
      };

      return {
        id: row.id as string,
        student_id: row.student_id as string,
        section_id: row.section_id as string,
        status: row.status as string,
        created_at: row.created_at as string | null,
        section_label: sec?.label ?? '',
        max_capacity: sec?.max_capacity ?? 0,
        grade_id: sec?.grade?.id ?? '',
        grade_name: sec?.grade?.level_name ?? '',
        academic_year_id: sec?.academic_year_id ?? '',
        academic_year_label: sec?.academic_year?.label ?? '',
        is_current_year: sec?.academic_year?.is_current ?? false,
      };
    });
  }

  async updateEnrollmentStatus(enrollment_id: string, status: 'Withdrawn'): Promise<void> {
    const supabase = await this.getClient();
    const { error } = await supabase
      .from('enrollments')
      .update({ status })
      .eq('id', enrollment_id);

    if (error) {
      throw new Error(`Failed to update enrollment status: ${error.message}`);
    }
  }
}
