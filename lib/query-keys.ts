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
    grades: (yearId?: string) =>
      yearId ? ['academic', 'grades', yearId] as const : ['academic', 'grades'] as const,
    grade: (id: string) => ['academic', 'grades', id] as const,
    gradesWithSubjects: ['academic', 'gradesWithSubjects'] as const,
    sections: (gradeId: string, yearId?: string) => 
      yearId ? ['academic', 'sections', gradeId, yearId] as const : ['academic', 'sections', gradeId] as const,
    subjects: ['academic', 'subjects'] as const,
    gradeSubjects: (gradeId: string) => ['academic', 'gradeSubjects', gradeId] as const,
    gradeSubjectDetails: (gradeId: string) => ['academic', 'gradeSubjectDetails', gradeId] as const,
    gradeSubjectsByGrades: (gradeIds: string[]) => ['academic', 'gradeSubjectsByGrades', [...gradeIds].sort()] as const,
    currentYear: ['academic', 'currentYear'] as const,
    setup: (yearId?: string) =>
      ['academic', 'setup', yearId ?? 'default'] as const,
  },
} as const;