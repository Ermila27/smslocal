// Academic Actions Index
// Re-exports from smart-actions for automatic state refresh

export {
  // Read actions
  getSeedPreviewAction,
  getCurrentAcademicSetupAction,
  getAllGradesAction,
  getGradeAction,
  getGradesWithStatsAction,
  getSectionsByGradeAction,
  getAllAcademicYearsAction,
  getTermsByAcademicYearAction,
  getAllTermsAction,
  getAssessmentSchemesAction,
  getSetupStatusForYearAction,
  getAcademicSetupStatusAction,
  
  // Mutations (auto-refresh enabled)
  createAcademicYearAction,
  activateAcademicYearAction,
  transitionAcademicYearStatusAction,
  createGradeAction,
  updateGradeAction,
  toggleGradeStatusAction,
  createSectionAction,
  createTermAction,
  updateTermStatusAction,
  seedGradeLevelAction,
  refreshAcademicState,
} from './smart-actions';

export {
  // Subject actions
  getAllSubjectsAction,
  getActiveSubjectsAction,
  createSubjectAction,
  updateSubjectAction,
  toggleSubjectStatusAction,
  getSubjectsWithStatsAction,
  getSubjectsForGradeAction,
  getGradeSubjectAssignmentsAction,
  getGradeSubjectsByGradesAction,
  getGradeSubjectDetailsAction,
  assignSubjectsToGradeAction,
  getGradeWithSubjectsAction,
  getGradesWithSubjectsAction,
  getAvailableSubjectsForGradeAction,
  createSubjectsFromTemplateAction,
  linkGradeSubjectAction,
  unlinkGradeSubjectAction,
  linkGradeSubjectsFromTemplateAction,
  updateGradeSubjectSchemeAction,
} from './subject.actions';

export * from './assessment.actions';

export type { SeedLevel } from './academic.actions';