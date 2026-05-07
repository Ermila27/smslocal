// Academic Actions Index
// Organized by module. All server actions for the academic domain.

export {
  // ─── Years ───
  getAllAcademicYearsAction,
  createAcademicYearAction,
  transitionAcademicYearStatusAction,
  getAcademicSetupStatusAction,

  // ─── Grades ───
  getGradeAction,
  getGradesWithStatsAction,
  createGradeAction,
  updateGradeAction,
  toggleGradeStatusAction,
  seedGradeLevelAction,
  getSeedPreviewAction,

  // ─── Sections ───
  getSectionsByGradeAction,
  getSectionAction,
  createSectionAction,
  bulkCreateSectionsAction,

  // ─── Terms ───
  getTermsByAcademicYearAction,
  getAllTermsAction,
  createTermAction,
  bulkCreateTermsAction,
  updateTermStatusAction,
} from './academic.actions';

export {
  // ─── Subjects ───
  getAllSubjectsAction,
  getActiveSubjectsAction,
  getSubjectsWithStatsAction,
  createSubjectAction,
  updateSubjectAction,
  toggleSubjectStatusAction,

  // ─── Grade-Subject Mapping ───
  getGradeWithSubjectsAction,
  getGradeSubjectAssignmentsAction,
  getGradeSubjectDetailsAction,
  getAvailableSubjectsForGradeAction,
  linkGradeSubjectAction,
  linkGradeSubjectsFromTemplateAction,
  unlinkGradeSubjectAction,
  updateGradeSubjectSchemeAction,
  updateGradeSubjectStreamTypeAction,
} from './subject.actions';

export * from './assessment.actions';

export type { SeedLevel } from './academic.actions';
 