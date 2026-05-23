import { createError } from '@/core/errors';
import type { GradingRepository } from '../repository/grading.repository.interface';
import type { ITeachingAssignmentRepository } from '@/modules/assignments/repository/assignment.repository.interface';
import type { IAcademicRepository } from '@/modules/academic/repository/academic.repository.interface';
import type { IAssessmentRepository } from '@/modules/academic/repository/assessment.repository.interface';
import type { IEnrollmentRepository } from '@/modules/enrollment/repository/enrollment.repository.interface';
import type {
  SectionReviewResult,
  SubjectReview,
  SetupIssue,
  MissingMarkDetail,
} from '../types/grading-review.types';
import type { TermFinalizationReadiness, StudentTermResult } from '../types/grading-results.types';

/**
 * ---------------------------------------------------------
 * GRADING RESULT SERVICE — ADMIN ONLY
 * ---------------------------------------------------------
 *
 * Responsibilities:
 * 1. reviewSection        — Health inspection: completeness, setup gaps.
 * 2. getTermFinalizationReadiness — Authorization gate before finalize.
 * 3. finalizeTermResults  — Execute atomic term finalization.
 * 4. getTermResults       — Read finalized snapshots.
 *
 * Actor: Admin
 * Scope: Section-level operations.
 */
export class GradingResultService {
  constructor(
    private gradingRepo: GradingRepository,
    private assignmentRepo: ITeachingAssignmentRepository,
    private academicRepo: IAcademicRepository,
    private assessmentRepo: IAssessmentRepository,
    private enrollmentRepo: IEnrollmentRepository,
  ) {}

  // =========================================================
  // LAYER A: HEALTH INSPECTION (read-only)
  // =========================================================

  async reviewSection(sectionId: string, termId?: string): Promise<SectionReviewResult> {
    const section = await this.academicRepo.getSectionById(sectionId);
    if (!section) throw createError.notFound('Section');

    const terms = await this.academicRepo.getTermsByAcademicYear(section.academic_year_id);
    const enrollments = await this.enrollmentRepo.getEnrollmentsBySection(sectionId);
    const assignments = await this.assignmentRepo.getAssignmentsBySection(sectionId);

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

    let termsToCheck: typeof terms;
    if (termId) {
      const target = terms.find((t) => t.id === termId);
      termsToCheck = target ? [target] : [];
    } else {
      termsToCheck = terms.filter((t) => t.status === 'active' || t.status === 'grading');
      if (termsToCheck.length === 0 && terms.length > 0) {
        const hasClosed = terms.some((t) => t.status === 'closed');
        if (!hasClosed) {
          setupIssues.push({ type: 'NO_ACTIVE_TERM', message: 'No active term. Set a term to active before reviewing marks.' });
        }
      }
    }

    const subjectReviews: SubjectReview[] = [];
    let totalExpected = 0;
    let totalActual = 0;

    for (const assignment of assignments) {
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

      const termsMarks = await Promise.all(
        termsToCheck.map((term) => this.gradingRepo.getMarksByTerm(assignment.id, term.id)),
      );

      for (let ti = 0; ti < termsToCheck.length; ti++) {
        const term = termsToCheck[ti];
        const marks = termsMarks[ti];

        const relevantMarks = marks.filter((m) => componentIds.has(m.componentId));

        const expected = enrollments.length * components.length;
        const actual = relevantMarks.length;

        totalExpected += expected;
        totalActual += actual;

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
          }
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

    let status: SectionReviewResult['status'] = 'READY';

    if (setupIssues.length > 0) {
      status = 'INVALID_SETUP';
    } else if (totalActual < totalExpected) {
      status = 'INCOMPLETE';
    }

    const totalMissing = totalExpected - totalActual;
    const completionPercent = totalExpected > 0
      ? Math.round((totalActual / totalExpected) * 100)
      : 0;

    return {
      status,
      sectionId,
      sectionLabel: section.label,
      terms: await Promise.all(terms.map(async (t) => ({
        id: t.id,
        label: `Term ${t.term_number}`,
        status: t.status ?? 'unknown',
        hasResults: await this.gradingRepo.isTermFinalized(sectionId, t.id),
      }))),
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

  // =========================================================
  // LAYER B: AUTHORIZATION GATE
  // =========================================================

  async getTermFinalizationReadiness(
    sectionId: string,
    termId: string
  ): Promise<TermFinalizationReadiness> {
    const term = await this.academicRepo.getTermById(termId);
    if (!term) throw createError.notFound('Term');

    const review = await this.reviewSection(sectionId, termId);

    const blockers: TermFinalizationReadiness['blockers'] = [];

    if (review.status !== 'READY') {
      review.setupIssues.forEach((issue) => {
        blockers.push({
          type: this.mapSetupToBlocker(issue.type),
          message: issue.message,
        });
      });

      review.subjectReviews.forEach((sr) => {
        if (sr.missingCount > 0) {
          blockers.push({
            type: 'INCOMPLETE_MARKS',
            message: `${sr.subjectName} is incomplete (${sr.missingCount} missing)`,
          });
        }
      });
    }

    if (term.status !== 'closed') {
      blockers.push({
        type: 'TERM_NOT_CLOSED',
        message: 'Term must be closed before finalization.',
      });
    }

    const finalized = await this.gradingRepo.isTermFinalized(sectionId, termId);
    if (finalized) {
      blockers.push({
        type: 'ALREADY_FINALIZED',
        message: 'Term results are already finalized.',
      });
    }

    const canFinalize = blockers.length === 0;

    return {
      canFinalize,
      sectionId,
      termId,
      reviewStatus: review.status,
      blockers,
      summary: {
        expectedMarks: review.summary.totalExpected,
        actualMarks: review.summary.totalActual,
        missingMarks: review.summary.totalMissing,
        completionPercent: review.summary.completionPercent,
      },
    };
  }

  // =========================================================
  // LAYER C: EXECUTION
  // =========================================================

  async finalizeTermResults(
    sectionId: string,
    termId: string,
    userId: string
  ): Promise<void> {
    const term = await this.academicRepo.getTermById(termId);
    if (!term) throw createError.notFound('Term');

    if (term.status !== 'closed') {
      throw createError.businessRule('Term must be closed before finalization');
    }

    const readiness = await this.getTermFinalizationReadiness(sectionId, termId);

    if (!readiness.canFinalize) {
      throw createError.businessRule(
        `Term not ready: ${readiness.blockers.map(b => b.message).join(', ')}`
      );
    }

    const alreadyFinalized = await this.gradingRepo.isTermFinalized(sectionId, termId);
    if (alreadyFinalized) {
      return;
    }

    await this.gradingRepo.finalizeTermResults(sectionId, termId, userId);
  }

  // =========================================================
  // READ RESULTS
  // =========================================================

  async getTermResults(
    sectionId: string,
    termId: string
  ): Promise<StudentTermResult[]> {
    return this.gradingRepo.getTermResults(sectionId, termId);
  }

  // =========================================================
  // HELPER
  // =========================================================

  private mapSetupToBlocker(type: SetupIssue['type']): TermFinalizationReadiness['blockers'][0]['type'] {
    switch (type) {
      case 'NO_TERMS':
      case 'NO_ENROLLMENTS':
      case 'NO_ASSIGNMENTS':
      case 'NO_ACTIVE_TERM':
        return type;
      case 'MISSING_SCHEME':
        return 'MISSING_SCHEME';
      case 'NO_COMPONENTS':
        return 'MISSING_SCHEME';
    }
  }
}
