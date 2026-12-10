'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Search,
  MapPin,
  LayoutGrid,
  Map as MapIcon,
  Clock,
  ShieldAlert,
  PackageSearch,
} from 'lucide-react';
import { ITEM_CATEGORIES } from '@/lib/constants';

const CampusMap = dynamic(() => import('@/components/CampusMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
  ),
});

interface BrowseItem {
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
  lat: number;
  lng: number;
  currentHolder: string;
  hasHiddenDetail: boolean;
  status: string;
}

export default function BrowsePage() {
  const [items, setItems] = useState<BrowseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [view, setView] = useState<'grid' | 'map'>('grid');

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type: 'found' });
      if (category !== 'all') params.set('category', category);
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch(`/api/items?${params.toString()}`);
      const data = await res.json();
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  }, [category, q]);

  useEffect(() => {
    const t = setTimeout(fetchItems, 200);
    return () => clearTimeout(t);
  }, [fetchItems]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
            Public Evidence Board
          </span>
          <h1 className="text-3xl font-black mt-1">Browse Found Items</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Secret &amp; hidden identifying details are redacted from public listings to prevent false claims.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 self-start">
          <button
            onClick={() => setView('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              view === 'grid'
                ? 'bg-[#E5093D] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grid
          </button>
          <button
            onClick={() => setView('map')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              view === 'map'
                ? 'bg-[#E5093D] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            Map
          </button>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="rounded-2xl glass-card p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search found items"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by keyword, brand, color, or campus location (e.g. HydroFlask, Library)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategory('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              category === 'all'
                ? 'bg-[#E5093D] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            All Categories
          </button>
          {ITEM_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition-colors ${
                category === c
                  ? 'bg-[#E5093D] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-64 rounded-2xl glass-card animate-pulse bg-slate-200/40 dark:bg-slate-800/40"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl glass-card p-12 text-center space-y-3">
          <PackageSearch className="w-12 h-12 text-[#E5093D] mx-auto opacity-80" />
          <h3 className="text-lg font-bold">No matching found items</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Try clearing filters or submit a Lost Report so FindIt automatically alerts you if someone turns it in.
          </p>
          <Link
            href="/report/lost"
            className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-[#E5093D] text-white font-bold text-sm"
          >
            Report Lost Item
          </Link>
        </div>
      ) : view === 'map' ? (
        <CampusMap
          mode="browse"
          heightClass="h-[500px]"
          markers={items.map((i) => ({
            id: i.id,
            title: i.title,
            locationName: i.locationName,
            lat: i.lat,
            lng: i.lng,
            type: i.type,
            category: i.category,
          }))}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/items/${item.id}`}
              className="group rounded-2xl glass-card p-4 hover:border-[#E5093D]/50 transition-all hover:-translate-y-0.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  {item.photoData && (
                    <img
                      src={item.photoData}
                      alt={item.title}
                      loading="lazy"
                      className="w-20 h-20 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800">
                        {item.caseNumber}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          item.status === 'returned'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : item.status === 'matched'
                            ? 'bg-[#E5093D]/15 text-[#E5093D]'
                            : 'bg-sky-500/15 text-sky-500'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="font-bold text-base mt-1.5 group-hover:text-[#E5093D] transition-colors truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {item.category}
                      {item.brand ? ` • ${item.brand}` : ''}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 line-clamp-2">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E5093D]" />
                  {item.locationName}
                </span>
                {item.hasHiddenDetail ? (
                  <span className="inline-flex items-center gap-1 text-[#FF315C] font-medium">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Quiz Protected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(item.eventTime).toLocaleDateString()}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
