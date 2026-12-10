'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Please enter a valid email.');
      } else {
        setSent(true);
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#E5093D] mb-5"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Log in
      </Link>

      <h2 className="text-2xl font-black tracking-tight">Reset password</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
        Enter your campus email and we&apos;ll send a reset link.
      </p>

      {sent ? (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-sm flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">If this email exists, a reset link has been sent.</p>
            <p className="text-xs text-slate-400 mt-1">
              (Demo mode: check the server console for the generated reset URL.)
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="resetEmail" className="block text-xs font-semibold mb-1.5">
              Email Address
            </label>
            <input
              id="resetEmail"
              type="email"
              autoFocus
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@campus.edu"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(229,9,61,0.4)]"
          >
            <Mail className="w-4 h-4" />
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
