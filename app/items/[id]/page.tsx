'use client';

import React, { useEffect, useState, use } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Clock,
  ShieldCheck,
  Lock,
  Sparkles,
  ArrowLeft,
  Building2,
} from 'lucide-react';
import { MatchBreakdownCard, type MatchCardData } from '@/components/MatchBreakdownCard';
import { DetectiveCaseFile, type ClaimData } from '@/components/DetectiveCaseFile';

interface ItemDetail {
  id: string;
  caseNumber: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  description: string;
  colors: string[];
  brand: string;
  photoData: string;
  eventTime: string;
  locationName: string;
  currentHolder: string;
  hasHiddenDetail: boolean;
  hasSecretDetails: boolean;
  status: string;
  reporterName: string;
}

const HOLDER_LABELS: Record<string, string> = {
  finder: 'With Finder',
  security_desk: 'Campus Security Desk',
  library_counter: 'Library Front Counter',
};

export default function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const lostIdParam = searchParams.get('lostId') || undefined;

  const [item, setItem] = useState<ItemDetail | null>(null);
  const [matches, setMatches] = useState<MatchCardData[]>([]);
  const [claim, setClaim] = useState<ClaimData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingClaim, setStartingClaim] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/items/${id}`)
      .then((r) => r.json())
      .then((d) => {
        setItem(d.item || null);
        setMatches(d.matches || []);
        setClaim(d.activeClaim || null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleStartVerify = async (
    foundItemId: string,
    lostItemId?: string,
    matchId?: string
  ) => {
    setStartingClaim(true);
    try {
      const res = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          foundItemId,
          lostItemId: lostItemId || lostIdParam,
          matchId,
        }),
      });
      const data = await res.json();
      if (data.claim) {
        setClaim(data.claim);
      }
    } finally {
      setStartingClaim(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-56 rounded-2xl glass-card animate-pulse" />
        <div className="h-48 rounded-2xl glass-card animate-pulse" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="rounded-2xl glass-card p-10 text-center">
        <h2 className="text-xl font-bold">Case Not Found</h2>
        <Link href="/browse" className="text-sm text-[#E5093D] underline mt-2 inline-block">
          Back to Browse
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Link
        href="/browse"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#E5093D]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Evidence Board
      </Link>

      {/* Item Hero Card */}
      <div className="rounded-2xl glass-card p-6 sm:p-8 shadow-xl flex flex-col md:flex-row gap-6">
        {item.photoData && (
          <img
            src={item.photoData}
            alt={item.title}
            className="w-full md:w-56 h-56 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
        )}

        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
                {item.caseNumber}
              </span>
              <span
                className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full ${
                  item.type === 'found'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-[#E5093D]/15 text-[#E5093D]'
                }`}
              >
                {item.type} Item
              </span>
              <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-500">
                {item.status.replace('_', ' ')}
              </span>
            </div>

            {item.type === 'found' && item.status !== 'returned' && !claim && (
              <button
                onClick={() => handleStartVerify(item.id, lostIdParam)}
                disabled={startingClaim}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm shadow-lg"
              >
                <ShieldCheck className="w-4 h-4" />
                {startingClaim ? 'Opening Case File...' : 'This is mine — Verify Ownership'}
              </button>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black">{item.title}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              {item.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/70">
              <MapPin className="w-3.5 h-3.5 text-[#E5093D]" />
              {item.locationName}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/70">
              <Clock className="w-3.5 h-3.5 text-[#E5093D]" />
              {new Date(item.eventTime).toLocaleString()}
            </span>
            {item.currentHolder && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/70">
                <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                Held at: {HOLDER_LABELS[item.currentHolder] || item.currentHolder}
              </span>
            )}
            {(item.hasHiddenDetail || item.hasSecretDetails) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5093D]/10 text-[#FF315C] border border-[#E5093D]/25">
                <Lock className="w-3.5 h-3.5" />
                Secret Clues Encrypted
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Active Detective Verification Case File */}
      {claim && (
        <DetectiveCaseFile
          claim={claim}
          itemStatus={item.status}
          onStatusChange={(newStatus) =>
            setItem((prev) => (prev ? { ...prev, status: newStatus } : prev))
          }
        />
      )}

      {/* Top 5 Explainable Matches */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#E5093D]" />
          <h2 className="text-xl font-bold">
            Smart Matching Engine — Top {matches.length} Candidates
          </h2>
        </div>

        {matches.length === 0 ? (
          <div className="rounded-2xl glass-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No strong opposite-type matches yet. As new reports arrive, FindIt automatically scores and notifies you.
          </div>
        ) : (
          <div className="space-y-4">
            {matches.map((m) => (
              <MatchBreakdownCard
                key={m.id}
                match={m}
                currentItemId={item.id}
                onStartVerify={
                  item.type === 'lost'
                    ? (foundId, lostId, matchId) =>
                        handleStartVerify(foundId, lostId, matchId)
                    : undefined
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
