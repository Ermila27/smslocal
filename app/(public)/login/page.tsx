'use client';

import { useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { loginAction } from '@/modules/auth/actions/auth.actions';
import { User, Lock, LogIn, Building2, Shield, GraduationCap } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await loginAction({ username, password });

      if (!result.success || !result.data) {
        const message = result.error?.message || 'Login failed.';
        setError(message);
        return;
      }

      const redirectTo = result.data.redirectTo;

      if (redirectTo === '/change-password') {
        router.replace('/change-password');
      } else {
        const redirectParam = searchParams.get('redirect');
        if (redirectParam && redirectParam.startsWith(redirectTo)) {
          router.replace(redirectParam);
        } else {
          router.replace(redirectTo);
        }
      }

      router.refresh();
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [username, password, router, searchParams]);

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      
      {/* Left Side - Brand/Image */}
      <div className="hidden lg:flex relative bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="absolute inset-0">
          <Image
            src=""
            alt="School campus"
            fill
            className="object-cover opacity-40"
            priority
          />
        </div>
        
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo */}
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <span className="text-white font-semibold text-lg">coming soon brand logo</span>
            </div>
          </div>

          {/* Quote/Testimonial */}
          <div className="max-w-sm">
            <blockquote className="text-white text-xl font-medium leading-relaxed">
              "A unified platform that simplifies academic management for our entire institution."
            </blockquote>
            <div className="mt-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-white font-medium text-sm">belachw damte</p>
                <p className="text-white/60 text-xs">Academic Director</p>
              </div>
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex items-center gap-4 text-white/40 text-[10px] uppercase tracking-wider">
            <span>ISO 9001 Certified</span>
            <span className="w-px h-3 bg-white/20" />
            <span>Data Protected</span>
            <span className="w-px h-3 bg-white/20" />
            <span>24/7 Support</span>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex items-center justify-center p-6 lg:p-12" style={{ backgroundColor: 'var(--color-background)' }}>
        <div className="w-full max-w-sm">
          {/* Mobile logo - visible only on small screens */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <span className="font-semibold text-lg" style={{ color: 'var(--color-foreground)' }}>Eldina ERP</span>
            </div>
            <h1 className="text-xl font-bold mt-4" style={{ color: 'var(--color-foreground)' }}>Welcome back</h1>
            <p className="text-sm text-slate-400 mt-1">Sign in to your account</p>
          </div>

          {/* Desktop heading - hidden on mobile */}
          <div className="hidden lg:block mb-8">
            <h1 className="text-2xl font-semibold" style={{ color: 'var(--color-foreground)' }}>Welcome back</h1>
            <p className="text-sm text-slate-400 mt-1">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-foreground)' }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <button
                  type="button"
                  className="text-[10px] font-medium text-slate-400 hover:text-slate-600 transition-colors"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-foreground)' }}
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg" style={{ backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <p className="text-xs text-red-600">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white rounded-lg transition-opacity disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: 'var(--color-primary)' }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          {/* Footer note */}
          <p className="text-center text-[10px] text-slate-400 mt-6">
            Secure login powered by Eldina ERP
          </p>
        </div>
      </div>
    </div>
  );
}