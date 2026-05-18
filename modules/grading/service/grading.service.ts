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

import type {
  SectionReviewResult,
  SubjectReview,
  SetupIssue,
  MissingMarkDetail,
} from '../types/grading-review.types';
import type { TermFinalizationReadiness, StudentTermResult } from '../types/grading-results.types';

/**
 * ---------------------------------------------------------
 * GRADING SERVICE (ORCHESTRATION LAYER)
 * ---------------------------------------------------------
 *
 * Responsibilities:
 * 1. Orchestrate data from 5 different modules.
 * 2. Merge existing marks with student enrollments.
 * 3. Enforce strict grading rules BEFORE persistence.
 * 4. Delegate to GradingRepository ONLY for marks DB operations.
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

  // =========================================================
  // 3. SECTION READINESS REVIEW
  // =========================================================

  /**
   * Checks whether a section is ready for result generation.
   *
   * Data sources (all existing repos — no new queries):
   * - AcademicRepo  → section, terms
   * - EnrollmentRepo → enrolled students
   * - AssignmentRepo → teaching assignments (now includes term_id)
   * - AssessmentRepo → assessment components per scheme
   * - GradingRepo   → existing marks
   *
   * Returns:
   * - READY          → all marks present, setup complete
   * - INCOMPLETE     → some marks missing (students × components)
   * - INVALID_SETUP  → config gaps (no TAs, no schemes, no components)
   */
  async reviewSection(sectionId: string): Promise<SectionReviewResult> {
    // -------------------------------
    // STEP 1: Section + Year Context
    // -------------------------------
    const section = await this.academicRepo.getSectionById(sectionId);
    if (!section) throw createError.notFound('Section');

    const terms = await this.academicRepo.getTermsByAcademicYear(section.academic_year_id);

    // -------------------------------
    // STEP 2: Enrollments
    // -------------------------------
    const enrollments = await this.enrollmentRepo.getEnrollmentsBySection(sectionId);

    // -------------------------------
    // STEP 3: Teaching Assignments
    // -------------------------------
    const assignments = await this.assignmentRepo.getAssignmentsBySection(sectionId);

    // -------------------------------
    // STEP 4: Detect Setup Issues
    // -------------------------------
    const setupIssues: SetupIssue[] = [];

    if (terms.length === 0) {
      setupIssues.push({ type: 'NO_TERMS', message: 'No terms defined for this academic year.' });
    }
    if (enrollments.length === 0) {
      setupIssues.push({ type: 'NO_ENROLLMENTS', message: 'No students enrolled in this section.' });
    }
    if (assignments.length === 0) {
      setupIssues.push({ type: 'NO_ASSIGNMENTS', message: 'No teaching assignments for this section.' });
    }

    // Only check the active term — closed terms are already finalized,
    // upcoming terms haven't started.
    const activeTerms = terms.filter((t) => t.status === 'active');
    if (activeTerms.length === 0 && terms.length > 0) {
      setupIssues.push({ type: 'NO_ACTIVE_TERM', message: 'No active term. Set a term to active before reviewing marks.' });
    }

    // -------------------------------
    // STEP 5: Per-Subject × Per-Term Review
    // -------------------------------
    // Teachers are assigned for the full year (not per-term).
    // We check marks only for the active term(s) since that's
    // where marks are currently being entered.
    // -------------------------------
    const subjectReviews: SubjectReview[] = [];
    let totalExpected = 0;
    let totalActual = 0;

    for (const assignment of assignments) {
      // 5a. Resolve assessment scheme + components
      const gradeSubject = await this.academicRepo.getGradeSubjectById(assignment.grade_subject_id);
      if (!gradeSubject) {
        setupIssues.push({
          type: 'MISSING_SCHEME',
          message: `Subject "${assignment.subject_name}" has no grade-subject scheme.`,
        });
        continue;
      }

      const components = await this.assessmentRepo.getComponentsByScheme(gradeSubject.scheme_id);
      if (!components || components.length === 0) {
        setupIssues.push({
          type: 'NO_COMPONENTS',
          message: `Subject "${assignment.subject_name}" has no assessment components.`,
        });
        continue;
      }

      const componentIds = new Set(components.map((c) => c.id));

      // 5b. Fetch marks for active terms in parallel
      const termsMarks = await Promise.all(
        activeTerms.map((term) => this.gradingRepo.getMarksByTerm(assignment.id, term.id)),
      );

      // 5c. Per-term completeness check (active terms only)
      for (let ti = 0; ti < activeTerms.length; ti++) {
        const term = activeTerms[ti];
        const marks = termsMarks[ti];

        const relevantMarks = marks.filter((m) => componentIds.has(m.componentId));

        const expected = enrollments.length * components.length;
        const actual = relevantMarks.length;

        totalExpected += expected;
        totalActual += actual;

        // 5d. Find specific missing marks for this term
        const existingSet = new Set(relevantMarks.map((m) => `${m.enrollmentId}:${m.componentId}`));
        const termLabel = `Term ${term.term_number}`;
        const missingDetails: MissingMarkDetail[] = [];

        for (const enrollment of enrollments) {
          for (const component of components) {
            const key = `${enrollment.enrollment_id}:${component.id}`;
            if (!existingSet.has(key)) {
              missingDetails.push({
                enrollmentId: enrollment.enrollment_id,
                studentName: `${enrollment.student_first_name} ${enrollment.student_father_name}`,
                componentName: component.label,
                componentId: component.id,
                termId: term.id,
                termLabel,
              });
            }


        subjectReviews.push({
          taId: assignment.id,
          subjectName: assignment.subject_name,
          termId: term.id,
          termLabel,
          expectedMarks: expected,
          actualMarks: actual,
          missingCount: expected - actual,
          missingDetails,
        });
      }
    }

    // -------------------------------
    // STEP 6: Determine Final Status
    // -------------------------------
    let status: SectionReviewResult['status'] = 'READY';

    if (setupIssues.length > 0) {
      status = 'INVALID_SETUP';
    } else if (totalActual < totalExpected) {
      status = 'INCOMPLETE';
    }

    // -------------------------------
    // STEP 7: Assemble Result
    // -------------------------------
    const totalMissing = totalExpected - totalActual;
    const completionPercent = totalExpected > 0
      ? Math.round((totalActual / totalExpected) * 100)
      : 0;

    return {
      status,
      sectionId,
      sectionLabel: section.label,
      terms: terms.map((t) => ({
        id: t.id,
        label: `Term ${t.term_number}`,
        status: t.status ?? 'unknown',
      })),
      subjectReviews,
      summary: {
        totalExpected,
        totalActual,
        totalMissing,
        completionPercent,
      },
      setupIssues,
    };
  }



  async getTermFinalizationReadiness(
  sectionId: string,
  termId: string
): Promise<TermFinalizationReadiness> {

  const section = await this.academicRepo.getSectionById(sectionId);
  if (!section) throw createError.notFound('Section');

  const term = await this.academicRepo.getTermById(termId);
  if (!term) throw createError.notFound('Term');

  const enrollments = await this.enrollmentRepo.getEnrollmentsBySection(sectionId);
  const assignments = await this.assignmentRepo.getAssignmentsBySection(sectionId);

  const blockers: TermFinalizationReadiness['blockers'] = [];

  // 1. TERM STATE CHECK
  if (term.status !== 'CLOSED') {
    blockers.push({
      type: 'TERM_NOT_CLOSED',
      message: 'Term must be CLOSED before finalization.'
    });
  }

  // 2. ALREADY FINALIZED CHECK
  const finalized = await this.gradingRepo.isTermFinalized(sectionId, termId);
  if (finalized) {
    blockers.push({
      type: 'ALREADY_FINALIZED',
      message: 'Term results are already finalized.'
    });
  }

  // 3. STRUCTURE CHECKS
  if (enrollments.length === 0) {
    blockers.push({
      type: 'NO_ENROLLMENTS',
      message: 'No students enrolled in this section.'
    });
  }

  if (assignments.length === 0) {
    blockers.push({
      type: 'NO_ASSIGNMENTS',
      message: 'No teaching assignments found.'
    });
  }

  let expectedMarks = 0;
  let actualMarks = 0;

  // 4. MARK COMPLETENESS (ONLY THIS TERM)
  for (const assignment of assignments) {

    const scheme = await this.academicRepo.getGradeSubjectById(assignment.grade_subject_id);
    if (!scheme) {
      blockers.push({
        type: 'MISSING_SCHEME',
        message: `Missing grading scheme for ${assignment.subject_name}`
      });
      continue;
    }

    const components = await this.assessmentRepo.getComponentsByScheme(scheme.scheme_id);

    const marks = await this.gradingRepo.getMarksByTerm(
      assignment.id,
      termId
    );

    const expected = enrollments.length * components.length;
    const actual = marks.length;

    expectedMarks += expected;
    actualMarks += actual;

    if (actual < expected) {
      blockers.push({
        type: 'INCOMPLETE_MARKS',
        message: `${assignment.subject_name} is incomplete`
      });
    }
  }

  const missingMarks = expectedMarks - actualMarks;

  const completionPercent =
    expectedMarks > 0
      ? Math.round((actualMarks / expectedMarks) * 100)
      : 0;

  const canFinalize =
    blockers.length === 0 &&
    completionPercent === 100;

  return {
    canFinalize,
    sectionId,
    termId,
    blockers,
    summary: {
      expectedMarks,
      actualMarks,
      completionPercent,
      missingMarks
    }
  };
}


async finalizeTermResults(
  sectionId: string,
  termId: string,
  userId: string
): Promise<void> {

  // -----------------------------
  // STEP 1: Validate context
  // -----------------------------
  const section = await this.academicRepo.getSectionById(sectionId);
  if (!section) throw createError.notFound('Section');

  const term = await this.academicRepo.getTermById(termId);
  if (!term) throw createError.notFound('Term');

  // -----------------------------
  // STEP 2: Hard validation
  // -----------------------------
  if (term.status !== 'CLOSED') {
    throw createError.badRequest('Term must be CLOSED before finalization');
  }

  // -----------------------------
  // STEP 3: Readiness check
  // -----------------------------
  const readiness = await this.getTermFinalizationReadiness(sectionId, termId);

  if (!readiness.canFinalize) {
    throw createError.badRequest(
      `Term not ready: ${readiness.blockers.map(b => b.message).join(', ')}`
    );
  }

  // -----------------------------
  // STEP 4: Idempotency check
  // -----------------------------
  const alreadyFinalized =
    await this.gradingRepo.isTermFinalized(sectionId, termId);

  if (alreadyFinalized) {
    return;
  }

  // -----------------------------
  // STEP 5: Execute atomic finalization (DB function handles all computation)
  // -----------------------------
  await this.gradingRepo.finalizeTermResults(sectionId, termId, userId);
}

  async getTermResults(
    sectionId: string,
    termId: string
  ): Promise<StudentTermResult[]> {
    return this.gradingRepo.getTermResults(sectionId, termId);
  }
}
