import { cache } from 'react';
import { TeachingAssignmentService } from '../service/assignment.service';
import { TeachingAssignmentRepository } from '@/infrastructure/supabase/repositories/assignment.repository';
import { AcademicRepository } from '@/infrastructure/supabase/repositories/academic.repository';
import { StaffRepository } from '@/infrastructure/supabase/repositories/staff.repository';
import type { TeachingAssignmentDetails } from '../types';

const assignmentRepo = new TeachingAssignmentRepository();
const academicRepo = new AcademicRepository();
const staffRepo = new StaffRepository();

const service = new TeachingAssignmentService(
  assignmentRepo,
  academicRepo,
  staffRepo
);

/**
 * Fetches all active teaching assignments for a specific staff member.
 * Wrapped in React cache for per-request memoization in Server Components.
 */
export const getTeacherWorkload = cache(async (staffId: string): Promise<TeachingAssignmentDetails[]> => {
  return service.getTeacherAssignments(staffId);
});
