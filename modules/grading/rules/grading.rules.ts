/**
 * Grading Business Rules
 *
 * DB Facts (confirmed from schema + migrations):
 *   marks.raw_score    → numeric(5,2)
 *   marks.mark_status  → varchar(20) CHECK (mark_status IN ('ABSENT'))
 *                        NULL = normal (scored or not yet entered)
 *                        'ABSENT' = student was absent for this assessment
 *   terms.is_locked    → boolean (when true, NO marks can be written)
 *
 * Rules here are grading-specific ONLY.
 * No duplication of auth, enrollment, or assignment rules.
 */


/* -------------------------------------------------------------------------- */
/*                                 CORE TYPES                                 */
/* -------------------------------------------------------------------------- */

/**
 * The only valid mark_status values in the DB.
 * 'ABSENT' = student did not sit this assessment.
 *  null    = normal state (score entered or not yet entered).
 */
export type MarkStatus = 'ABSENT' | null;

/**
 * Minimal mark shape used across rule functions.
 * Uses DB column names (raw_score, mark_status) to avoid confusion.
 */
export type MarkCore = {
  rawScore: number | null;  // maps to marks.raw_score
  markStatus: MarkStatus;   // maps to marks.mark_status
};


/* -------------------------------------------------------------------------- */
/*                               VALIDATION RULES                             */
/* -------------------------------------------------------------------------- */

/**
 * RULE 1: Score range validation.
 *
 * The raw_score must be a finite number within [0, maxMark].
 * maxMark comes from assessment_components.max_mark for this component.
 *
 * IMPORTANT: Always pass the actual component maxMark — never hardcode 100.
 */
export function ensureScoreInRange(
  rawScore: number | null,
  maxMark: number
): void {
  if (rawScore === null) return;

  if (!Number.isFinite(rawScore)) {
    throw new Error('Score must be a valid number.');
  }

  if (rawScore < 0 || rawScore > maxMark) {
    throw new Error(
      `Score must be between 0 and ${maxMark}. Received: ${rawScore}.`
    );
  }
}


/**
 * RULE 2: Absent consistency.
 *
 * A student marked as ABSENT cannot have a score.
 * If mark_status = 'ABSENT', then raw_score MUST be null.
 *
 * This protects DB integrity and prevents misleading grade reports.
 */
export function ensureAbsentConsistency(
  rawScore: number | null,
  markStatus: MarkStatus
): void {
  if (markStatus === 'ABSENT' && rawScore !== null) {
    throw new Error(
      'A student marked as ABSENT cannot have a score. Set the score to null.'
    );
  }
}


/**
 * RULE 3: Term lock guard.
 *
 * Locked terms (terms.is_locked = true) are finalized.
 * No mark can be created or updated for a locked term.
 *
 * CRITICAL: This rule MUST be called in saveMarks BEFORE any persistence.
 */
export function ensureTermNotLocked(
  term: { is_locked: boolean }
): void {
  if (term.is_locked) {
    throw new Error(
      'This term is locked. Marks cannot be entered or modified.'
    );
  }
}


/* -------------------------------------------------------------------------- */
/*                               NORMALIZATION                                */
/* -------------------------------------------------------------------------- */

/**
 * Normalizes mark data into the final DB-ready state.
 *
 * Three valid DB states for a mark row:
 *   1. ABSENT      → rawScore: null,  markStatus: 'ABSENT'
 *   2. Scored      → rawScore: score, markStatus: null
 *   3. Not entered → rawScore: null,  markStatus: null (no row saved yet)
 *
 * NOTE: 'ENTERED' is a UI concept only. It does not exist in the DB schema.
 *       The DB stores NULL for mark_status when a score is present.
 */
export function normalizeMark(input: MarkCore): MarkCore {
  if (input.markStatus === 'ABSENT') {
    return {
      rawScore: null,
      markStatus: 'ABSENT',
    };
  }

  return {
    rawScore: input.rawScore,
    markStatus: null,
  };
}