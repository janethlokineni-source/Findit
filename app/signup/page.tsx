'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { z } from 'zod';
import { UserPlus, CheckCircle2, AlertCircle } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { useAuth } from '@/components/AuthContext';

const SignupSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
    campusId: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function getPasswordStrength(pwd: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Za-z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) score++;
  if (score <= 1) return { score: 33, label: 'Weak (min 8 chars + letter + number)', color: 'bg-rose-500' };
  if (score === 2) return { score: 68, label: 'Good', color: 'bg-[#E5093D]' };
  return { score: 100, label: 'Strong', color: 'bg-emerald-500' };
}

export default function SignupPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [campusId, setCampusId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = SignupSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
      campusId,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Please check your input.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, campusId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create account.');
        setLoading(false);
        return;
      }
      setSuccess(true);
      await refreshUser();
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 450);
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
          <h2 className="text-xl font-bold">Account Created!</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Taking you to your Dashboard...
          </p>
        </motion.div>
      ) : (
        <>
          <div className="mb-5">
            <h2 className="text-2xl font-black tracking-tight">Create account</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Join FindIt to track lost &amp; found cases securely.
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

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            <div>
              <label htmlFor="signupName" className="block text-xs font-semibold mb-1">
                Full Name *
              </label>
              <input
                id="signupName"
                type="text"
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080608] border border-[rgba(255,45,90,0.22)] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
              />
            </div>

            <div>
              <label htmlFor="signupEmail" className="block text-xs font-semibold mb-1">
                Email *
              </label>
              <input
                id="signupEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080608] border border-[rgba(255,45,90,0.22)] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
              />
            </div>

            <div>
              <label htmlFor="signupPassword" className="block text-xs font-semibold mb-1">
                Password *
              </label>
              <input
                id="signupPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, letter + number"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080608] border border-[rgba(255,45,90,0.22)] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
              />
              {password && (
                <div className="mt-1.5">
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${strength.color}`}
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-400">{strength.label}</span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="signupConfirm" className="block text-xs font-semibold mb-1">
                Confirm Password *
              </label>
              <input
                id="signupConfirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080608] border border-[rgba(255,45,90,0.22)] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
              />
            </div>

            <div>
              <label htmlFor="signupCampusId" className="block text-xs font-semibold mb-1">
                Campus / Student ID (optional)
              </label>
              <input
                id="signupCampusId"
                type="text"
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
                placeholder="STU-2026-..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080608] border border-[rgba(255,45,90,0.22)] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-all shadow-[0_6px_22px_rgba(229,9,61,0.4)] mt-2"
            >
              <UserPlus className="w-4 h-4" />
              {loading ? 'Creating account...' : 'Create account'}
            </motion.button>
          </form>

          <p className="mt-5 text-center text-xs text-[#A99AA2]">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-[#FF315C] hover:underline">
              Log in
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
