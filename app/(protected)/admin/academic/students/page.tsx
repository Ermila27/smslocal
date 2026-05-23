'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  getPaginatedStudentsAction,
} from '@/modules/student/actions/student.actions';
import { queryKeys } from '@/lib/query-keys';
import { useDebounce } from '@/shared/hooks/use-debounce';
import {
  Users,
  Plus,
  Search,
  ChevronRight,
  ChevronLeft,
  ChevronLast,
  LayoutGrid,
  RefreshCw,
  User,
  Calendar,
  Phone,
  MapPin,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

export default function StudentsPage() {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'Male' | 'Female'>('all');
  const debouncedSearch = useDebounce(searchQuery, 300);

  const queryParams = {
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch || undefined,
    gender: genderFilter !== 'all' ? genderFilter : undefined,
  };

  const { data: result, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: queryKeys.academic.students.list(queryParams),
    queryFn: () => getPaginatedStudentsAction(queryParams),
    select: (res) => {
      if (res.success && res.data) return res.data;
      throw new Error(res.error?.message || 'Failed to load students');
    },
    staleTime: 5 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });

  const students = result?.data ?? [];
  const total = result?.total ?? 0;
  const totalPages = result?.totalPages ?? 0;
  const isLoadingInitial = isLoading && !result;

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) setPage(newPage);
  };

  return (
    <div>
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <LayoutGrid className="h-4 w-4" />
            <span>Admin</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-800 font-medium">Student Management</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              Refresh
            </button>
            <Link
              href="/admin/academic/students/new"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Register Student
            </Link>
          </div>
        </div>
      </div>

      <div className="px-6 py-6">
        <div className="max-w-7xl mx-auto">
          {/* Stats */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center">
                <Users className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Total Students</p>
                <p className="text-2xl font-bold text-slate-800">{total}</p>
              </div>
            </div>
          </div>

          {/* Student Directory Card */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
            {/* Loading bar for background refetches */}
            {isFetching && !isLoadingInitial && (
              <div className="h-0.5 bg-indigo-100">
                <div className="h-full bg-indigo-600 animate-pulse" style={{ width: '30%' }} />
              </div>
            )}

            {/* Toolbar */}
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Student Directory
                <span className="ml-2 text-slate-400 font-normal">({total})</span>
              </h2>

              <div className="flex items-center gap-3">
                {/* Gender Filter */}
                <div className="flex items-center gap-1 rounded-md overflow-hidden border border-slate-200">
                  {(['all', 'Male', 'Female'] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => { setGenderFilter(g); setPage(1); }}
                      className={cn(
                        "px-3 py-1.5 text-[11px] font-medium transition-all cursor-pointer",
                        genderFilter === g
                          ? "bg-indigo-600 text-white"
                          : "text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      {g === 'all' ? 'All' : g}
                    </button>
                  ))}
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className={cn(
                    "absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 transition-colors",
                    isFetching ? "text-indigo-500" : "text-slate-400"
                  )} />
                  <input
                    type="text"
                    placeholder="Search by name or ID..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-8 pr-8 py-1.5 text-xs border border-slate-200 rounded-md w-56 focus:outline-none focus:border-indigo-300 focus:ring-1 focus:ring-indigo-200"
                  />
                  {isFetching && searchQuery && (
                    <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-indigo-500 animate-spin" />
                  )}
                </div>
              </div>
            </div>

            {/* Content */}
            {isLoadingInitial ? (
              <div className="animate-pulse">
                <div className="divide-y divide-slate-100">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 px-5 py-4">
                      <div className="h-9 w-9 rounded-full bg-slate-200 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-44 bg-slate-200 rounded" />
                        <div className="flex gap-3">
                          <div className="h-3 w-20 bg-slate-200 rounded" />
                          <div className="h-3 w-28 bg-slate-200 rounded" />
                        </div>
                      </div>
                      <div className="h-4 w-4 bg-slate-200 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="h-12 w-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-3">
                  <AlertCircle className="h-6 w-6 text-red-500" />
                </div>
                <p className="text-sm font-medium text-slate-600">Failed to load students</p>
                <button
                  onClick={() => refetch()}
                  className="mt-3 px-4 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : students.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="h-12 w-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mb-3">
                  <Users className="h-6 w-6 text-slate-300" />
                </div>
                <p className="text-sm font-medium text-slate-500">No students found</p>
                <p className="text-xs text-slate-400 mt-1">
                  {debouncedSearch || genderFilter !== 'all'
                    ? 'Try a different search or filter'
                    : 'Click "Register Student" to add your first student'}
                </p>
              </div>
            ) : (
              <>
                <div className={cn(
                  "divide-y divide-slate-100 transition-opacity",
                  isFetching && !isLoadingInitial && "opacity-60"
                )}>
                  {students.map((student) => (
                    <Link
                      key={student.id}
                      href={`/admin/academic/students/${student.id}/profile`}
                      className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/50 group"
                    >
                      <div className="h-9 w-9 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-indigo-600" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-slate-800">
                            {student.first_name} {student.father_name}
                          </span>
                          {student.grand_father_name && (
                            <span className="text-xs text-slate-400">{student.grand_father_name}</span>
                          )}
                          <span className={cn(
                            "text-[10px] font-medium px-1.5 py-0.5 rounded",
                            student.gender === 'Male'
                              ? "bg-blue-50 text-blue-700"
                              : "bg-pink-50 text-pink-700"
                          )}>
                            {student.gender}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px]">
                          <code className="font-mono text-indigo-600">
                            {student.student_id}
                          </code>

                          {student.date_of_birth && (
                            <span className="flex items-center gap-1 text-slate-400">
                              <Calendar className="h-3 w-3" />
                              {new Date(student.date_of_birth).toLocaleDateString('en-US', {
                                year: 'numeric', month: 'short', day: 'numeric',
                              })}
                            </span>
                          )}

                          {student.phone && (
                            <span className="flex items-center gap-1 text-slate-400">
                              <Phone className="h-3 w-3" />
                              {student.phone}
                            </span>
                          )}

                          {student.address && (
                            <span className="flex items-center gap-1 text-slate-400 truncate max-w-[200px]">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{student.address}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 shrink-0" />
                    </Link>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between">
                    <p className="text-[10px] text-slate-500">
                      Showing {((page - 1) * PAGE_SIZE) + 1} to {Math.min(page * PAGE_SIZE, total)} of {total}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handlePageChange(1)}
                        disabled={page === 1}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLast className="h-3 w-3 rotate-180" />
                      </button>
                      <button
                        onClick={() => handlePageChange(page - 1)}
                        disabled={page === 1}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <span className="px-3 text-[11px] text-slate-600">
                        Page {page} of {totalPages}
                      </span>
                      <button
                        onClick={() => handlePageChange(page + 1)}
                        disabled={page === totalPages}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handlePageChange(totalPages)}
                        disabled={page === totalPages}
                        className="h-7 w-7 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLast className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
