// infrastructure/supabase/repositories/staff.repository.ts
import { supabaseAdmin } from '../admin';
import type { IStaffRepository, PaginatedResult } from '@/modules/staff/repository/staff.repository.interface';
import type { StaffRow } from '@/modules/staff/types/staff.types';
import type { Database } from '../autoDbTypes';

type StaffInsert = Database['public']['Tables']['staff']['Insert'];
type StaffUpdate = Database['public']['Tables']['staff']['Update'];

export class StaffRepository implements IStaffRepository {
  async create(data: {
    user_id: string;
    staff_id_string?: string;
    username: string;
    first_name: string;
    middle_name: string;
    last_name: string;
    role: 'admin' | 'registrar' | 'teacher';
    department?: string | null;
    national_id?: string | null;
    must_change_password: boolean;
    is_active: boolean;
  }): Promise<StaffRow> {
    const { data: staffId, error: staffIdError } = await supabaseAdmin.rpc('generate_staff_id');
    
    if (staffIdError || !staffId) {
      throw new Error(`Failed to generate staff ID: ${staffIdError?.message || 'Unknown error'}`);
    }

    const insertData: StaffInsert = {
      user_id: data.user_id,
      staff_id_string: staffId as string,
      username: data.username,
      first_name: data.first_name,
      middle_name: data.middle_name,
      last_name: data.last_name,
      role: data.role,
      department: data.department ?? null,
      national_id: data.national_id ?? null,
      must_change_password: data.must_change_password,
      is_active: data.is_active,
    };

    const { data: staff, error } = await supabaseAdmin
      .from('staff')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create staff record: ${error.message}`);
    }

    if (!staff) {
      throw new Error('No staff record returned after insert');
    }

    return staff as StaffRow;
  }

  async isUsernameTaken(username: string): Promise<boolean> {
    const { data, error } = await supabaseAdmin
      .from('staff')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to check username: ${error.message}`);
    }

    return !!data;
  }

  async findByUsername(username: string): Promise<StaffRow | null> {
    const { data, error } = await supabaseAdmin
      .from('staff')
      .select('*')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find staff by username: ${error.message}`);
    }

    return data as StaffRow | null;
  }

  async findById(id: string): Promise<StaffRow | null> {
    const { data, error } = await supabaseAdmin
      .from('staff')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find staff by id: ${error.message}`);
    }

    return data as StaffRow | null;
  }

  async getAll(role?: 'admin' | 'registrar' | 'teacher'): Promise<StaffRow[]> {
    let query = supabaseAdmin.from('staff').select('*').order('created_at', { ascending: false });

    if (role) {
      query = query.eq('role', role);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch staff: ${error.message}`);
    }

    return (data || []) as StaffRow[];
  }

  async update(id: string, data: Partial<StaffRow>): Promise<StaffRow> {
    const updateData: StaffUpdate = { ...data };

    const { data: staff, error } = await supabaseAdmin
      .from('staff')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update staff: ${error.message}`);
    }

    if (!staff) {
      throw new Error('Staff not found');
    }

    return staff as StaffRow;
  }

  async softDelete(id: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('staff')
      .update({
        is_active: false,
        deleted_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to soft delete staff: ${error.message}`);
    }
  }

  async getPaginated(options: {
    page: number;
    pageSize: number;
    role?: 'admin' | 'registrar' | 'teacher';
    search?: string;
    includeInactive?: boolean;
  }): Promise<PaginatedResult<StaffRow>> {
    const { page, pageSize, role, search, includeInactive } = options;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabaseAdmin
      .from('staff')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (role) {
      query = query.eq('role', role);
    }

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,middle_name.ilike.%${search}%,last_name.ilike.%${search}%,username.ilike.%${search}%`
      );
    }

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Failed to fetch paginated staff: ${error.message}`);
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / pageSize);

    return {
      data: (data || []) as StaffRow[],
      total,
      page,
      pageSize,
      totalPages,
    };
  }
}
