/* -------------------------------------------------------------------------- */
/*                             TERM RESULT TYPES                              */
/* -------------------------------------------------------------------------- */

/**
 * Finalized score for ONE subject
 * in ONE term.
 *
 * Snapshot generated during:
 * term result finalization.
 *
 * Source:
 * vw_student_subject_totals
 */
export type FinalizedSubjectResult = {
  subjectId: string;
  subjectName: string;

  /**
   * Final weighted score.
   *
   * Example:
   * 78.5
   */
  finalScore: number;

  /**
   * Optional grade label.
   *
   * Example:
   * A, B+, C
   */
  grade?: string;

  /**
   * Optional teacher/admin remark.
   */
  remark?: string;
};

/**
 * Official finalized term result
 * for ONE student enrollment.
 *
 * Generated only after:
 * - term.status = 'closed'
 * - grading review = READY
 *
 * Used for:
 * - report cards
 * - ranking
 * - term academic history
 */
export type StudentTermResult = {
  enrollmentId: string;

  studentId: string;
  studentName: string;

  sectionId: string;
  sectionName: string;

  termId: string;
  termName: string;

  /**
   * Average across all finalized subjects.
   */
  average: number;

  /**
   * Student ranking inside section.
   */
  rank: number;

  /**
   * Number of subjects included
   * in average computation.
   */
  totalSubjects: number;

  /**
   * Finalized subject snapshots.
   */
  subjects: FinalizedSubjectResult[];

  /**
   * Finalization timestamp.
   */
  finalizedAt: string;
};

/* -------------------------------------------------------------------------- */
/*                          YEAR / PROMOTION TYPES                            */
/* -------------------------------------------------------------------------- */

export type PromotionDecision =
  | 'PROMOTED'
  | 'REPEATED'
  | 'FINISHED';

export type EnrollmentFinalResult = {
  enrollmentId: string;
  finalAverage: number;
  recommendedOutcome: PromotionDecision;
  officialOutcome: PromotionDecision;
  remarks?: string;
  decidedAt?: string;
};

export type TermFinalizationReadiness = {
  canFinalize: boolean;

  sectionId: string;
  termId: string;

  reviewStatus:
    | 'READY'
    | 'INCOMPLETE'
    | 'INVALID_SETUP';

  blockers: {
      type:
        | 'TERM_NOT_CLOSED'
        | 'NO_ENROLLMENTS'
        | 'NO_ASSIGNMENTS'
        | 'NO_TERMS'
        | 'NO_ACTIVE_TERM'
        | 'INCOMPLETE_MARKS'
        | 'MISSING_SCHEME'
        | 'ALREADY_FINALIZED';

    message: string;
  }[];

  summary: {
    expectedMarks: number;
    actualMarks: number;
    missingMarks: number;
    completionPercent: number;
  };
};