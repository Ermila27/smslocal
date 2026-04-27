// infrastructure/supabase/repositories/enrollment.repository.ts
import { supabaseAdmin } from '../admin';
import type { IEnrollmentRepository, SectionWithStats, AcademicYearWithTerms } from '@/modules/enrollment/repository';
import type { 
  EnrollmentRow, 
  EnrollmentWithDetails,
  PreviousEnrollmentSummary,
  CreateEnrollmentDto 
} from '@/modules/enrollment/types';

export class EnrollmentRepository implements IEnrollmentRepository {
  async getCurrentAcademicYearWithTerms(): Promise<AcademicYearWithTerms | null> {
    const { data: year, error } = await supabaseAdmin
      .from('academic_years')
      .select('*')
      .eq('is_current', true)
      .single();

    if (error || !year) return null;

    const { data: terms } = await supabaseAdmin
      .from('terms')
      .select('*')
      .eq('academic_year_id', year.id)
      .order('term_number');

    return { 
      year: { id: year.id, label: year.label, is_current: true }, 
      terms: (terms || []).map(t => ({ 
        id: t.id, 
        status: t.status, 
        term_number: t.term_number 
      })) 
    };
  }

  async findByStudentAndYear(student_id: string, academic_year_id: string): Promise<EnrollmentRow | null> {
    const { data, error } = await supabaseAdmin
      .from('enrollments')
      .select('*')
      .eq('student_id', student_id)
      .eq('academic_year_id', academic_year_id)
      .maybeSingle();

    if (error) return null;
    return data;
  }

  async getPreviousEnrollment(student_id: string): Promise<PreviousEnrollmentSummary | null> {
    const { data: currentYear } = await supabaseAdmin
      .from('academic_years')
      .select('id')
      .eq('is_current', true)
      .single();

    if (!currentYear) return null;

    const { data, error } = await supabaseAdmin
      .from('enrollments')
      .select(`
        id,
        status,
        final_average,
        section:section_id(label, grade:grade_id(id, level_name)),
        academic_year:academic_year_id(label)
      `)
      .eq('student_id', student_id)
      .neq('academic_year_id', currentYear.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) return null;

    return {
      enrollment_id: data.id,
      academic_year_label: (data.academic_year as { label: string })?.label || '',
      grade_level: (data.section as { grade: { level_name: string } })?.grade?.level_name || '',
      section_label: (data.section as { label: string })?.label || '',
      status: data.status as 'Active' | 'Promoted' | 'Failed' | 'Left',
      final_average: data.final_average,
    };
  }

  async getSectionWithStats(section_id: string): Promise<SectionWithStats | null> {
    const { data, error } = await supabaseAdmin
      .from('sections')
      .select(`
        id,
        label,
        max_capacity,
        grade:grades(id, level_name)
      `)
      .eq('id', section_id)
      .single();

    if (error || !data) return null;

    const { count } = await supabaseAdmin
      .from('enrollments')
      .select('id', { count: 'exact', head: true })
      .eq('section_id', section_id)
      .neq('status', 'Left');

    const currentStudents = count || 0;
    const maxCapacity = data.max_capacity || 40;
    const remainingSpots = maxCapacity - currentStudents;

    const gradeData = data.grade as { id: string; level_name: string } | null;

    return {
      id: data.id,
      label: data.label,
      max_capacity: maxCapacity,
      current_students: currentStudents,
      remaining_spots: remainingSpots,
      grade: gradeData || { id: '', level_name: '' },
    };
  }

  async getSectionWithDetails(section_id: string): Promise<SectionWithStats | null> {
    return this.getSectionWithStats(section_id);
  }

  async getAvailableGrades(): Promise<Array<{ id: string; level_name: string; display_order?: number }>> {
    const { data, error } = await supabaseAdmin
      .from('grades')
      .select('id, level_name, display_order')
      .eq('is_active', true)
      .order('display_order');

    if (error) return [];
    return data;
  }

  async getSectionsByGrade(grade_id: string): Promise<SectionWithStats[]> {
    const { data, error } = await supabaseAdmin
      .from('sections')
      .select('id, label, max_capacity')
      .eq('grade_id', grade_id)
      .eq('is_active', true);

    if (error || !data) return [];

    const sections: SectionWithStats[] = [];

    for (const section of data) {
      const { count } = await supabaseAdmin
        .from('enrollments')
        .select('id', { count: 'exact', head: true })
        .eq('section_id', section.id)
        .neq('status', 'Left');

      const currentStudents = count || 0;
      const remaining = (section.max_capacity || 40) - currentStudents;

      sections.push({
        id: section.id,
        label: section.label,
        max_capacity: section.max_capacity || 40,
        current_students: currentStudents,
        remaining_spots: remaining,
        grade: { id: grade_id, level_name: '' },
      });
    }

    return sections;
  }

  async createEnrollment(dto: CreateEnrollmentDto, academic_year_id: string): Promise<EnrollmentRow> {
    const { data, error } = await supabaseAdmin
      .from('enrollments')
      .insert({
        student_id: dto.student_id,
        section_id: dto.section_id,
        academic_year_id,
        status: 'Active',
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create enrollment: ${error.message}`);
    }

    return data;
  }

  async getStudentEnrollments(student_id: string): Promise<EnrollmentWithDetails[]> {
    const { data, error } = await supabaseAdmin
      .from('enrollments')
      .select(`
        id,
        status,
        final_average,
        conduct_grade,
        created_at,
        academic_year:academic_years(id, label, is_current),
        section:sections(id, label, max_capacity, grade:grades(id, level_name))
      `)
      .eq('student_id', student_id)
      .order('created_at', { ascending: false });

    if (error) return [];

    return (data || []).map((row: Record<string, unknown>) => ({
      id: row.id as string,
      student_id,
      section_id: (row.section as { id: string }).id,
      academic_year_id: (row.academic_year as { id: string }).id,
      status: row.status as string,
      final_average: row.final_average as number | null,
      conduct_grade: row.conduct_grade as string | null,
      created_at: row.created_at as string,
      updated_at: null,
      section: {
        id: (row.section as { id: string }).id,
        label: (row.section as { label: string }).label,
        max_capacity: (row.section as { max_capacity: number }).max_capacity || 40,
        current_students: 0,
        remaining_spots: 0,
      },
      grade: {
        id: (row.section as { grade: { id: string } })?.grade?.id || '',
        level_name: (row.section as { grade: { level_name: string } })?.grade?.level_name || '',
      },
      academic_year: {
        id: (row.academic_year as { id: string }).id,
        label: (row.academic_year as { label: string }).label,
        is_current: (row.academic_year as { is_current: boolean }).is_current,
      },
    })) as EnrollmentWithDetails[];
  }

  async updateEnrollmentStatus(enrollment_id: string, status: 'Left'): Promise<void> {
    const { error } = await supabaseAdmin
      .from('enrollments')
      .update({ status })
      .eq('id', enrollment_id);

    if (error) {
      throw new Error(`Failed to update enrollment status: ${error.message}`);
    }
  }
}