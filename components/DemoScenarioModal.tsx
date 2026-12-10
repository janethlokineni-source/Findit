'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  X,
  Play,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  QrCode,
  Search,
  MapPin,
} from 'lucide-react';

const STORY_STEPS = [
  {
    title: '1. Student Reports Lost Item',
    badge: 'CASE-2026-0041',
    detail:
      'Maya Lin reports a "Blue Insulated Water Bottle" (HydroFlask) missing from Main Library. She adds 2 encrypted secret details: NASA astronaut sticker on bottom + small dent on right side.',
    signal: 'Secrets encrypted with AES-256-GCM at rest',
  },
  {
    title: '2. Finder Submits Photo & Hides Clue',
    badge: 'CASE-2026-0042',
    detail:
      'Alex Rivera finds a "Navy HydroFlask Tumbler" at Main Library, drops it at the Library Counter, and hides the NASA sticker detail from the public listing.',
    signal: 'EXIF GPS stripped • Client-side dHash computed',
  },
  {
    title: '3. Smart Matching Engine Flags 94% Match',
    badge: 'HIGH CONFIDENCE',
    detail:
      'FindIt compares TF-IDF + synonyms ("bottle" ↔ "tumbler", "blue" ↔ "navy"), image histogram, 14m geo distance, and +2h time gap.',
    signal: 'Top Match Found: 94% Confidence • Alert Sent',
  },
  {
    title: '4. Detective Verification Quiz',
    badge: 'ANTI-FRAUD QUIZ',
    detail:
      'Maya clicks "This is mine". FindIt generates 3 questions (secret detail, hidden detail, + 1 decoy trick question). Fuzzy + token matcher scores her answers at 96%.',
    signal: 'VERIFIED OWNER • Guessers blocked after 3 tries',
  },
  {
    title: '5. Safe Return Handoff & Case Closed',
    badge: 'RETURNED',
    detail:
      'Maya schedules pickup at Main Library Help Desk, receives 6-digit code 482910 + QR pass, chats anonymously, and marks the bottle Returned!',
    signal: 'Case Closed • Campus Recovery Rate +1%',
  },
];

export function DemoScenarioModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      setPlaying(true);
      return;
    }
    if (!playing) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev < STORY_STEPS.length - 1) {
          const next = prev + 1;
          if (next === STORY_STEPS.length - 1) {
            confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
          }
          return next;
        }
        setPlaying(false);
        return prev;
      });
    }, 2400);
    return () => clearInterval(timer);
  }, [open, playing]);

  if (!open) return null;

  const current = STORY_STEPS[stepIdx];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Live Demo Walkthrough"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl rounded-2xl glass-card p-6 sm:p-8 shadow-2xl relative border-[#E5093D]/30"
      >
        <button
          onClick={onClose}
          aria-label="Close demo"
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E5093D] mb-2">
          <Play className="w-4 h-4" />
          Interactive 3-Minute Demo Story
        </div>
        <h2 className="text-2xl font-bold">The Blue Water Bottle Case</h2>

        {/* Step Pills */}
        <div className="flex items-center gap-1.5 my-5">
          {STORY_STEPS.map((s, idx) => (
            <button
              key={s.title}
              onClick={() => {
                setPlaying(false);
                setStepIdx(idx);
              }}
              className={`flex-1 h-2 rounded-full transition-colors ${
                idx <= stepIdx
                  ? 'bg-[#E5093D]'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
              aria-label={`Go to step ${idx + 1}`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={stepIdx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-bold">{current.title}</span>
              <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E5093D]/15 text-[#E5093D] border border-[#E5093D]/30">
                {current.badge}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {current.detail}
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-emerald-500">
              {stepIdx === 0 && <Search className="w-4 h-4" />}
              {stepIdx === 1 && <MapPin className="w-4 h-4" />}
              {stepIdx === 2 && <Sparkles className="w-4 h-4" />}
              {stepIdx === 3 && <ShieldCheck className="w-4 h-4" />}
              {stepIdx === 4 && <QrCode className="w-4 h-4" />}
              <span>{current.signal}</span>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setStepIdx(0);
                setPlaying(true);
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Replay
            </button>
            {stepIdx < STORY_STEPS.length - 1 && (
              <button
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((s) => Math.min(STORY_STEPS.length - 1, s + 1));
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold"
              >
                Next Step &rarr;
              </button>
            )}
          </div>

          <Link
            href="/report/lost"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4" />
            Try Reporting Now
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
