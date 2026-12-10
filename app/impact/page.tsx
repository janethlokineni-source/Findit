'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, MapPin, Award } from 'lucide-react';

interface StatsResponse {
  totalItems: number;
  lostCount: number;
  foundCount: number;
  matchedCount: number;
  returnedCount: number;
  recoveryRate: number;
  byCategory: Array<{ category: string; total: number; returned: number }>;
  byLocation: Array<{ location: string; total: number }>;
}

export default function ImpactPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  if (!stats) {
    return <div className="h-72 rounded-2xl glass-card animate-pulse" />;
  }

  const maxCat = Math.max(1, ...stats.byCategory.map((c) => c.total));
  const maxLoc = Math.max(1, ...stats.byLocation.map((l) => l.total));

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
          Campus Sustainability &amp; Recovery
        </span>
        <h1 className="text-3xl font-black mt-1">Campus Impact &amp; Recovery Rate</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Every returned bottle, laptop, or ID card saves students money and prevents campus e-waste.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl glass-card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold">Recovery Rate</div>
          <div className="text-4xl font-black text-emerald-500 mt-1 flex items-center gap-2">
            {stats.recoveryRate}%
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
        <div className="rounded-2xl glass-card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold">Items Returned</div>
          <div className="text-4xl font-black mt-1">{stats.returnedCount}</div>
        </div>
        <div className="rounded-2xl glass-card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold">Active Matches</div>
          <div className="text-4xl font-black text-[#E5093D] mt-1">{stats.matchedCount}</div>
        </div>
        <div className="rounded-2xl glass-card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold">Est. Value Saved</div>
          <div className="text-4xl font-black text-sky-500 mt-1 flex items-center gap-2">
            ${stats.returnedCount * 85}
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl glass-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold">
            <BarChart3 className="w-5 h-5 text-[#E5093D]" />
            Recovery &amp; Volume by Category
          </div>
          <div className="space-y-3">
            {stats.byCategory.map((c) => (
              <div key={c.category}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="capitalize font-semibold">{c.category}</span>
                  <span className="text-slate-400">
                    {c.returned} returned / {c.total} total
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(c.returned / maxCat) * 100}%` }}
                    className="h-full bg-emerald-500"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${((c.total - c.returned) / maxCat) * 100}%` }}
                    className="h-full bg-[#E5093D]/70"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl glass-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold">
            <MapPin className="w-5 h-5 text-emerald-500" />
            Campus Hotspots
          </div>
          <div className="space-y-3">
            {stats.byLocation.map((l) => (
              <div key={l.location}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold">{l.location}</span>
                  <span className="font-mono text-slate-400">{l.total} cases</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(l.total / maxLoc) * 100}%` }}
                    className="h-full bg-sky-500 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
