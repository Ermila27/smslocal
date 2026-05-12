// app/(protected)/admin/staff/[id]/page.tsx

import { notFound } from 'next/navigation';

import {
  getStaffProfileAction,
} from '@/modules/staff/actions/staff.actions';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function StaffDetailPage(
  props: PageProps
) {
  const params = await props.params;

  const result =
    await getStaffProfileAction(
      params.id
    );

  if (
    !result.success ||
    !result.data
  ) {
    notFound();
  }

  const profile = result.data;

  const assignments =
    profile.assignments ?? [];

  const workload = {
    assignments_count:
      assignments.length,

    sections_count: new Set(
      assignments.map(
        (a) => a.section_id
      )
    ).size,

    subjects_count: new Set(
      assignments.map(
        (a) => a.subject_id
      )
    ).size,
  };

  return (
    <div className="space-y-6 p-6">
      {/* ------------------------------------------------------------------ */}
      {/* HEADER                                                             */}
      {/* ------------------------------------------------------------------ */}

      <div className="rounded-2xl border bg-white p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted text-2xl font-bold">
              {profile.first_name[0]}
              {profile.last_name[0]}
            </div>

            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold">
                  {profile.full_name}
                </h1>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    profile.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {profile.is_active
                    ? 'Active'
                    : 'Inactive'}
                </span>
              </div>

              <p className="mt-2 text-sm text-muted-foreground">
                {profile.role}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                <InfoItem
                  label="Staff ID"
                  value={
                    profile.staff_id_string
                  }
                />

                <InfoItem
                  label="Username"
                  value={
                    profile.username ??
                    '—'
                  }
                />

                <InfoItem
                  label="Department"
                  value={
                    profile.department ??
                    '—'
                  }
                />

                <InfoItem
                  label="Hire Date"
                  value={
                    profile.hire_date ??
                    '—'
                  }
                />

                <InfoItem
                  label="Email"
                  value={
                    profile.email ?? '—'
                  }
                />

                <InfoItem
                  label="Gender"
                  value={
                    profile.gender ?? '—'
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <a
              href={`/admin/staff/${profile.id}/edit`}
              className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              Edit Staff
            </a>

            <button
              className={`rounded-xl px-4 py-2 text-sm font-medium text-white ${
                profile.is_active
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {profile.is_active
                ? 'Deactivate'
                : 'Activate'}
            </button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* WORKLOAD                                                           */}
      {/* ------------------------------------------------------------------ */}

      {profile.role ===
        'teacher' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard
            title="Assignments"
            value={
              workload.assignments_count
            }
          />

          <StatCard
            title="Sections"
            value={
              workload.sections_count
            }
          />

          <StatCard
            title="Subjects"
            value={
              workload.subjects_count
            }
          />
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* ASSIGNMENTS                                                        */}
      {/* ------------------------------------------------------------------ */}

      {profile.role ===
        'teacher' && (
        <div className="overflow-hidden rounded-2xl border bg-white">
          <div className="border-b px-6 py-4">
            <h2 className="text-lg font-semibold">
              Teaching Assignments
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Current teaching
              responsibilities.
            </p>
          </div>

          {assignments.length ===
          0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No teaching assignments
              found.
            </div>
          ) : (
            <table className="w-full">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Subject
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Grade
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Section
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Term
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Academic Year
                  </th>
                </tr>
              </thead>

              <tbody>
                {assignments.map(
                  (assignment) => (
                    <tr
                      key={
                        assignment.assignment_id
                      }
                      className="border-b"
                    >
                      <td className="px-4 py-4">
                        <div>
                          <p className="font-medium">
                            {
                              assignment.subject_name
                            }
                          </p>

                          <p className="text-sm text-muted-foreground">
                            {
                              assignment.subject_code
                            }
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {
                          assignment.grade_name
                        }
                      </td>

                      <td className="px-4 py-4">
                        {
                          assignment.section_label
                        }
                      </td>

                      <td className="px-4 py-4">
                        {
                          assignment.term_name
                        }
                      </td>

                      <td className="px-4 py-4">
                        {
                          assignment.academic_year_label
                        }
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SYSTEM INFO                                                        */}
      {/* ------------------------------------------------------------------ */}

      <div className="rounded-2xl border bg-white p-6">
        <h2 className="text-lg font-semibold">
          System Information
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
          <InfoItem
            label="Created At"
            value={new Date(
              profile.created_at
            ).toLocaleString()}
          />

          <InfoItem
            label="Must Change Password"
            value={
              profile.must_change_password
                ? 'Yes'
                : 'No'
            }
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  HELPERS                                   */
/* -------------------------------------------------------------------------- */

function InfoItem(props: {
  label: string;

  value: string;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {props.label}
      </p>

      <p className="mt-1 font-medium">
        {props.value}
      </p>
    </div>
  );
}

function StatCard(props: {
  title: string;

  value: number;
}) {
  return (
    <div className="rounded-2xl border bg-white p-5">
      <p className="text-sm text-muted-foreground">
        {props.title}
      </p>

      <h3 className="mt-2 text-3xl font-bold">
        {props.value}
      </h3>
    </div>
  );
}