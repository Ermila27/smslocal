// app/(protected)/admin/academic/structure/grades/[gradeId]/sections/[sectionId]/teaching/page.tsx

import {
  getSectionTeachingOverviewForCurrentTermAction,
  getTeacherOptionsForTermAction,
} from '@/modules/assignments/actions/assignment.actions';

import { notFound } from 'next/navigation';

import { TeachingAssignmentClient } from './components/teaching-assignment-client';

interface PageProps {
  params: Promise<{
    gradeId: string;
    sectionId: string;
  }>;
}

export default async function SectionTeachingAssignmentPage(
  props: PageProps
) {
  const params = await props.params;

  const overviewResult =
    await getSectionTeachingOverviewForCurrentTermAction(
      params.sectionId
    );

  if (
    !overviewResult.success ||
    !overviewResult.data
  ) {
    if (overviewResult.error?.code === 'NOT_FOUND') {
      notFound();
    }

    return (
      <div className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            No Assignable Term
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            {overviewResult.error?.message ??
              'Please create an unlocked upcoming or active term first.'}
          </p>
        </div>
      </div>
    );
  }

  const overview = overviewResult.data;

  if (overview.grade.id !== params.gradeId) {
    notFound();
  }

  const teachersResult =
    await getTeacherOptionsForTermAction(
      overview.term.id
    );
  const teachers = teachersResult.success
    ? teachersResult.data ?? []
    : [];

  return (
    <div className="p-6">
      <TeachingAssignmentClient
        overview={overview}
        teachers={teachers}
      />
    </div>
  );
}
