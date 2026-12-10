'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, MapPin, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';

export interface MatchCardData {
  id: string;
  lostItemId: string;
  foundItemId: string;
  score: number;
  confidence: 'High' | 'Medium' | 'Low';
  signals: {
    text: number;
    image: number;
    attributes: number;
    location: number;
    time: number;
  };
  reasons: string[];
  otherItem: {
    id: string;
    type: 'lost' | 'found';
    caseNumber: string;
    title: string;
    category: string;
    colors: string[];
    brand: string;
    photoData: string;
    locationName: string;
    eventTime: string;
    status: string;
  };
}

const SIGNAL_ROWS = [
  { key: 'text', label: 'Description & Synonyms', weight: '30%' },
  { key: 'image', label: 'Visual Hash & Color', weight: '25%' },
  { key: 'attributes', label: 'Category, Color & Brand', weight: '15%' },
  { key: 'location', label: 'Location Proximity', weight: '15%' },
  { key: 'time', label: 'Time Plausibility', weight: '15%' },
] as const;

export function MatchBreakdownCard({
  match,
  currentItemId,
  onStartVerify,
}: {
  match: MatchCardData;
  currentItemId: string;
  onStartVerify?: (foundItemId: string, lostItemId: string, matchId: string) => void;
}) {
  const badgeColor =
    match.confidence === 'High'
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      : match.confidence === 'Medium'
      ? 'bg-[#E5093D]/15 text-[#FF315C] border-[#E5093D]/30'
      : 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl glass-card p-5 shadow-lg"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          {match.otherItem.photoData && (
            <img
              src={match.otherItem.photoData}
              alt={match.otherItem.title}
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {match.otherItem.caseNumber}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badgeColor}`}>
                {match.confidence} Confidence ({match.score}%)
              </span>
            </div>
            <h3 className="font-bold text-base mt-1">{match.otherItem.title}</h3>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#E5093D]" />
                {match.otherItem.locationName}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#E5093D]" />
                {new Date(match.otherItem.eventTime).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/items/${match.otherItem.id}`}
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Inspect
          </Link>
          {onStartVerify && match.otherItem.type === 'found' && (
            <button
              onClick={() =>
                onStartVerify(match.foundItemId, currentItemId, match.id)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-semibold text-xs transition-colors"
            >
              This is mine
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Why this match? */}
      <div className="mt-4 grid md:grid-cols-2 gap-5">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FF315C] mb-2.5">
            <Sparkles className="w-3.5 h-3.5" />
            Why this match?
          </div>
          <ul className="space-y-1.5">
            {match.reasons.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          {SIGNAL_ROWS.map((sig) => {
            const val = match.signals[sig.key] ?? 0;
            return (
              <div key={sig.key}>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-600 dark:text-slate-300">
                    {sig.label}{' '}
                    <span className="text-slate-400">({sig.weight})</span>
                  </span>
                  <span className="font-mono font-semibold">{val}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${val}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className={`h-full rounded-full ${
                      val >= 70
                        ? 'bg-emerald-500'
                        : val >= 45
                        ? 'bg-[#E5093D]'
                        : 'bg-slate-400'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
