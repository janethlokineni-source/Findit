'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { z } from 'zod';
import { Eye, EyeOff, LogIn, Sparkles, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { useAuth } from '@/components/AuthContext';

const LoginFormSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/dashboard';
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const finishLogin = async () => {
    setSuccess(true);
    await refreshUser();
    setTimeout(() => {
      router.push(nextUrl.startsWith('/') ? nextUrl : '/dashboard');
      router.refresh();
    }, 450);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const check = LoginFormSchema.safeParse({ email, password });
    if (!check.success) {
      setError(check.error.errors[0]?.message || 'Please check your credentials.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
        setLoading(false);
        return;
      }
      await finishLogin();
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleDemo = async (demoRole: 'student' | 'finder' | 'admin') => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoRole }),
      });
      if (!res.ok) {
        setError('Demo login failed.');
        setLoading(false);
        return;
      }
      await finishLogin();
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      {success ? (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="py-12 text-center space-y-3"
        >
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
          <h2 className="text-xl font-bold">Signed in!</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Redirecting to your Detective Dashboard...
          </p>
        </motion.div>
      ) : (
        <>
          <div className="mb-6">
            <h2 className="text-2xl font-black tracking-tight">Welcome back</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Log in to report items, view matches, and verify ownership.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="loginEmail" className="block text-xs font-semibold mb-1.5">
                Email
              </label>
              <input
                id="loginEmail"
                type="email"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080608] border border-[rgba(255,45,90,0.22)] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="loginPassword" className="block text-xs font-semibold">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#FF315C] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="loginPassword"
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#080608] border border-[rgba(255,45,90,0.22)] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-[#E5093D] focus:ring-[#E5093D]"
              />
              Remember me for 7 days
            </label>

            <motion.button
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-all shadow-[0_6px_22px_rgba(229,9,61,0.4)]"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {loading ? 'Logging in...' : 'Log in'}
            </motion.button>
          </form>

          {/* One-Click Demo Buttons */}
          <div className="mt-6 pt-5 border-t border-[rgba(255,45,90,0.18)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#A99AA2] text-center mb-3">
              Try Demo (One-Click)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('student')}
                className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[#210E18] hover:border-[#FF315C] border border-[rgba(255,45,90,0.28)] text-xs font-semibold text-[#FF315C] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Demo Student
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('finder')}
                className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[#210E18] hover:border-[#20C997] border border-[#20C997]/30 text-xs font-semibold text-[#20C997] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Demo Finder
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('admin')}
                className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[#210E18] hover:border-white/50 border border-[rgba(255,45,90,0.25)] text-xs font-semibold text-white transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Demo Admin
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#A99AA2]">
            New to FindIt?{' '}
            <Link href="/signup" className="font-bold text-[#FF315C] hover:underline">
              Create account
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-3xl glass-card animate-pulse max-w-md mx-auto" />}>
      <LoginContent />
    </Suspense>
  );
}
