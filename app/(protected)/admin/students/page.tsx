'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAllStudentsAction } from '@/modules/student/actions/student.actions';
import type { StudentRow } from '@/modules/student/types/student.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card } from '@/shared/components/ui/card';
import {
  Users,
  Plus,
  Loader2,
  Search,
  GraduationCap,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  User,
  Calendar,
  Phone,
  MapPin,
} from 'lucide-react';
import Link from 'next/link';

export default function StudentsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'Male' | 'Female'>('all');

  const { data: studentsResult, isLoading, isError, refetch } = useQuery({
    queryKey: ['students', { search: searchQuery, gender: genderFilter }],
    queryFn: () => getAllStudentsAction({ is_active: true }),
  });

  const students: StudentRow[] = studentsResult?.success ? (studentsResult.data as StudentRow[]) : [];

  const filteredStudents = students.filter(s => {
    const matchesSearch = !searchQuery || 
      `${s.first_name} ${s.father_name} ${s.grand_father_name || ''} ${s.student_id_string}`.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGender = genderFilter === 'all' || s.gender === genderFilter;
    return matchesSearch && matchesGender;
  });

  const stats = {
    total: students.length,
    male: students.filter(s => s.gender === 'Male').length,
    female: students.filter(s => s.gender === 'Female').length,
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Admin</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Student Management</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            className="h-8 text-xs"
          >
            <RefreshCw className={`mr-2 h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/admin/students/new">
            <Button size="sm" className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700">
              <Plus className="mr-2 h-3 w-3" />
              Register Student
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex-1 p-6">
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
            <div className="text-xs text-slate-500">Total Students</div>
          </div>
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-blue-600">{stats.male}</div>
            <div className="text-xs text-slate-500">Male</div>
          </div>
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-pink-600">{stats.female}</div>
            <div className="text-xs text-slate-500">Female</div>
          </div>
          <div className="bg-white border rounded-md p-4">
            <div className="text-2xl font-bold text-emerald-600">
              {stats.total > 0 ? Math.round((stats.female / stats.total) * 100) : 0}%
            </div>
            <div className="text-xs text-slate-500">Female Ratio</div>
          </div>
        </div>

        <div className="bg-white border rounded-md shadow-sm">
          <div className="px-4 py-3 border-b bg-slate-50/50 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700">Student Directory ({filteredStudents.length})</h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 border rounded-md overflow-hidden">
                {(['all', 'Male', 'Female'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGenderFilter(g)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                      genderFilter === g
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {g === 'all' ? 'All' : g}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by name or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs w-64"
                />
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="p-8 flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-16">
              <p className="text-red-500 font-medium">Failed to load students</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
                Try Again
              </Button>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Users className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-slate-500 font-medium">No students found</p>
              <p className="text-slate-400 text-sm mt-1">
                {searchQuery
                  ? 'Try a different search term'
                  : 'Click "Register Student" to register the first student'}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredStudents.map((student) => (
                <Link
                  key={student.id}
                  href={`/admin/students/${student.id}/profile`}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">
                        {student.first_name} {student.father_name}
                      </span>
                      {student.grand_father_name && (
                        <span className="text-slate-500 text-sm">{student.grand_father_name}</span>
                      )}
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        student.gender === 'Male'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-pink-100 text-pink-700'
                      }`}>
                        {student.gender}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 mt-0.5">
                      <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                        {student.student_id_string}
                      </span>
                      {student.date_of_birth && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(student.date_of_birth).toLocaleDateString('en-ET')}
                        </span>
                      )}
                      {student.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {student.phone}
                        </span>
                      )}
                      {student.address && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {student.address}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
