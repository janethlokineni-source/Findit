'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Search,
  PackagePlus,
  Play,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Lock,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { DemoScenarioModal } from '@/components/DemoScenarioModal';

interface StatsData {
  totalItems: number;
  matchedCount: number;
  returnedCount: number;
  recoveryRate: number;
}

function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 700;
    const stepTime = 20;
    const steps = duration / stepTime;
    const inc = value / steps;
    const timer = setInterval(() => {
      start += inc;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(Math.round(start));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}

export default function HomePage() {
  const [stats, setStats] = useState<StatsData>({
    totalItems: 0,
    matchedCount: 0,
    returnedCount: 0,
    recoveryRate: 0,
  });
  const [demoOpen, setDemoOpen] = useState(false);

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-14">
      {/* Hero Section */}
      <section className="relative rounded-3xl glass-card p-8 sm:p-12 overflow-hidden shadow-2xl">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#E5093D]/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5093D]/15 border border-[#E5093D]/30 text-[#FF315C] text-xs font-bold mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Explainable Matching • Zero-Leak Detective Verification
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.08]">
            Lost it on campus?{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF315C] to-emerald-400">
              Let the Detective verify &amp; reunite it.
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            FindIt compares photos, descriptions, campus locations, and timestamps to spot matches—then quizzes claimants on hidden secret details before unlocking a safe QR handoff.
          </p>

          {/* Two-Button Primary CTA + Demo Button */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/report/lost"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-base shadow-lg shadow-[#E5093D]/20 transition-all hover:scale-[1.02]"
            >
              <Search className="w-5 h-5" />
              I Lost Something
            </Link>

            <Link
              href="/report/found"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-base shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
            >
              <PackagePlus className="w-5 h-5" />
              I Found Something
            </Link>

            <button
              onClick={() => setDemoOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl border border-[#E5093D]/40 bg-[#E5093D]/10 hover:bg-[#E5093D]/20 text-[#FF315C] font-semibold text-sm transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Run Demo Scenario
            </button>
          </div>
        </motion.div>

        {/* Live Animated Stats */}
        <div className="relative mt-10 pt-8 border-t border-slate-200/70 dark:border-slate-800 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Items Reported
            </div>
            <div className="text-3xl font-black mt-1">
              <AnimatedCounter value={stats.totalItems} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Smart Matches
            </div>
            <div className="text-3xl font-black mt-1 text-[#E5093D]">
              <AnimatedCounter value={stats.matchedCount} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Safely Returned
            </div>
            <div className="text-3xl font-black mt-1 text-emerald-500">
              <AnimatedCounter value={stats.returnedCount} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Recovery Rate
            </div>
            <div className="text-3xl font-black mt-1 text-sky-500">
              <AnimatedCounter value={stats.recoveryRate} suffix="%" />
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Value Prop */}
      <section className="grid md:grid-cols-3 gap-5">
        <div className="rounded-2xl glass-card p-6">
          <div className="w-10 h-10 rounded-xl bg-[#E5093D]/15 text-[#E5093D] flex items-center justify-center mb-4">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg">5-Signal Explainable Matching</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            TF-IDF + synonym expansion, perceptual image hashing, color/brand agreement, Haversine distance, and time plausibility—every match shows why.
          </p>
        </div>

        <div className="rounded-2xl glass-card p-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg">Anti-Fraud Detective Quiz</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Secrets are AES-256-GCM encrypted. Claimants answer 3 questions (including a decoy trap) with a 3-attempt limit and 24h lockout.
          </p>
        </div>

        <div className="rounded-2xl glass-card p-6">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center mb-4">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg">Safe Public QR Handoff</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Verified owners get a 6-digit pickup code, QR pass, CCTV-monitored campus meetup spot, and anonymous chat—no phone numbers shared.
          </p>
        </div>
      </section>

      {/* Clean Ready-to-Use Callout */}
      <section className="rounded-2xl glass-card p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-[#E5093D]/25">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E5093D]">
            <MapPin className="w-3.5 h-3.5" />
            Live Campus Evidence Board
          </div>
          <h2 className="text-2xl font-bold">
            Start Reporting or Browse Found Items
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            Submit a lost or found report in under 60 seconds. FindIt automatically scores every match across 5 explainable signals and protects your secrets until ownership is verified.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/report/lost"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm"
          >
            <CheckCircle2 className="w-4 h-4" />
            Report Lost Item
          </Link>
          <Link
            href="/browse"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Browse All Found
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <DemoScenarioModal open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  );
}
