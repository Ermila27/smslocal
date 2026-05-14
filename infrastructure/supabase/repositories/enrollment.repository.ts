import { supabaseAdmin } from '../admin';
import type { IEnrollmentRepository } from '@/modules/enrollment/repository';
import type {
  EnrollmentRow,
  EnrollmentWithDetails,
  EnrolledStudentWithDetails,
  PreviousEnrollment,
  SectionCapacity,
} from '@/modules/enrollment/types';

export class EnrollmentRepository implements IEnrollmentRepository {
  async getCurrentAcademicYearWithTerms() {
    let { data: year } = await supabaseAdmin
      .from('academic_years')
      .select('*')
      .eq('status', 'REGISTRATION')
      .maybeSingle();

    if (!year) {
      const { data: activeYear } = await supabaseAdmin
        .from('academic_years')
        .select('*')
        .eq('status', 'ACTIVE')
        .maybeSingle();
      year = activeYear;
    }

    if (!year) return null;

    const { data: terms } = await supabaseAdmin
      .from('terms')
      .select('id, status, term_number')
      .eq('academic_year_id', year.id)
      .order('term_number');

    return {
      year: { id: year.id, label: year.label, status: year.status },
      terms: (terms || []).map(t => ({
        id: t.id,
        status: t.status,
        term_number: t.term_number,
      })),
    };
  }

  async getSectionAcademicYear(section_id: string) {
    const { data } = await supabaseAdmin
      .from('sections')
      .select('id, academic_year_id')
      .eq('id', section_id)
      .single();

    if (!data) return null;
    return { section_id: data.id, academic_year_id: data.academic_year_id };
  }

  async findByStudentAndYear(student_id: string, academic_year_id: string): Promise<EnrollmentRow | null> {
    const { data, error } = await supabaseAdmin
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

    if (error || !data) return null;

    return {
      id: data.id,
      student_id: data.student_id,
      section_id: data.section_id,
      status: data.status,
      created_at: data.created_at,
    };
  }

  async getPreviousEnrollment(student_id: string, current_academic_year_id: string): Promise<PreviousEnrollment | null> {
    const { data: enrollment, error } = await supabaseAdmin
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
      .neq('sections.academic_year_id', current_academic_year_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !enrollment) return null;

    const sec = enrollment.section as {
      label: string;
      academic_year: { label: string };
      grade: { level_name: string };
    };

    const { data: result } = await supabaseAdmin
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

  async getSectionsByGradeWithCapacity(grade_id: string, academic_year_id: string): Promise<SectionCapacity[]> {
    const { data: sections, error } = await supabaseAdmin
      .from('sections')
      .select('id, label, max_capacity')
      .eq('grade_id', grade_id)
      .eq('academic_year_id', academic_year_id)
      .eq('is_active', true);

    if (error) {
      console.error('Failed to load sections:', error);
      return [];
    }

    if (!sections || sections.length === 0) return [];

    const sectionsWithCapacity = await Promise.all(
      sections.map(async (section) => {
        const { count } = await supabaseAdmin
          .from('enrollments')
          .select('*', { count: 'exact', head: true })
          .eq('section_id', section.id)
          .eq('status', 'Active');

        const currentStudents = count ?? 0;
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
      })
    );

    return sectionsWithCapacity;
  }

  async getAvailableGrades() {
    const { data } = await supabaseAdmin
      .from('grades')
      .select('id, level_name, display_order')
      .eq('is_active', true)
      .order('display_order');

    return (data || []).map(g => ({
      id: g.id,
      level_name: g.level_name,
      display_order: g.display_order ?? 0,
    }));
  }

  async createEnrollment(dto: { student_id: string; section_id: string }): Promise<EnrollmentRow> {
    const { data, error } = await supabaseAdmin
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
    const { data, error } = await supabaseAdmin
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
      console.error('Failed to load enrollments:', error);
      return [];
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
    const { data, error } = await supabaseAdmin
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

    if (error || !data) return [];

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
    const { error } = await supabaseAdmin
      .from('enrollments')
      .update({ status })
      .eq('id', enrollment_id);

    if (error) {
      throw new Error(`Failed to update enrollment status: ${error.message}`);
    }
  }
}
