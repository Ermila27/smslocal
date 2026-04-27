// modules/academic/components/year-guidance.tsx
import type { Phase } from '../config/academic.config';

export interface SetupStep {
  id: string;
  label: string;
  description: string;
  dependencies: string[];
  route?: string;
  helper?: string;
}

export const SetupStepsConfig: SetupStep[] = [
  { id: 'academic_year', label: 'Academic Year', description: 'Define the academic year', dependencies: [], route: '/admin/academic-years' },
  { id: 'terms', label: 'Terms', description: 'Create terms for the year', dependencies: ['academic_year'], route: '/admin/terms' },
  { id: 'grades', label: 'Grades', description: 'Define grade levels', dependencies: [], route: '/admin/grades' },
  { id: 'subjects', label: 'Subjects', description: 'Define subjects', dependencies: [], route: '/admin/subjects' },
  { id: 'assessment_schemes', label: 'Assessment Schemes', description: 'Define grading components', dependencies: [], route: '/admin/assessment-schemes' },
  { id: 'assessment_mapping', label: 'Subject Mappings', description: 'Link subjects to grades', dependencies: ['grades', 'subjects', 'assessment_schemes'], route: '/admin/mappings' },
  { id: 'staff', label: 'Staff', description: 'Manage teachers', dependencies: [], route: '/admin/staff' },
  { id: 'student_registration', label: 'Student Registration', description: 'Enroll students', dependencies: ['sections'], route: '/admin/students' },
  { id: 'sections', label: 'Sections', description: 'Create class sections', dependencies: ['grades'], route: '/admin/sections' },
  { id: 'staff_assignments', label: 'Staff Assignments', description: 'Assign teachers', dependencies: ['staff', 'sections'], route: '/admin/assignments' },
  { id: 'gradebook', label: 'Gradebook', description: 'Record marks', dependencies: ['student_registration'], route: '/admin/gradebook' },
  { id: 'attendance', label: 'Attendance', description: 'Track attendance', dependencies: ['student_registration'], route: '/admin/attendance' },
  { id: 'reports', label: 'Reports', description: 'Generate reports', dependencies: ['gradebook', 'attendance'], route: '/admin/reports' },
];

export type StepStatus = 'pending' | 'in_progress' | 'completed' | 'locked';

interface YearGuidanceProps {
  yearId?: string;
  yearStatus?: Phase;
  className?: string;
}

export function YearGuidance({ yearId, yearStatus, className }: YearGuidanceProps) {
  return null;
}