'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAllStudentsAction } from '@/modules/student/actions/student.actions';
import type { StudentRow } from '@/modules/student/types/student.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import {
  Users,
  Plus,
  Loader2,
  Search,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  User,
  Calendar,
  Phone,
  MapPin,
  GraduationCap,
  Filter,
} from 'lucide-react';
import Link from 'next/link';

export default function StudentsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'Male' | 'Female'>('all');

  const { data: studentsResult, isLoading, isError, refetch } = useQuery({
    queryKey: ['students'],
    queryFn: () => getAllStudentsAction({ is_active: true }),
  });

  const students: StudentRow[] = studentsResult?.success ? (studentsResult.data as StudentRow[]) : [];

  const filteredStudents = students.filter(s => {
    const matchesSearch = !searchQuery || 
      `${s.first_name} ${s.father_name} ${s.grand_father_name || ''} ${s.student_id}`.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGender = genderFilter === 'all' || s.gender === genderFilter;
    return matchesSearch && matchesGender;
  });

  const stats = {
    total: students.length,
    male: students.filter(s => s.gender === 'Male').length,
    female: students.filter(s => s.gender === 'Female').length,
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--color-background)' }}>
      {/* Header */}
      <div className="sticky top-0 z-20 border-b shadow-sm" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <LayoutGrid className="h-4 w-4" style={{ color: 'var(--color-sidebar-text)' }} />
            <span style={{ color: 'var(--color-sidebar-text)' }}>Admin</span>
            <ChevronRight className="h-3 w-3" style={{ color: 'var(--color-sidebar-text)' }} />
            <span className="font-medium" style={{ color: 'var(--color-foreground)' }}>Student Management</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
              style={{ color: 'var(--color-sidebar-text)' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(99, 102, 241, 0.05)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            
            <Link href="/admin/students/new">
              <button 
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-white transition-opacity cursor-pointer"
                style={{ backgroundColor: 'var(--color-primary)' }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
              >
                <Plus className="h-3 w-3" />
                Register Student
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-6 max-w-7xl mx-auto">
        
        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="rounded-lg border p-4" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Students</p>
            <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-foreground)' }}>{stats.total}</p>
          </div>
          <div className="rounded-lg border p-4" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Male</p>
            <p className="text-2xl font-bold mt-1 text-blue-600">{stats.male}</p>
          </div>
          <div className="rounded-lg border p-4" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Female</p>
            <p className="text-2xl font-bold mt-1 text-pink-600">{stats.female}</p>
          </div>
          <div className="rounded-lg border p-4" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Female Ratio</p>
            <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-primary)' }}>
              {stats.total > 0 ? Math.round((stats.female / stats.total) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Student Directory Card */}
        <div className="rounded-lg border shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
          {/* Toolbar */}
          <div className="px-5 py-3 border-b flex items-center justify-between flex-wrap gap-3" style={{ borderColor: 'var(--color-border)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-foreground)' }}>
              Student Directory
              <span className="ml-2 text-slate-400 font-normal">({filteredStudents.length})</span>
            </h2>
            
            <div className="flex items-center gap-3">
              {/* Gender Filter */}
              <div className="flex items-center gap-1 rounded-md overflow-hidden border" style={{ borderColor: 'var(--color-border)' }}>
                {(['all', 'Male', 'Female'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGenderFilter(g)}
                    className={`px-3 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
                      genderFilter === g
                        ? 'text-white'
                        : 'hover:bg-slate-50'
                    }`}
                    style={genderFilter === g ? { backgroundColor: 'var(--color-primary)' } : { color: 'var(--color-sidebar-text)' }}
                  >
                    {g === 'all' ? 'All' : g}
                  </button>
                ))}
              </div>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'var(--color-sidebar-text)' }} />
                <input
                  type="text"
                  placeholder="Search by name or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-sm border rounded-md w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-card)' }}
                />
              </div>
            </div>
          </div>

          {/* Content */}
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin" style={{ color: 'var(--color-primary)' }} />
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
                <Users className="h-5 w-5 text-red-500" />
              </div>
              <p className="text-sm font-medium text-slate-600">Failed to load students</p>
              <button
                onClick={() => refetch()}
                className="mt-3 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer"
                style={{ color: 'var(--color-primary)' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(99, 102, 241, 0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                Try Again
              </button>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: 'rgba(99, 102, 241, 0.05)' }}>
                <Users className="h-5 w-5" style={{ color: 'var(--color-sidebar-text)' }} />
              </div>
              <p className="text-sm font-medium" style={{ color: 'var(--color-sidebar-text)' }}>No students found</p>
              <p className="text-xs text-slate-400 mt-1">
                {searchQuery ? 'Try a different search term' : 'Click "Register Student" to add your first student'}
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
              {filteredStudents.map((student) => (
                <Link
                  key={student.id}
                  href={`/admin/students/${student.id}/profile`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/50 group"
                >
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'rgba(99, 102, 241, 0.08)' }}>
                    <User className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                  </div>
                  
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                        {student.first_name} {student.father_name}
                      </span>
                      {student.grand_father_name && (
                        <span className="text-xs text-slate-400">{student.grand_father_name}</span>
                      )}
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                        student.gender === 'Male'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-pink-50 text-pink-700'
                      }`}>
                        {student.gender}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px]">
                      <code className="font-mono" style={{ color: 'var(--color-primary)' }}>
                        {student.student_id}
                      </code>
                      
                      {student.date_of_birth && (
                        <span className="flex items-center gap-1 text-slate-400">
                          <Calendar className="h-3 w-3" />
                          {new Date(student.date_of_birth).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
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
                  
                  <ChevronRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}