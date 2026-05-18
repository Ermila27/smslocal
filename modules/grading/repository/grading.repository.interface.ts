/**
 * Grading Repository Contract (PORT)
 *
 * SCOPE: This repository ONLY owns the `marks` table and derived calculations.
 *
 * Components, students, and assignment context are owned by other modules.
 * The GradingService is the orchestrator that calls those modules and
 * assembles the full MarkEntryContext.
 *
 * Rules:
 * - One method = one DB operation.
 * - No optional branching in the contract.
 * - Returns RAW DB shapes — the Service maps them to UI types.
 * - No SQL, no Supabase, no external logic here.
 */
import {
  StudentTermResult,
  EnrollmentFinalResult,
} from '../types/grading-results.types';

/* -------------------------------------------------------------------------- */
/*                     RAW DB ROW TYPES (Internal Contract)                   */
/* -------------------------------------------------------------------------- */

/**
 * Direct mapping of one row from the `marks` table.
 * Note: DB column is `raw_score`, not `score`.
 */
export type RawMarkRow = {
  id: string;                       // marks.id
  enrollmentId: string;             // marks.enrollment_id
  componentId: string;              // marks.component_id
  termId: string;                   // marks.term_id
  rawScore: number | null;          // marks.raw_score
  markStatus: 'ABSENT' | null;      // marks.mark_status
};

/**
 * Payload for the marks UPSERT operation.
 *
 * Must satisfy the DB unique constraint:
 * UNIQUE (enrollment_id, component_id, term_id)
 */
export type MarkUpsertPayload = {
  enrollmentId: string;             // marks.enrollment_id
  componentId: string;              // marks.component_id
  termId: string;                   // marks.term_id
  rawScore: number | null;          // marks.raw_score
  markStatus: 'ABSENT' | null;      // marks.mark_status
};

/**
 * One row from vw_student_subject_totals.
 * Represents the computed weighted total for a student in a subject.
 */
export type SubjectTotalRow = {
  student_id: string;
  enrollment_id: string;
  student_full_name: string;
  term_id: string;
  academic_year_id: string;
  section_id: string;
  section_label: string;
  subject_id: string;
  subject_name: string;
  teaching_assignment_id: string;
  final_score: number;
};


/* -------------------------------------------------------------------------- */
/*                         REPOSITORY INTERFACE (PORT)                        */
/* -------------------------------------------------------------------------- */

export interface GradingRepository {

  /* ---------------------------------------------------------------------- */
  /*                              READ — MARKS                              */
  /* ---------------------------------------------------------------------- */

  /**
   * SINGLE-COMPONENT MODE.
   *
   * Loads existing marks for ONE specific assessment component.
   * Used when the teacher is entering marks for one exam at a time.
   *
   * DB Query:
   * SELECT ... FROM marks
   * WHERE teaching_assignment_id = $1
   *   AND term_id = $2
   *   AND component_id = $3
   */
  getMarksByComponent(
    teachingAssignmentId: string,
    termId: string,
    componentId: string
  ): Promise<RawMarkRow[]>;

  /**
   * GRID MODE (all components).
   *
   * Loads ALL existing marks across all components for a term.
   * Used when the teacher views the full progress grid.
   * The Service will merge these marks with student rows using a lookup map.
   *
   * DB Query:
   * SELECT ... FROM marks
   * WHERE teaching_assignment_id = $1
   *   AND term_id = $2
   */
  getMarksByTerm(
    teachingAssignmentId: string,
    termId: string
  ): Promise<RawMarkRow[]>;


  /* ---------------------------------------------------------------------- */
  /*                             WRITE — MARKS                              */
  /* ---------------------------------------------------------------------- */

  /**
   * Bulk UPSERT marks.
   *
   * ON CONFLICT (enrollment_id, component_id, term_id)
   * DO UPDATE SET raw_score = EXCLUDED.raw_score,
   *               mark_status = EXCLUDED.mark_status,
   *               updated_by = EXCLUDED.updated_by,
   *               updated_at = EXCLUDED.updated_at
   *
   * created_by is preserved by trigger on update.
   *
   * This is the ONLY write operation the Grading module owns.
   * The Service validates and normalizes marks BEFORE calling this.
   */
  saveMarks(marks: MarkUpsertPayload[], staffId: string): Promise<void>;

  /* ---------------------------------------------------------------------- */
  /*                         CALCULATIONS — TOTALS                          */
  /* ---------------------------------------------------------------------- */

  /**
   * Fetch computed weighted totals for all students in a subject/term.
   *
   * Delegates to vw_student_subject_totals which handles:
   * - Weighted percentage calculation per component
   * - ABSENT → zero contribution
   * - NULL score → zero contribution
   * - Division-by-zero safety via NULLIF
   *
   * Optionally pass enrollmentId to fetch a single student (lazy drawer).
   */
  getStudentSubjectTotals(
    teachingAssignmentId: string,
    termId: string,
    enrollmentId?: string,
  ): Promise<SubjectTotalRow[]>;



  /* ------------------------------------------------------------------ */
  /* TERM RESULTS                                                       */
  /* ------------------------------------------------------------------ */

  /**
   * Executes atomic term result finalization.
   *
   * Handles:
   * - subject aggregation
   * - average computation
   * - ranking
   * - finalized snapshot persistence
   */
  finalizeTermResults(
    sectionId: string,
    termId: string,
    finalizedBy: string
  ): Promise<void>;

  /**
   * Returns true if student_term_results already has a snapshot
   * for the given section + term.
   */
  isTermFinalized(
    sectionId: string,
    termId: string,
  ): Promise<boolean>;

  /**
   * Returns finalized term results
   * for one section and term.
   */
  getTermResults(
    sectionId: string,
    termId: string
  ): Promise<StudentTermResult[]>;

  /* ------------------------------------------------------------------ */
  /* YEAR RESULTS                                                       */
  /* ------------------------------------------------------------------ */

  /**
   * Executes yearly academic finalization.
   */
  finalizeEnrollmentResults(
    academicYearId: string,
    finalizedBy: string
  ): Promise<void>;

  /**
   * Returns official yearly enrollment result.
   */
  getEnrollmentFinalResult(
    enrollmentId: string
  ): Promise<EnrollmentFinalResult | null>;
}