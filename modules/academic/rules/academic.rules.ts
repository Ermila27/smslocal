// modules/academic/rules/academic.rules.ts

import { AcademicYear, Term, TermStatus } from '../types/academic.types';
import { AppError, createError } from '@/core/errors';

const VALID_TRANSITIONS: Record<TermStatus, TermStatus[]> = {
  upcoming: ['active'],
  active: ['grading', 'upcoming'],
  grading: ['closed', 'active'],
  closed: [],
};

export const AcademicRules = {
  mustBeCurrentYear(year: AcademicYear | null): void {
    if (!year) {
      throw createError.businessRule('No active academic year found. Please set one first.');
    }
    if (year.status !== 'ACTIVE') {
      throw createError.businessRule('Operation is only allowed on the active academic year.');
    }
  },

  termMustNotBeLocked(term: Term, action: 'enroll' | 'assign' | 'grade'): void {
    if (term.is_locked) {
      throw createError.businessRule(`Term is locked. Cannot perform ${action} operation.`);
    }
  },

  gradingMustBeAllowed(term: Term): void {
    if (term.status !== 'active' && term.status !== 'grading') {
      throw createError.businessRule(
        "Grading is only allowed when term status is 'active' or 'grading'."
      );
    }
  },

  studentCanOnlyBeEnrolledOncePerYear(alreadyEnrolled: boolean): void {
    if (alreadyEnrolled) {
      throw createError.businessRule('Student is already enrolled in this academic year.');
    }
  },

  sectionGradeCannotChange(originalGradeId: string, newGradeId: string): void {
    if (originalGradeId !== newGradeId) {
      throw createError.businessRule('Changing the grade of an existing section is not allowed.');
    }
  },

  warnIfManySections(sectionCount: number): void {
    if (sectionCount > 15) {
      console.warn(`[Warning] Creating many sections (${sectionCount}). Sections are usually created once when the school expands.`);
    }
  },

  validateTermStatusTransition(currentStatus: TermStatus, newStatus: TermStatus): void {
    if (currentStatus === newStatus) {
      throw createError.businessRule(`Term is already in '${newStatus}' status.`);
    }

    const allowedTransitions = VALID_TRANSITIONS[currentStatus];

    if (!allowedTransitions.includes(newStatus)) {
      const validOptions = allowedTransitions.length > 0
        ? allowedTransitions.map(s => `'${s}'`).join(', ')
        : 'none (terminal state)';

      throw createError.businessRule(
        `Invalid status transition from '${currentStatus}' to '${newStatus}'. ` +
        `Valid transitions from '${currentStatus}': ${validOptions}.`
      );
    }
  },

  canModifyTerm(term: Term): void {
    if (term.status === 'closed') {
      throw createError.businessRule(`Term is '${term.status}'. Closed terms cannot be modified.`);
    }
  },

  mustBeStatus(term: Term, status: TermStatus, action: string): void {
    if (term.status !== status) {
      throw createError.businessRule(
        `Cannot ${action} when term is '${term.status}'. Term must be '${status}'.`
      );
    }
  },

  validateNoConflictingTerms(
    termsInYear: Term[],
    targetTerm: Term,
    newStatus: Term['status']
  ): void {
    if (newStatus !== 'active' && newStatus !== 'grading') {
      return;
    }

    const conflictingTerms = termsInYear.filter(t => {
      if (t.id === targetTerm.id) return false;
      return t.status === newStatus;
    });

    if (conflictingTerms.length > 0) {
      const conflicting = conflictingTerms.map(t => `Term ${t.term_number} (${t.status})`).join(', ');
      throw createError.businessRule(
        `Cannot set term to '${newStatus}' - ${conflictingTerms.length} other term(s) in this academic year already have '${newStatus}' status: ${conflicting}. ` +
        `Only one '${newStatus}' term allowed per academic year.`
      );
    }
  },

  getStatusLabel(status: Term['status']): string {
    const labels: Record<Term['status'], string> = {
      upcoming: 'Upcoming',
      active: 'Active',
      grading: 'Grading',
      closed: 'Closed',
    };
    return labels[status];
  },

  getAllowedTransitions(currentStatus: TermStatus): TermStatus[] {
    return VALID_TRANSITIONS[currentStatus];
  },

  // ============================================
  // DEPENDENCY-BASED BLOCKING
  // Rules for "warn" permission - check if item can be safely modified
  // ============================================

  /**
   * Check if a scheme can be modified/deleted
   * BLOCK if marks exist for this scheme
   */
  async canModifyScheme(
    supabase: any,
    schemeId: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    const { data: marks } = await supabase
      .from('marks')
      .select('id')
      .eq('component_id', schemeId)
      .limit(1);
    
    if (marks && marks.length > 0) {
      return {
        allowed: false,
        reason: 'Cannot modify scheme - marks have been recorded. Finalize the academic year first.',
      };
    }
    return { allowed: true };
  },

  /**
   * Check if a mapping (grade-subject-scheme) can be modified/deleted
   * BLOCK if assignments exist for this mapping with recorded marks
   */
  async canModifyMapping(
    supabase: any,
    mappingId: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    // Check if any assignment uses this mapping and has marks
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id, grade_subject_id')
      .eq('grade_subject_id', mappingId);
    
    if (assignments && assignments.length > 0) {
      const assignmentIds = assignments.map((a: any) => a.id);
      
      const { data: marks } = await supabase
        .from('marks')
        .select('id')
        .in('assignment_id', assignmentIds)
        .limit(1);
      
      if (marks && marks.length > 0) {
        return {
          allowed: false,
          reason: 'Cannot modify mapping - teachers have recorded marks. Finalize the academic year first.',
        };
      }
    }
    return { allowed: true };
  },

  /**
   * Check if a grade can be modified/deleted
   * BLOCK if students are enrolled in sections of this grade for ACTIVE year
   */
  async canModifyGrade(
    supabase: any,
    gradeId: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    // Check if there are active sections for this grade
    const { data: sections } = await supabase
      .from('sections')
      .select('id')
      .eq('grade_id', gradeId)
      .eq('is_active', true);
    
    if (sections && sections.length > 0) {
      // Check if any students enrolled in these sections for ACTIVE year
      const sectionIds = sections.map((s: any) => s.id);
      
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('id')
        .in('section_id', sectionIds)
        .eq('status', 'Active')
        .limit(1);
      
      if (enrollments && enrollments.length > 0) {
        return {
          allowed: false,
          reason: 'Cannot modify grade - students are enrolled in active sections.',
        };
      }
    }
    return { allowed: true };
  },

  /**
   * Check if a subject can be modified/deleted
   * BLOCK if marks exist for this subject
   */
  async canModifySubject(
    supabase: any,
    subjectId: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    // Check if subject is used in any mapping with marks
    const { data: mappings } = await supabase
      .from('grade_subject_schemes')
      .select('id')
      .eq('subject_id', subjectId);
    
    if (mappings && mappings.length > 0) {
      const mappingIds = mappings.map((m: any) => m.id);
      
      const { data: assignments } = await supabase
        .from('assignments')
        .select('id')
        .in('grade_subject_id', mappingIds);
      
      if (assignments && assignments.length > 0) {
        const assignmentIds = assignments.map((a: any) => a.id);
        
        const { data: marks } = await supabase
          .from('marks')
          .select('id')
          .in('assignment_id', assignmentIds)
          .limit(1);
        
        if (marks && marks.length > 0) {
          return {
            allowed: false,
            reason: 'Cannot modify subject - marks have been recorded.',
          };
        }
      }
    }
    return { allowed: true };
  },

  /**
   * Check if a staff can be deleted
   * BLOCK if staff has assignments with recorded marks
   */
  async canDeleteStaff(
    supabase: any,
    staffId: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id')
      .eq('staff_id', staffId);
    
    if (assignments && assignments.length > 0) {
      const assignmentIds = assignments.map((a: any) => a.id);
      
      const { data: marks } = await supabase
        .from('marks')
        .select('id')
        .in('assignment_id', assignmentIds)
        .limit(1);
      
      if (marks && marks.length > 0) {
        return {
          allowed: false,
          reason: 'Cannot delete staff - they have recorded marks.',
        };
      }
    }
    return { allowed: true };
  },

  /**
   * Check if a section can be deleted
   * BLOCK if students are enrolled in this section
   */
  async canDeleteSection(
    supabase: any,
    sectionId: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    const { data: enrollments } = await supabase
      .from('enrollments')
      .select('id')
      .eq('section_id', sectionId)
      .eq('status', 'Active')
      .limit(1);
    
    if (enrollments && enrollments.length > 0) {
      return {
        allowed: false,
        reason: 'Cannot delete section - students are enrolled.',
      };
    }
    return { allowed: true };
  },
};
