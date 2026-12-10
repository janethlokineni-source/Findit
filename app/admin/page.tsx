'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';

interface AdminClaim {
  id: string;
  caseNumber: string;
  foundItemId: string;
  foundTitle: string;
  foundCategory: string;
  foundLocation: string;
  claimantName: string;
  trustScore: number;
  verdict: string;
  attempts: number;
  answers: Record<string, string>;
  updatedAt: string;
}

export default function AdminPage() {
  const { user, demoLogin } = useAuth();
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [claims, setClaims] = useState<AdminClaim[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadClaims = useCallback(
    async (pwd?: string) => {
      setLoading(true);
      setError('');
      try {
        const headers: Record<string, string> = {};
        if (pwd) headers['x-admin-password'] = pwd;
        const res = await fetch('/api/admin', { headers });
        if (res.status === 401) {
          setAuthed(false);
          if (pwd) setError('Invalid security desk password.');
          return;
        }
        const data = await res.json();
        setClaims(data.claims || []);
        setAuthed(true);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (user?.role === 'admin') {
      loadClaims();
    }
  }, [user, loadClaims]);

  const handleDecision = async (claimId: string, decision: 'approve' | 'reject') => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (password) headers['x-admin-password'] = password;
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers,
      body: JSON.stringify({ claimId, decision }),
    });
    if (res.ok) {
      loadClaims(password || undefined);
    }
  };

  if (!authed) {
    return (
      <div className="max-w-md mx-auto rounded-2xl glass-card p-8 space-y-5 shadow-xl">
        <div className="flex items-center gap-2.5">
          <Lock className="w-6 h-6 text-[#E5093D]" />
          <h1 className="text-xl font-bold">Campus Security Desk</h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Review borderline verification claims (&ldquo;Needs manual review&rdquo;) and approve or reject handoffs.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadClaims(password);
          }}
          className="space-y-3"
        >
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password (default: detective-admin)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm"
          >
            Unlock Security Desk
          </button>
        </form>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
          <button
            onClick={() => demoLogin('admin')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-500 hover:underline"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Or one-click Demo Admin Sign-In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-500">
            Security Desk Console
          </span>
          <h1 className="text-3xl font-black mt-1">Claim Verification Queue</h1>
        </div>
        <button
          onClick={() => loadClaims(password || undefined)}
          className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="h-40 rounded-2xl glass-card animate-pulse" />
      ) : claims.length === 0 ? (
        <div className="rounded-2xl glass-card p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          No claims currently awaiting review. Borderline claims (45–69% trust score) appear here automatically.
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                    {c.caseNumber}
                  </span>
                  <span
                    className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full ${
                      c.verdict === 'verified'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : c.verdict === 'manual_review'
                        ? 'bg-[#E5093D]/15 text-[#E5093D]'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {c.verdict.replace('_', ' ')} • Trust {c.trustScore}%
                  </span>
                </div>
                <h3 className="font-bold text-base">
                  {c.foundTitle}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    ({c.foundLocation})
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Claimant: <strong>{c.claimantName}</strong> • Attempts: {c.attempts}/3
                </p>
                <div className="text-xs bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 mt-2">
                  <span className="font-semibold text-slate-400 block mb-1">
                    Submitted Answers:
                  </span>
                  {Object.entries(c.answers).map(([k, v]) => (
                    <div key={k} className="truncate">
                      <span className="font-mono text-[#E5093D]">{k}:</span> {v}
                    </div>
                  ))}
                </div>
              </div>

              {c.verdict === 'manual_review' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleDecision(c.id, 'approve')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve
                  </button>
                  <button
                    onClick={() => handleDecision(c.id, 'reject')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 font-bold text-xs"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
