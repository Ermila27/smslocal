import { Database, Tables, TablesInsert, TablesUpdate } from "./autoDbTypes";

// Re-export Database so callers can do: createClient<Database>()
export type { Database };

// ============================================================
// 1. CORE DOMAIN ROW TYPES
//    Use when reading / displaying data returned from Supabase
// ============================================================

// --- People ---
export type Student = Tables<"students">;
export type Staff = Tables<"staff">;
export type Guardian = Tables<"guardians">;
export type StudentGuardian = Tables<"student_guardians">;

// --- Academic Structure ---
export type AcademicYear = Tables<"academic_years">;
export type Term = Tables<"terms">;
export type Grade = Tables<"grades">;
export type Section = Tables<"sections">;
export type Subject = Tables<"subjects">;

// --- Assessment Configuration ---
export type AssessmentScheme = Tables<"assessment_schemes">;
export type AssessmentComponent = Tables<"assessment_components">;
export type GradeSubjectScheme = Tables<"grade_subject_schemes">;

// --- Teaching & Grading ---
export type Assignment = Tables<"teaching_assignments">;
export type Enrollment = Tables<"enrollments">;
export type Mark = Tables<"marks">;

// ============================================================
// 2. INSERT TYPES
//    Use in create forms and Server Actions
//    Note: required fields are enforced by the type (no '?')
// ============================================================
export type AcademicYearInsert = TablesInsert<"academic_years">;
export type AssessmentComponentInsert = TablesInsert<"assessment_components">;
export type AssessmentSchemeInsert = TablesInsert<"assessment_schemes">;
export type AssignmentInsert = TablesInsert<"teaching_assignments">;
export type EnrollmentInsert = TablesInsert<"enrollments">;
export type GradeInsert = TablesInsert<"grades">;
export type GradeSubjectSchemeInsert = TablesInsert<"grade_subject_schemes">;
export type GuardianInsert = TablesInsert<"guardians">;
export type MarkInsert = TablesInsert<"marks">;
export type SectionInsert = TablesInsert<"sections">;
export type StaffInsert = TablesInsert<"staff">;
export type StudentGuardianInsert = TablesInsert<"student_guardians">;
export type StudentInsert = TablesInsert<"students">;
export type SubjectInsert = TablesInsert<"subjects">;
export type TermInsert = TablesInsert<"terms">; // status required

// ============================================================
// 3. UPDATE TYPES
//    Use in edit forms and Server Actions — all fields optional
// ============================================================
export type AcademicYearUpdate = TablesUpdate<"academic_years">;
export type AssessmentComponentUpdate = TablesUpdate<"assessment_components">;
export type AssessmentSchemeUpdate = TablesUpdate<"assessment_schemes">;
export type AssignmentUpdate = TablesUpdate<"teaching_assignments">;
export type EnrollmentUpdate = TablesUpdate<"enrollments">;
export type GradeUpdate = TablesUpdate<"grades">;
export type GradeSubjectSchemeUpdate = TablesUpdate<"grade_subject_schemes">;
export type GuardianUpdate = TablesUpdate<"guardians">;
export type MarkUpdate = TablesUpdate<"marks">;
export type SectionUpdate = TablesUpdate<"sections">;
export type StaffUpdate = TablesUpdate<"staff">;
export type StudentGuardianUpdate = TablesUpdate<"student_guardians">;
export type StudentUpdate = TablesUpdate<"students">;
export type SubjectUpdate = TablesUpdate<"subjects">;
export type TermUpdate = TablesUpdate<"terms">;

// ============================================================
// 4. COMPOSITE / JOINED TYPES
//    Match the shape Supabase returns from nested selects.
//    Extend these as your queries evolve.
// ============================================================

/** Student + all their enrollments */
export type StudentWithEnrollments = Student & {
  enrollments: Enrollment[];
};

/** Student + guardians */
export type StudentWithGuardians = Student & {
  student_guardians: (StudentGuardian & {
    guardians: Guardian;
  })[];
};

/** Enrollment + student + section + grade detail */
export type EnrollmentWithDetails = Enrollment & {
  students: Student;
  sections: Section & {
    grades: Grade;
  };
};

/**
 * Assignment fully expanded.
 * Query: assignments(*, staff(*), terms(*), sections(*, grades(*)),
 *         grade_subject_schemes(*, subjects(*), assessment_schemes(*)))
 */
export type AssignmentWithDetails = Assignment & {
  staff: Staff | null;
  terms: Term;
  sections: Section & {
    grades: Grade;
  };
  grade_subject_schemes: GradeSubjectScheme & {
    subjects: Subject;
    assessment_schemes: AssessmentScheme & {
      assessment_components: AssessmentComponent[];
    };
  };
};

/**
 * Mark fully expanded.
 * Query: marks(*, assessment_components(*, assessment_schemes(*)),
 *         assignments(*), enrollments(*, students(*)))
 */
export type MarkWithDetails = Mark & {
  assessment_components: AssessmentComponent & {
    assessment_schemes: AssessmentScheme;
  };
  assignments: Assignment;
  enrollments: Enrollment & {
    students: Student;
  };
};

/** Section with its grade */
export type SectionWithGrade = Section & {
  grades: Grade;
};

/** Term with its academic year */
export type TermWithAcademicYear = Term & {
  academic_years: AcademicYear;
};

/**
 * GradeSubjectScheme with all lookup relations.
 * Useful for building assignment forms.
 */
export type GradeSubjectSchemeWithDetails = GradeSubjectScheme & {
  grades: Grade;
  subjects: Subject;
  assessment_schemes: AssessmentScheme & {
    assessment_components: AssessmentComponent[];
  };
};
