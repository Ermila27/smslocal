import { createError, DEPENDENCY_ERRORS } from '@/core/errors';
import type { GradingRepository } from '../repository/grading.repository.interface';
import type { ITeachingAssignmentRepository } from '@/modules/assignments/repository/assignment.repository.interface';
import type { IAcademicRepository } from '@/modules/academic/repository/academic.repository.interface';
import type { IAssessmentRepository } from '@/modules/academic/repository/assessment.repository.interface';
import type { IEnrollmentRepository } from '@/modules/enrollment/repository/enrollment.repository.interface';

import {
  ensureAbsentConsistency,
  ensureScoreInRange,
  ensureTermNotLocked,
  normalizeMark,
} from '../rules/grading.rules';

import type {
  MarkEntryRequest,
  MarkEntryContext,
  SaveMarksRequest,
  AssessmentComponentRef,
  StudentMarkValue,
} from '../types/grading.types';

/**
 * ---------------------------------------------------------
 * GRADING SERVICE — TEACHER ONLY
 * ---------------------------------------------------------
 *
 * Responsibilities:
 * 1. Load mark entry context for the grading grid.
 * 2. Validate, normalize, and persist marks.
 *
 * Actor: Teacher
 * Scope: One teaching assignment at a time.
 */
export class GradingService {
  constructor(
    private gradingRepo: GradingRepository,
    private assignmentRepo: ITeachingAssignmentRepository,
    private academicRepo: IAcademicRepository,
    private assessmentRepo: IAssessmentRepository,
    private enrollmentRepo: IEnrollmentRepository,
  ) {}

  // =========================================================
  // 1. LOAD MARK ENTRY CONTEXT (GRID + COMPONENT MODE)
  // =========================================================
  async getMarkEntryContext(
    input: MarkEntryRequest
  ): Promise<MarkEntryContext> {
    // -------------------------------
    // STEP 1: Load Assignment Context
    // -------------------------------
    const assignment = await this.assignmentRepo.findById(input.teachingAssignmentId);
    if (!assignment) {
      throw createError.notFound('Teaching assignment');
    }

    // -------------------------------
    // STEP 2: Load Scheme Mapping
    // -------------------------------
    const gradeSubject = await this.academicRepo.getGradeSubjectById(assignment.grade_subject_id);
    if (!gradeSubject) {
      throw createError.notFound('Grade Subject Scheme');
    }

    // -------------------------------
    // STEP 3: Load Components
    // -------------------------------
    let components: AssessmentComponentRef[] = [];
    if (input.componentId) {
      // Single-Component Mode
      const comp = await this.assessmentRepo.getComponentWithStats(input.componentId);
      if (!comp) throw createError.notFound('Assessment Component');
      components = [{
        id: comp.id,
        label: comp.label,
        maxMark: comp.max_mark,
        weightPercentage: comp.weight_percentage,
      }];
    } else {
      // Grid Mode
      const rawComps = await this.assessmentRepo.getComponentsByScheme(gradeSubject.scheme_id);
      if (!rawComps || rawComps.length === 0) {
        throw DEPENDENCY_ERRORS.MISSING_ACADEMIC_SETUP(['Assessment components for subject scheme']);
      }
      components = rawComps.map(c => ({
        id: c.id,
        label: c.label,
        maxMark: c.max_mark,
        weightPercentage: c.weight_percentage,
      }));
    }

    // -------------------------------
    // STEP 4: Load Students
    // -------------------------------
    const enrollments = await this.enrollmentRepo.getEnrollmentsBySection(assignment.section_id);

    // -------------------------------
    // STEP 5: Load Marks
    // -------------------------------
    const marks = input.componentId
      ? await this.gradingRepo.getMarksByComponent(input.teachingAssignmentId, input.termId, input.componentId)
      : await this.gradingRepo.getMarksByTerm(input.teachingAssignmentId, input.termId);

    const markMap = new Map(
      marks.map((m) => [`${m.enrollmentId}:${m.componentId}`, m])
    );

    // -------------------------------
    // STEP 6: Assemble Student Rows
    // -------------------------------
    const students = enrollments.map((enr) => {
      const rowMarks: Record<string, StudentMarkValue> = {};
      
      for (const comp of components) {
        const key = `${enr.enrollment_id}:${comp.id}`;
        const mark = markMap.get(key);
        rowMarks[comp.id] = {
          markId: mark?.id ?? null,
          score: mark?.rawScore ?? null,
          status: mark?.markStatus ?? null,
        };
      }

      // Format name cleanly
      const fullName = [enr.student_first_name, enr.student_father_name, enr.student_grand_father_name]
        .filter(Boolean)
        .join(' ');

      return {
        enrollmentId: enr.enrollment_id,
        studentId: enr.student_id,
        admissionNumber: enr.student_identifier,
        fullName,
        gender: null, // Removed gender as it is not present in EnrolledStudentWithDetails
        marks: rowMarks,
      };
    });

    // -------------------------------
    // STEP 7: Resolve Display Metadata
    // -------------------------------
    // We use the section query to get human-readable names for the UI.
    const assignmentDetailsList = await this.assignmentRepo.getAssignmentsBySection(assignment.section_id);
    const details = assignmentDetailsList.find(a => a.id === input.teachingAssignmentId);

    return {
      teachingAssignmentId: input.teachingAssignmentId,
      termId: input.termId,
      subjectName: details?.subject_name ?? 'Unknown Subject',
      sectionLabel: details?.section_label ?? 'Unknown Section',
      gradeName: details?.grade_name ?? 'Unknown Grade',
      terms: [],
      components,
      students,
    };
  }

  // =========================================================
  // 2. SAVE MARKS (SAFE BATCH UPSERT FLOW)
  // =========================================================
  async saveMarks(
    input: SaveMarksRequest,
    currentTeacherId: string
  ): Promise<void> {
    // -------------------------------
    // STEP 1: Verify Ownership
    // -------------------------------
    const assignment = await this.assignmentRepo.findById(input.teachingAssignmentId);
    
    if (!assignment) {
      throw createError.notFound('Teaching assignment');
    }

    if (assignment.staff_id !== currentTeacherId) {
      throw createError.forbidden('You are not authorized to enter marks for this assignment.');
    }

    // Assignment must still be active
    if (!assignment.is_active) {
      throw createError.businessRule('This teaching assignment is no longer active.');
    }

    // -------------------------------
    // STEP 2: Term + Year Validation
    // -------------------------------
    const term = await this.academicRepo.getTermById(input.termId);
    if (!term) {
      throw createError.notFound('Academic Term');
    }

    if (term.status === 'upcoming') {
      throw createError.businessRule('Cannot save marks for an upcoming term.');
    }

    ensureTermNotLocked({ is_locked: !!term.is_locked });

    // Year must be in ACTIVE phase
    const year = await this.academicRepo.getAcademicYearById(term.academic_year_id);
    if (!year) {
      throw createError.notFound('Academic year');
    }
    if (year.status !== 'ACTIVE') {
      throw createError.businessRule(`Cannot save marks. Academic year is ${year.status}.`);
    }

    // -------------------------------
    // STEP 3: Load Component Rules
    // -------------------------------
    const component = await this.assessmentRepo.getComponentWithStats(input.componentId);
    if (!component) {
      throw createError.notFound('Assessment Component');
    }

    // -------------------------------
    // STEP 4: Apply Rules + Normalize
    // -------------------------------
    const payload = input.marks.map((m, i) => {
      try {
        ensureScoreInRange(m.score, component.max_mark);
        ensureAbsentConsistency(m.score, m.status);
      } catch (err: any) {
        throw createError.validation(
          `Validation failed for mark ${i} (enrollment: ${m.enrollmentId}): ${err.message}`,
        );
      }

      const normalized = normalizeMark({
        rawScore: m.score,
        markStatus: m.status,
      });

      return {
        enrollmentId: m.enrollmentId,
        teachingAssignmentId: input.teachingAssignmentId,
        componentId: input.componentId,
        termId: input.termId,
        rawScore: normalized.rawScore,
        markStatus: normalized.markStatus,
      };
    });

    // -------------------------------
    // STEP 5: Persist via GradingRepo
    // -------------------------------
    await this.gradingRepo.saveMarks(payload, currentTeacherId);
  }

}
