import {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from './autoDbTypes';

// ======================================================
// DATABASE
// ======================================================

export type { Database };

// ======================================================
// CORE ENTITIES
// DB-aligned names only
// ======================================================

// ---------- Academic ----------
export type AcademicYear = Tables<'academic_years'>;
export type Term = Tables<'terms'>;

export type Grade = Tables<'grades'>;
export type Section = Tables<'sections'>;

export type Subject = Tables<'subjects'>;

export type AssessmentScheme =
  Tables<'assessment_schemes'>;

export type AssessmentComponent =
  Tables<'assessment_components'>;

export type GradeSubjectScheme =
  Tables<'grade_subject_schemes'>;

// ---------- People ----------
export type Student = Tables<'students'>;

export type Guardian = Tables<'guardians'>;

export type StudentGuardian =
  Tables<'student_guardians'>;

export type Staff = Tables<'staff'>;

// ---------- Operations ----------
export type Enrollment =
  Tables<'enrollments'>;

export type TeachingAssignment =
  Tables<'teaching_assignments'>;

export type Mark = Tables<'marks'>;

// ======================================================
// INSERT TYPES
// ======================================================

export type AcademicYearInsert =
  TablesInsert<'academic_years'>;

export type TermInsert =
  TablesInsert<'terms'>;

export type GradeInsert =
  TablesInsert<'grades'>;

export type SectionInsert =
  TablesInsert<'sections'>;

export type SubjectInsert =
  TablesInsert<'subjects'>;

export type AssessmentSchemeInsert =
  TablesInsert<'assessment_schemes'>;

export type AssessmentComponentInsert =
  TablesInsert<'assessment_components'>;

export type GradeSubjectSchemeInsert =
  TablesInsert<'grade_subject_schemes'>;

export type StudentInsert =
  TablesInsert<'students'>;

export type GuardianInsert =
  TablesInsert<'guardians'>;

export type StudentGuardianInsert =
  TablesInsert<'student_guardians'>;

export type StaffInsert =
  TablesInsert<'staff'>;

export type EnrollmentInsert =
  TablesInsert<'enrollments'>;

export type TeachingAssignmentInsert =
  TablesInsert<'teaching_assignments'>;

export type MarkInsert =
  TablesInsert<'marks'>;

// ======================================================
// UPDATE TYPES
// ======================================================

export type AcademicYearUpdate =
  TablesUpdate<'academic_years'>;

export type TermUpdate =
  TablesUpdate<'terms'>;

export type GradeUpdate =
  TablesUpdate<'grades'>;

export type SectionUpdate =
  TablesUpdate<'sections'>;

export type SubjectUpdate =
  TablesUpdate<'subjects'>;

export type AssessmentSchemeUpdate =
  TablesUpdate<'assessment_schemes'>;

export type AssessmentComponentUpdate =
  TablesUpdate<'assessment_components'>;

export type GradeSubjectSchemeUpdate =
  TablesUpdate<'grade_subject_schemes'>;

export type StudentUpdate =
  TablesUpdate<'students'>;

export type GuardianUpdate =
  TablesUpdate<'guardians'>;

export type StudentGuardianUpdate =
  TablesUpdate<'student_guardians'>;

export type StaffUpdate =
  TablesUpdate<'staff'>;

export type EnrollmentUpdate =
  TablesUpdate<'enrollments'>;

export type TeachingAssignmentUpdate =
  TablesUpdate<'teaching_assignments'>;

export type MarkUpdate =
  TablesUpdate<'marks'>;

// ======================================================
// RELATION / QUERY TYPES
// ONLY create types for REAL query usage
// ======================================================

export type SectionWithGrade =
  Section & {
    grades: Grade;
  };

export type TermWithAcademicYear =
  Term & {
    academic_years: AcademicYear;
  };

export type StudentWithGuardians =
  Student & {
    student_guardians: (
      StudentGuardian & {
        guardians: Guardian;
      }
    )[];
  };

export type EnrollmentWithStudent =
  Enrollment & {
    students: Student;
  };

export type EnrollmentWithDetails =
  Enrollment & {
    students: Student;

    sections: Section & {
      grades: Grade;
    };
  };

export type GradeSubjectSchemeExpanded =
  GradeSubjectScheme & {
    grades: Grade;

    subjects: Subject;

    assessment_schemes:
      AssessmentScheme & {
        assessment_components:
          AssessmentComponent[];
      };
  };

export type TeachingAssignmentExpanded =
  TeachingAssignment & {
    staff: Staff | null;

    terms: Term;

    sections: Section & {
      grades: Grade;
    };

    grade_subject_schemes:
      GradeSubjectSchemeExpanded;
  };

export type MarkExpanded =
  Mark & {
    enrollments:
      EnrollmentWithStudent;

    teaching_assignments:
      TeachingAssignmentExpanded;

    assessment_components:
      AssessmentComponent;
  };