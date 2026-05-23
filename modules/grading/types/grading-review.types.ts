// modules/grading/types/grading-review.types.ts
//
// Pure output types for the Grading Review flow.
// No business logic — just shapes that travel
// from Service → Action → UI.

/* -------------------------------------------------------------------------- */
/*                               STATUS                                       */
/* -------------------------------------------------------------------------- */

/**
 * Overall readiness of a section for result generation.
 *
 * READY          — All marks entered, setup complete.
 * INCOMPLETE     — Some marks missing (students × components without scores).
 * INVALID_SETUP  — Configuration gaps (no TAs, no scheme, no components).
 */
export type ReviewStatus = 'READY' | 'INCOMPLETE' | 'INVALID_SETUP';

/* -------------------------------------------------------------------------- */
/*                           SETUP ISSUES                                     */
/* -------------------------------------------------------------------------- */

export type SetupIssueType =
  | 'NO_TERMS'
  | 'NO_ENROLLMENTS'
  | 'NO_ASSIGNMENTS'
  | 'MISSING_SCHEME'
  | 'NO_COMPONENTS'
  | 'NO_ACTIVE_TERM';

export interface SetupIssue {
  type: SetupIssueType;
  message: string;
}

/* -------------------------------------------------------------------------- */
/*                           MISSING MARK DETAIL                              */
/* -------------------------------------------------------------------------- */

/**
 * One specific missing mark — which student × which component × which term.
 */
export interface MissingMarkDetail {
  enrollmentId: string;
  studentName: string;
  componentName: string;
  componentId: string;
  termId: string;
  termLabel: string;
}

/* -------------------------------------------------------------------------- */
/*                           SUBJECT REVIEW (per TA)                          */
/* -------------------------------------------------------------------------- */

/**
 * Breakdown for one teaching assignment in one term.
 * Each subject appears once per term since marks are term-scoped.
 */


export interface SubjectReview {
  taId: string;
  subjectName: string;
  termId: string;
  termLabel: string;
  expectedMarks: number;        // enrollments × components
  actualMarks: number;          // marks that exist
  missingCount: number;
  missingDetails: MissingMarkDetail[];
}

/* -------------------------------------------------------------------------- */
/*                           SUMMARY                                          */
/* -------------------------------------------------------------------------- */

export interface ReviewSummary {
  totalExpected: number;
  totalActual: number;
  totalMissing: number;
  /** Percentage (0–100) of marks entered. */
  completionPercent: number;
}

/* -------------------------------------------------------------------------- */
/*                           TERM OVERVIEW                                    */
/* -------------------------------------------------------------------------- */

export interface TermReviewOverview {
  id: string;
  label: string;
  status: string;
  hasResults: boolean;
}

/* -------------------------------------------------------------------------- */
/*                           FINAL OUTPUT                                     */
/* -------------------------------------------------------------------------- */

export interface SectionReviewResult {
  status: ReviewStatus;
  sectionId: string;
  sectionLabel: string;
  /** Overview of each term in the academic year. */
  terms: TermReviewOverview[];
  /** Per-subject, per-term mark completeness. */
  subjectReviews: SubjectReview[];
  summary: ReviewSummary;
  /** Non-empty only when status === INVALID_SETUP. */
  setupIssues: SetupIssue[];
}
