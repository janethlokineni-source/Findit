'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FolderSearch, ShieldCheck, MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';

interface MyItem {
  id: string;
  caseNumber: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  locationName: string;
  status: string;
  photoData: string;
}

interface MyClaim {
  id: string;
  caseNumber: string;
  foundItemId: string;
  foundTitle: string;
  foundLocation: string;
  trustScore: number;
  verdict: string;
  pickupCode: string;
  itemStatus: string;
}

export default function MyCasesPage() {
  const { user, demoLogin } = useAuth();
  const [items, setItems] = useState<MyItem[]>([]);
  const [claims, setClaims] = useState<MyClaim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([
      fetch('/api/items?mine=1').then((r) => r.json()),
      fetch('/api/claims').then((r) => r.json()),
    ])
      .then(([itemsData, claimsData]) => {
        setItems(itemsData.items || []);
        setClaims(claimsData.claims || []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="rounded-2xl glass-card p-10 text-center max-w-lg mx-auto space-y-4">
        <FolderSearch className="w-12 h-12 text-[#E5093D] mx-auto" />
        <h1 className="text-2xl font-bold">Sign in to view My Cases</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Try a one-click demo account to see Maya&apos;s lost bottle &amp; active claims.
        </p>
        <div className="flex justify-center gap-3">
          <button
            onClick={() => demoLogin('student')}
            className="px-4 py-2.5 rounded-xl bg-[#E5093D] text-white font-bold text-sm"
          >
            Demo as Student (Maya)
          </button>
          <button
            onClick={() => demoLogin('finder')}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
          >
            Demo as Finder (Alex)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#E5093D]">
          Personal Case Dashboard
        </span>
        <h1 className="text-3xl font-black mt-1">My Cases ({user.name})</h1>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl glass-card animate-pulse" />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              Active Verification Claims ({claims.length})
            </h2>
            {claims.length === 0 ? (
              <div className="rounded-2xl glass-card p-6 text-sm text-slate-500 dark:text-slate-400">
                No claims yet. Browse found items or inspect matches on your lost reports.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {claims.map((c) => (
                  <Link
                    key={c.id}
                    href={`/items/${c.foundItemId}`}
                    className="rounded-2xl glass-card p-4 hover:border-[#E5093D]/40 transition-colors flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                          {c.caseNumber}
                        </span>
                        <span className="text-xs font-bold uppercase text-[#E5093D]">
                          {c.verdict.replace('_', ' ')} ({c.trustScore}%)
                        </span>
                      </div>
                      <h3 className="font-bold mt-1">{c.foundTitle}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {c.foundLocation} • Status: {c.itemStatus}
                        {c.pickupCode ? ` • Code: ${c.pickupCode}` : ''}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">My Reported Items ({items.length})</h2>
            {items.length === 0 ? (
              <div className="rounded-2xl glass-card p-6 text-sm text-slate-500 dark:text-slate-400">
                You haven&apos;t filed any lost or found reports yet.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/items/${item.id}`}
                    className="rounded-2xl glass-card p-4 hover:border-[#E5093D]/40 transition-colors flex items-center gap-3.5"
                  >
                    {item.photoData && (
                      <img
                        src={item.photoData}
                        alt={item.title}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#E5093D]/15 text-[#E5093D]">
                          {item.type}
                        </span>
                        <span className="text-[10px] uppercase text-slate-400">
                          {item.status.replace('_', ' ')}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm truncate mt-1">{item.title}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#E5093D]" />
                        {item.locationName}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
