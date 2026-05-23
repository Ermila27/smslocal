// infrastructure/supabase/repositories/student.repository.ts
import { createSupabaseServerClient } from '../server';
import type { IStudentRepository } from '@/modules/student/repository/student.repository.interface';
import type { StudentRow, GuardianRow, GuardianWithPrimary, StudentListFilters, PaginatedStudentResult } from '@/modules/student/types/student.types';
import { StudentInsert } from '../database.types';

export class StudentRepository implements IStudentRepository {
  private async getClient() {
    return createSupabaseServerClient();
  }
  async generateStudentId(): Promise<string> {
    const { data, error } = await (await this.getClient()).rpc('generate_student_id');

    if (error || !data) {
      throw new Error(`Failed to generate student ID: ${error?.message || 'Unknown error'}`);
    }

    return data as string;
  }

 async createStudent(data: {
    student_id: string;
    first_name: string;
    father_name: string;
    grand_father_name?: string | null;
    date_of_birth?: string | null;
    gender: 'Male' | 'Female';
    phone?: string | null;
    address?: string | null;
    is_active?: boolean;
  }): Promise<StudentRow> {
    const insertData: StudentInsert = {
      student_id: data.student_id,
      first_name: data.first_name,
      father_name: data.father_name,
      grand_father_name: data.grand_father_name ?? null,
      date_of_birth: data.date_of_birth ?? null,
      gender: data.gender,
      phone: data.phone ?? null,
      address: data.address ?? null,
      is_active: data.is_active ?? true,
    };

    const { data: student, error } = await (await this.getClient())
      .from('students')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create student: ${error.message}`);
    }

    if (!student) {
      throw new Error('No student record returned after insert');
    }

    return student as StudentRow;
  }

  async createGuardian(data: {
    first_name: string;
    last_name: string;
    phone?: string | null;
    relation_type: 'father' | 'mother' | 'guardian';
  }): Promise<GuardianRow> {
    const { data: guardian, error } = await (await this.getClient())
      .from('guardians')
      .insert({
        first_name: data.first_name,
        last_name: data.last_name,
        phone: data.phone ?? null,
        relation_type: data.relation_type,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create guardian: ${error.message}`);
    }

    if (!guardian) {
      throw new Error('No guardian record returned after insert');
    }

    return guardian as GuardianRow;
  }

  async linkStudentToGuardians(links: Array<{
    student_id: string;
    guardian_id: string;
    is_primary: boolean;
  }>): Promise<void> {
    const insertData = links.map(l => ({
      student_id: l.student_id,
      guardian_id: l.guardian_id,
      is_primary: l.is_primary,
    }));

    const { error } = await (await this.getClient())
      .from('student_guardians')
      .insert(insertData);

    if (error) {
      throw new Error(`Failed to link student to guardians: ${error.message}`);
    }
  }

  async findById(id: string, withGuardians = false): Promise<(StudentRow & { guardians?: GuardianWithPrimary[] }) | null> {
    const { data: student, error } = await (await this.getClient())
      .from('students')
      .select('*')
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find student by id: ${error.message}`);
    }

    if (!student) return null;

    if (withGuardians) {
      const { data: links, error: linkError } = await (await this.getClient())
        .from('student_guardians')
        .select(`
          is_primary,
          guardians (*)
        `)
        .eq('student_id', id);

      if (linkError) {
        throw new Error(`Failed to load guardians: ${linkError.message}`);
      }

      return {
        ...(student as StudentRow),
        guardians: (links || []).map(l => ({
          ...(l.guardians as GuardianRow),
          is_primary: l.is_primary ?? false,
        })),
      };
    }

    return student as StudentRow;
  }

  async findByStudentIdString(studentIdString: string): Promise<StudentRow | null> {
    const { data, error } = await (await this.getClient())
      .from('students')
      .select('*')
      .eq('student_id', studentIdString)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find student by student_id_string: ${error.message}`);
    }

    return data as StudentRow | null;
  }

  async getAll(filters?: { is_active?: boolean; gender?: 'Male' | 'Female' }): Promise<StudentRow[]> {
    let query = (await this.getClient())
      .from('students')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.is_active !== undefined) {
      query = query.eq('is_active', filters.is_active);
    } else {
      query = query.eq('is_active', true);
    }

    if (filters?.gender) {
      query = query.eq('gender', filters.gender);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch students: ${error.message}`);
    }

    return (data || []) as StudentRow[];
  }

  async getPaginated(params: StudentListFilters): Promise<PaginatedStudentResult> {
    const { page = 1, pageSize = 20, search, gender, is_active } = params;

    let countQuery = (await this.getClient())
      .from('students')
      .select('*', { count: 'exact', head: true });

    let dataQuery = (await this.getClient())
      .from('students')
      .select('*')
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (is_active !== undefined) {
      countQuery = countQuery.eq('is_active', is_active);
      dataQuery = dataQuery.eq('is_active', is_active);
    } else {
      countQuery = countQuery.eq('is_active', true);
      dataQuery = dataQuery.eq('is_active', true);
    }

    if (gender) {
      countQuery = countQuery.eq('gender', gender);
      dataQuery = dataQuery.eq('gender', gender);
    }

    if (search) {
      const pattern = `%${search}%`;
      const filter = `or(first_name.ilike.${pattern},father_name.ilike.${pattern},grand_father_name.ilike.${pattern},student_id.ilike.${pattern})`;
      countQuery = countQuery.or(filter);
      dataQuery = dataQuery.or(filter);
    }

    const [{ count }, { data, error }] = await Promise.all([
      countQuery,
      dataQuery,
    ]);

    if (error) {
      throw new Error(`Failed to fetch paginated students: ${error.message}`);
    }

    return {
      data: (data || []) as StudentRow[],
      total: count ?? 0,
      page,
      pageSize,
      totalPages: count ? Math.ceil(count / pageSize) : 0,
    };
  }

  async updateStudent(id: string, data: Partial<StudentRow>): Promise<StudentRow> {
    const { data: student, error } = await (await this.getClient())
      .from('students')
      .update(data)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update student: ${error.message}`);
    }

    if (!student) {
      throw new Error('Student not found');
    }

    return student as StudentRow;
  }

  async softDelete(id: string): Promise<void> {
    const { error } = await (await this.getClient())
      .from('students')
      .update({
        is_active: false,
        deleted_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to soft delete student: ${error.message}`);
    }
  }

  async getGuardiansByStudentId(studentId: string): Promise<GuardianWithPrimary[]> {
    const { data, error } = await (await this.getClient())
      .from('student_guardians')
      .select(`
        is_primary,
        guardians (*)
      `)
      .eq('student_id', studentId);

    if (error) {
      throw new Error(`Failed to get guardians: ${error.message}`);
    }

    return (data || []).map(item => ({
      ...(item.guardians as GuardianRow),
      is_primary: item.is_primary ?? false,
    }));
  }

  // Removed getCurrentEnrollment - belongs in enrollment module
}