// modules/student/service/student.service.ts
import { StudentRules } from '../rules/student.rules';
import { studentValidation } from '../validation/student.schema';
import type { CreateStudentDto, CreateStudentResponse, StudentListFilters, PaginatedStudentResult } from '../types/student.types';
import { IStudentRepository } from '../repository/student.repository.interface';
import { createError } from '@/core/errors';

export class StudentService {
  constructor(private readonly repository: IStudentRepository) {}

  /**
   * Register new student + guardians in one atomic operation
   */
  async createStudent(dto: CreateStudentDto): Promise<CreateStudentResponse> {
    try {
      // 1. Input validation
      const validated = studentValidation.createStudent.parse(dto);

      // 2. Business Rules
      StudentRules.ensureEthiopianNaming(validated.first_name, validated.father_name);
      StudentRules.ensureValidGuardians(validated.guardians);

      // 3. Generate student_id_string
      const studentIdString = await this.repository.generateStudentId();

      // 4. Create student record
      const student = await this.repository.createStudent({
        student_id: studentIdString,
        first_name: validated.first_name.trim(),
        father_name: validated.father_name.trim(),
        grand_father_name: validated.grand_father_name?.trim() || null,
        date_of_birth: validated.date_of_birth || null,
        gender: validated.gender,
        phone: validated.phone?.trim() || null,
        address: validated.address?.trim() || null,
        is_active: true,
      });

      // 5. Create guardians and link them
      for (const guardianDto of validated.guardians) {
        const guardian = await this.repository.createGuardian({
          first_name: guardianDto.first_name.trim(),
          last_name: guardianDto.last_name.trim(),
          phone: guardianDto.phone?.trim() || null,
          relation_type: guardianDto.relation_type,
        });

        await this.repository.linkStudentToGuardians([{
          student_id: student.id,
          guardian_id: guardian.id,
          is_primary: guardianDto.is_primary,
        }]);
      }

      return {
        success: true,
        student,
        message: `Student ${studentIdString} registered successfully with ${validated.guardians.length} guardian(s).`,
      };

    } catch (error: unknown) {
      if (error instanceof Error) {
        return {
          success: false,
          error: error.message,
        };
      }

      return {
        success: false,
        error: 'An unexpected error occurred while registering the student.',
      };
    }
  }

  async getStudentWithGuardians(studentId: string) {
    return this.repository.findById(studentId, true);
  }

  async getAllStudents(filters?: { is_active?: boolean }) {
    return this.repository.getAll(filters);
  }

  async getPaginatedStudents(params: StudentListFilters): Promise<PaginatedStudentResult> {
    return this.repository.getPaginated(params);
  }

  async updateStudent(studentId: string, dto: Partial<CreateStudentDto>) {
    const validated = studentValidation.updateStudent.parse(dto);
    return this.repository.updateStudent(studentId, validated as Partial<any>);
  }

  async softDeleteStudent(studentId: string): Promise<void> {
    const existing = await this.repository.findById(studentId);
    if (!existing) {
      throw createError.notFound('Student');
    }
    await this.repository.softDelete(studentId);
  }

  async getStudentByStudentIdString(studentIdString: string) {
    return this.repository.findByStudentIdString(studentIdString);
  }
}