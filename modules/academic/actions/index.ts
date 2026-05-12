export {
  // ─── Years ───
  getAllAcademicYearsAction,
  createAcademicYearAction,
  transitionAcademicYearStatusAction,

  // ─── Terms ───
  createTermAction,
  bulkCreateTermsAction,
  transitionTermStatusAction,
  getTermsByAcademicYearAction,

  // ─── Grades ───
  createGradeAction,
  updateGradeAction,
  getAllGradesAction,
  getGradeAction,

  // ─── Sections ───
  createSectionAction,
  bulkCreateSectionsAction,
  updateSectionAction,
  getSectionsByGradeAction,
  getSectionAction,

  // ─── Special ───
  seedGradeLevelAction,
  getSeedPreviewAction,
} from './academic.actions';

export {
  getAllSubjectsAction,
  getActiveSubjectsAction,
  getSubjectsWithStatsAction,
  createSubjectAction,
  updateSubjectAction,
  toggleSubjectStatusAction,

  getGradeWithSubjectsAction,
  getGradeSubjectAssignmentsAction,
  getGradeCurriculumDetailsAction,
  getAvailableSubjectsForGradeAction,
  linkGradeSubjectAction,
  unlinkGradeSubjectAction,
  updateGradeSubjectSchemeAction,
  updateGradeSubjectStreamTypeAction,
} from './subject.actions';

export * from './assessment.actions';

export type { SeedLevel } from './academic.actions';
