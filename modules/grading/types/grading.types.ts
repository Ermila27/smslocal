/* -------------------------------------------------------------------------- */
/*                           MARK ENTRY REQUEST                               */
/* -------------------------------------------------------------------------- */

/**
 * Teacher opens grading screen for:
 * - specific class/subject assignment
 * - specific assessment component (optional for single-mode)
 * - specific academic term
 */
export type MarkEntryRequest = {
  teachingAssignmentId: string;
  termId: string;
  /**
   * If provided, the context will focus on this single component.
   * If missing, the context will load all components for a "Grid View".
   */
  componentId?: string;
};


/* -------------------------------------------------------------------------- */
/*                     ASSESSMENT COMPONENT REFERENCE                         */
/* -------------------------------------------------------------------------- */

/**
 * Read-only assessment component info
 * Used by UI for display + validation
 */
export type AssessmentComponentRef = {
  id: string;

  /**
   * Example: CAT1, Mid Exam, Final Exam
   */
  label: string;

  /**
   * Maximum possible score
   */
  maxMark: number;

  /**
   * Contribution toward final result (e.g., 40 for 40%)
   */
  weightPercentage: number;
};


/* -------------------------------------------------------------------------- */
/*                       STUDENT MARK DATA                                    */
/* -------------------------------------------------------------------------- */

/**
 * Granular mark data for a specific student + component
 */
export type StudentMarkValue = {
  /**
   * Primary key of the mark record (null if not yet saved)
   */
  markId: string | null;

  /**
   * Actual numeric score (null if absent or not entered)
   */
  score: number | null;

  /**
   * Academic status (e.g., ABSENT)
   */
  status: 'ABSENT' | null;
};


/* -------------------------------------------------------------------------- */
/*                       STUDENT MARK ENTRY ROW                               */
/* -------------------------------------------------------------------------- */

/**
 * UI-ready row for grading table
 *
 * IMPORTANT:
 * Grading is tied to enrollment context,
 * not directly to student entity.
 */
export type MarkEntryStudentRow = {
  /**
   * Enrollment ID (student + section context)
   */
  enrollmentId: string;

  /**
   * Student identifier
   */
  studentId: string;

  /**
   * Human-readable school ID
   */
  admissionNumber: string;

  /**
   * Display name for UI
   */
  fullName: string;

  /**
   * Optional metadata for premium UI
   */
  gender?: string | null;

  /**
   * Collection of marks for this student.
   * Key: assessmentComponentId
   * Value: StudentMarkValue
   */
  marks: Record<string, StudentMarkValue>;
};


/* -------------------------------------------------------------------------- */
/*                            TERM OPTION (Selector)                          */
/* -------------------------------------------------------------------------- */

export type TermOption = {
  id: string;
  termNumber: number;
  status: 'upcoming' | 'active' | 'grading' | 'closed';
  isLocked: boolean;
};

/* -------------------------------------------------------------------------- */
/*                           MARK ENTRY CONTEXT                               */
/* -------------------------------------------------------------------------- */

/**
 * Full dataset required by mark entry screen
 * Unified for both Single-Component and Full-Grid modes.
 */
export type MarkEntryContext = {
  teachingAssignmentId: string;
  termId: string;

  /**
   * Display metadata (for headers/breadcrumbs)
   */
  subjectName: string;
  sectionLabel: string;
  gradeName: string;

  /**
   * All terms for this assignment's academic year (for selector)
   */
  terms: TermOption[];

  /**
   * Assessment rules (columns)
   */
  components: AssessmentComponentRef[];

  /**
   * Dataset (rows)
   */
  students: MarkEntryStudentRow[];
};


/* -------------------------------------------------------------------------- */
/*                            SAVE MARKS REQUEST                              */
/* -------------------------------------------------------------------------- */

/**
 * Batch save request for teacher grading submission.
 * Designed to be safe and atomic per component.
 */
export type SaveMarksRequest = {
  teachingAssignmentId: string;
  termId: string;

  /**
   * The specific component being saved.
   * Even in Grid Mode, the frontend should save column-by-column
   * to ensure clean database transactions.
   */
  componentId: string;

  marks: Array<{
    enrollmentId: string;

    /**
     * Raw numeric score
     */
    score: number | null;

    /**
     * Mark status (e.g., ABSENT)
     */
    status: 'ABSENT' | null;
  }>;
};