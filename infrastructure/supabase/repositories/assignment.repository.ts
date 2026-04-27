// infrastructure/supabase/repositories/assignment.repository.ts
import { supabaseAdmin } from '../admin';
import type { IAssignmentRepository, AssignmentWithJoins } from '@/modules/assignments/repository/assignment.repository.interface';
import type { AssignmentRow } from '@/modules/assignments/types/assignment.types';

export class AssignmentRepository implements IAssignmentRepository {
  async create(data: {
    staff_id: string | null;
    grade_subject_id: string;
    section_id: string;
    term_id: string;
  }): Promise<AssignmentRow> {
    const { data: assignment, error } = await supabaseAdmin
      .from('assignments')
      .insert({
        staff_id: data.staff_id,
        grade_subject_id: data.grade_subject_id,
        section_id: data.section_id,
        term_id: data.term_id,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create assignment: ${error.message}`);
    }

    if (!assignment) {
      throw new Error('No assignment record returned after insert');
    }

    return assignment as AssignmentRow;
  }

  async findById(id: string): Promise<AssignmentRow | null> {
    const { data, error } = await supabaseAdmin
      .from('assignments')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find assignment: ${error.message}`);
    }

    return (data || null) as AssignmentRow | null;
  }

  async exists(params: {
    grade_subject_id: string;
    section_id: string;
    term_id: string;
  }): Promise<boolean> {
    const { data, error } = await supabaseAdmin
      .from('assignments')
      .select('id')
      .eq('grade_subject_id', params.grade_subject_id)
      .eq('section_id', params.section_id)
      .eq('term_id', params.term_id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to check assignment existence: ${error.message}`);
    }

    return !!data;
  }

  async getMarksCount(assignmentId: string): Promise<number> {
    const { count, error } = await supabaseAdmin
      .from('marks')
      .select('*', { count: 'exact', head: true })
      .eq('assignment_id', assignmentId);

    if (error) {
      throw new Error(`Failed to count marks for assignment: ${error.message}`);
    }

    return count || 0;
  }

  async getBySectionAndTerm(sectionId: string, termId: string): Promise<AssignmentRow[]> {
    const { data, error } = await supabaseAdmin
      .from('assignments')
      .select('*')
      .eq('section_id', sectionId)
      .eq('term_id', termId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch assignments for section and term: ${error.message}`);
    }

    return (data || []) as AssignmentRow[];
  }

  async getByTeacherAndTerm(staffId: string, termId: string): Promise<AssignmentRow[]> {
    const { data, error } = await supabaseAdmin
      .from('assignments')
      .select('*')
      .eq('staff_id', staffId)
      .eq('term_id', termId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch assignments for teacher and term: ${error.message}`);
    }

    return (data || []) as AssignmentRow[];
  }

  async updateStatus(assignmentId: string, is_active: boolean): Promise<void> {
    const { error } = await supabaseAdmin
      .from('assignments')
      .update({ is_active })
      .eq('id', assignmentId);

    if (error) {
      throw new Error(`Failed to update assignment status: ${error.message}`);
    }
  }

  async update(id: string, data: { staff_id: string }): Promise<AssignmentRow> {
    const { data: assignment, error } = await supabaseAdmin
      .from('assignments')
      .update({ staff_id: data.staff_id })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update assignment: ${error.message}`);
    }

    if (!assignment) {
      throw new Error('Assignment not found');
    }

    return assignment as AssignmentRow;
  }

  async softDelete(id: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('assignments')
      .update({
        is_active: false,
        deleted_at: new Date().toISOString(),
      } as any)
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to soft delete assignment: ${error.message}`);
    }
  }

  async getBySectionsAndTerm(sectionIds: string[], termId: string): Promise<AssignmentRow[]> {
    if (sectionIds.length === 0) {
      return [];
    }

    const { data, error } = await supabaseAdmin
      .from('assignments')
      .select('*')
      .in('section_id', sectionIds)
      .eq('term_id', termId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch assignments: ${error.message}`);
    }

    return (data || []) as AssignmentRow[];
  }

  async getBySectionsAndTermWithJoins(sectionIds: string[], termId: string): Promise<AssignmentWithJoins[]> {
    if (sectionIds.length === 0) {
      return [];
    }

    const { data, error } = await supabaseAdmin
      .from('assignments')
      .select(`
        *,
        staff:staff(first_name, middle_name, last_name),
        grade_subject:grade_subject_schemes(
          subject:subjects(name, code, category),
          grade:grades(level_name)
        ),
        section:sections(label)
      `)
      .in('section_id', sectionIds)
      .eq('term_id', termId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch assignments with joins: ${error.message}`);
    }

    return (data || []).map((d: any) => ({
      id: d.id,
      staff_id: d.staff_id,
      grade_subject_id: d.grade_subject_id,
      section_id: d.section_id,
      term_id: d.term_id,
      is_active: d.is_active,
      created_at: d.created_at,
      staff_first_name: d.staff?.first_name,
      staff_middle_name: d.staff?.middle_name,
      staff_last_name: d.staff?.last_name,
      subject_name: d.grade_subject?.subject?.name,
      subject_code: d.grade_subject?.subject?.code,
      subject_category: d.grade_subject?.subject?.category,
      grade_name: d.grade_subject?.grade?.level_name,
      section_label: d.section?.label,
    }));
  }
}
