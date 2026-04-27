export const queryKeys = {
  staff: {
    all: ['staff'] as const,
    paginated: (params: { page?: number; pageSize?: number; role?: string; search?: string }) =>
      ['staff', 'paginated', params] as const,
    detail: (id: string) => ['staff', 'detail', id] as const,
  },
  assignments: {
    all: ['assignments'] as const,
    bySectionAndTerm: (sectionId: string, termId: string) =>
      ['assignments', 'section', sectionId, 'term', termId] as const,
    bySectionsAndTerm: (sectionIds: string[], termId: string) =>
      ['assignments', 'sections', sectionIds.sort(), 'term', termId] as const,
  },
  academic: {
    years: ['academic', 'years'] as const,
    terms: (yearId: string) => ['academic', 'terms', yearId] as const,
    grades: ['academic', 'grades'] as const,
    gradesWithSubjects: ['academic', 'gradesWithSubjects'] as const,
    sections: (gradeId: string) => ['academic', 'sections', gradeId] as const,
    subjects: ['academic', 'subjects'] as const,
    gradeSubjects: (gradeId: string) => ['academic', 'gradeSubjects', gradeId] as const,
    gradeSubjectsByGrades: (gradeIds: string[]) => ['academic', 'gradeSubjectsByGrades', [...gradeIds].sort()] as const,
    setup: () => ['academic', 'setup'] as const,
    currentYear: ['academic', 'currentYear'] as const,
  },
} as const;