'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Search,
  Bell,
  LayoutDashboard,
  Compass,
  BarChart3,
  Activity,
  FileText,
  Clock,
  Users,
  Settings,
  ChevronLeft,
  Menu,
  LogOut,
  Plus,
  ChevronDown,
  MapPin,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';

interface StatsData {
  totalItems: number;
  lostCount: number;
  foundCount: number;
  matchedCount: number;
  returnedCount: number;
  recoveryRate: number;
}

interface RecentItem {
  id: string;
  caseNumber: string;
  type: 'lost' | 'found';
  title: string;
  locationName: string;
  status: string;
  createdAt: string;
}

function Sparkline({ values, color = '#E5093D' }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values);
  const pts = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 76;
      const y = 26 - (v / max) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width="78" height="28" viewBox="0 0 78 28">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, signOut } = useAuth();

  const [stats, setStats] = useState<StatsData | null>(null);
  const [items, setItems] = useState<RecentItem[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chartRange, setChartRange] = useState<'7D' | '30D'>('7D');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setStats(d))
      .catch(() => {});

    fetch('/api/items')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems(d.items || []))
      .catch(() => {});
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#080608] p-6 space-y-6">
        <div className="h-16 rounded-2xl bg-[#180D13] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-[#180D13] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const total = stats?.totalItems ?? 0;
  const matched = stats?.matchedCount ?? 0;
  const returned = stats?.returnedCount ?? 0;
  const rate = stats?.recoveryRate ?? 0;
  const lostCount = stats?.lostCount ?? 0;
  const foundCount = stats?.foundCount ?? 0;
  const activeCount = Math.max(0, total - returned);

  const labels = chartRange === '7D' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['W1', 'W2', 'W3', 'W4'];
  const barVals = labels.map((_, idx) => items.filter((__, i) => i % labels.length === idx).length);
  const maxBar = Math.max(1, ...barVals);

  const circ = 2 * Math.PI * 42;
  const retPct = total ? returned / total : 0;
  const matchPct = total ? Math.min(1 - retPct, matched / total) : 0;

  const sidebarItems = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, active: true },
    { label: 'Overview', href: '/browse', icon: Compass },
    { label: 'Analytics', href: '/impact', icon: BarChart3 },
    { label: 'Monitoring', href: '/my-cases', icon: Activity },
    { label: 'Reports', href: '/report/lost', icon: FileText },
    { label: 'Activity', href: '/my-cases', icon: Clock },
    ...(user?.role === 'admin' ? [{ label: 'Team Management', href: '/admin', icon: Users }] : []),
    { label: 'Settings', href: '/about', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-[#080608] text-white">
      {/* Fixed Collapsible Sidebar */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 bg-[#10090D] border-r border-[rgba(255,45,90,0.20)] flex flex-col p-3.5 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[rgba(255,45,90,0.12)]">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E5093D] to-[#FF315C] shadow-[0_0_18px_rgba(229,9,61,0.45)] flex items-center justify-center shrink-0">
              <Search className="w-4 h-4 text-white" />
            </div>
            {!collapsed && <span className="font-extrabold text-lg tracking-tight">FindIt</span>}
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Collapse sidebar"
            className="hidden lg:grid w-7 h-7 rounded-lg bg-[#210E18] border border-[rgba(255,45,90,0.20)] place-items-center text-[#A99AA2] hover:text-white"
          >
            <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Sidebar Navigation">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  item.active
                    ? 'bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white shadow-[0_4px_18px_rgba(229,9,61,0.38)]'
                    : 'text-[#A99AA2] hover:bg-[#210E18] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="pt-3 border-t border-[rgba(255,45,90,0.12)] text-[11px] text-[#A99AA2]">
            Zero-Leak Privacy • AES-256
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:ml-[76px]' : 'lg:ml-[252px]'
        }`}
      >
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-[68px] bg-[#10090D]/85 backdrop-blur-md border-b border-[rgba(255,45,90,0.20)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
              className="lg:hidden w-9 h-9 rounded-lg bg-[#210E18] border border-[rgba(255,45,90,0.20)] grid place-items-center"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                Welcome back, {user?.name || 'Detective'}
              </div>
              <div className="text-[11px] text-[#A99AA2] truncate">
                Campus Lost &amp; Found Intelligence
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) router.push(`/browse?q=${encodeURIComponent(searchQuery.trim())}`);
              }}
              className="hidden md:block relative w-60"
            >
              <Search className="w-3.5 h-3.5 text-[#A99AA2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cases, locations..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] text-xs text-white placeholder-[#A99AA2] focus:outline-none focus:border-[#FF315C]"
              />
            </form>

            <Link
              href="/my-cases"
              aria-label="Notifications"
              className="w-9 h-9 rounded-xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] grid place-items-center text-[#A99AA2] hover:text-white relative"
            >
              <Bell className="w-4 h-4" />
              {matched > 0 && (
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#FF315C]" />
              )}
            </Link>

            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#180D13] border border-[rgba(255,45,90,0.22)] text-xs font-semibold"
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#E5093D] to-[#FF315C] grid place-items-center font-bold">
                  {(user?.name || 'D').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline">{user?.name || 'Account'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#A99AA2]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.22)] shadow-2xl p-2 z-50 space-y-1">
                  <div className="px-3 py-1.5 text-[11px] text-[#A99AA2] border-b border-[rgba(255,45,90,0.15)]">
                    Role: <strong className="uppercase text-[#FF315C]">{user?.role || 'student'}</strong>
                  </div>
                  <Link
                    href="/my-cases"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs font-medium hover:bg-[#210E18]"
                  >
                    My Cases
                  </Link>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      signOut();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#FF365B] hover:bg-[#FF365B]/10 inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Log out
                  </button>
                </div>
              )}
            </div>

            <Link
              href="/report/lost"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white font-bold text-xs shadow-[0_4px_16px_rgba(229,9,61,0.38)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Report Item</span>
            </Link>
          </div>
        </header>

        {/* Dashboard Body */}
        <main className="p-4 sm:p-6 max-w-[1360px] w-full mx-auto space-y-5">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Command Dashboard</h1>
              <p className="text-xs text-[#A99AA2] mt-0.5">
                Real-time lost &amp; found intelligence, verification status, and recovery metrics.
              </p>
            </div>
            <div className="flex gap-2.5">
              <Link
                href="/report/lost"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white font-bold text-xs shadow-[0_4px_16px_rgba(229,9,61,0.35)]"
              >
                I lost something
              </Link>
              <Link
                href="/report/found"
                className="px-4 py-2 rounded-xl bg-[#210E18] border border-[rgba(255,45,90,0.28)] text-white font-bold text-xs hover:border-[#FF315C]"
              >
                I found something
              </Link>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <motion.div
              whileHover={{ y: -2 }}
              className="rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5 relative overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs text-[#A99AA2] font-semibold">
                <span>Items Reported</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5093D]/15 text-[#FF315C] border border-[#FF315C]/30">
                  LIVE
                </span>
              </div>
              <div className="text-3xl font-black mt-2">{total}</div>
              <div className="flex items-end justify-between mt-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#210E18] text-[#FF315C] font-semibold">
                  {lostCount} Lost / {foundCount} Found
                </span>
                <Sparkline values={[0, Math.max(0, total - 2), Math.max(0, total - 1), total]} />
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -2 }}
              className="rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5 relative overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs text-[#A99AA2] font-semibold">
                <span>Smart Matches</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF315C]/15 text-[#FF315C] border border-[#FF315C]/30">
                  ENGINE
                </span>
              </div>
              <div className="text-3xl font-black mt-2 text-[#FF315C]">{matched}</div>
              <div className="flex items-end justify-between mt-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#20C997]/15 text-[#20C997] font-semibold">
                  5-Signal Score
                </span>
                <Sparkline values={[0, Math.max(0, matched - 1), matched]} color="#FF315C" />
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -2 }}
              className="rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5 relative overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs text-[#A99AA2] font-semibold">
                <span>Safely Returned</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#20C997]/15 text-[#20C997] border border-[#20C997]/30">
                  CLOSED
                </span>
              </div>
              <div className="text-3xl font-black mt-2 text-[#20C997]">{returned}</div>
              <div className="flex items-end justify-between mt-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#20C997]/15 text-[#20C997] font-semibold">
                  Verified Handoff
                </span>
                <Sparkline values={[0, returned]} color="#20C997" />
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -2 }}
              className="rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5 relative overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs text-[#A99AA2] font-semibold">
                <span>Recovery Rate</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5093D]/15 text-[#FF315C] border border-[#FF315C]/30">
                  KPI
                </span>
              </div>
              <div className="text-3xl font-black mt-2">{rate}%</div>
              <div className="flex items-end justify-between mt-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#20C997]/15 text-[#20C997] font-semibold">
                  {activeCount} Active Cases
                </span>
                <Sparkline values={[0, Math.round(rate / 2), rate]} color="#20C997" />
              </div>
            </motion.div>
          </div>

          {/* Analytics Bar Chart + Performance Donut */}
          <div className="grid lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-base">Report &amp; Recovery Trends</h2>
                  <p className="text-xs text-[#A99AA2]">Interactive case volume breakdown</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setChartRange('7D')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      chartRange === '7D'
                        ? 'bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white'
                        : 'bg-[#210E18] text-[#A99AA2]'
                    }`}
                  >
                    7D
                  </button>
                  <button
                    onClick={() => setChartRange('30D')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      chartRange === '30D'
                        ? 'bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white'
                        : 'bg-[#210E18] text-[#A99AA2]'
                    }`}
                  >
                    30D
                  </button>
                </div>
              </div>

              <div className="h-52 flex items-end gap-3 pt-6">
                {barVals.map((v, idx) => {
                  const hPct = total === 0 ? 8 : Math.max(12, Math.round((v / maxBar) * 100));
                  return (
                    <div key={labels[idx]} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-1 text-[10px] font-bold px-2 py-0.5 rounded bg-[#210E18] border border-[rgba(255,45,90,0.25)] whitespace-nowrap">
                        {labels[idx]}: {v}
                      </span>
                      <div
                        className="w-full max-w-[34px] rounded-t-md bg-gradient-to-b from-[#FF315C] to-[#E5093D] shadow-[0_0_14px_rgba(229,9,61,0.3)] transition-all duration-300"
                        style={{ height: `${hPct}%`, opacity: total === 0 ? 0.3 : 1 }}
                      />
                      <span className="text-[11px] text-[#A99AA2] mt-2">{labels[idx]}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5">
              <h2 className="font-bold text-base">Performance Overview</h2>
              <p className="text-xs text-[#A99AA2] mb-4">Case lifecycle distribution</p>

              <div className="flex items-center gap-5">
                <svg width="112" height="112" viewBox="0 0 112 112" className="shrink-0">
                  <circle cx="56" cy="56" r="42" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="12" />
                  <circle
                    cx="56"
                    cy="56"
                    r="42"
                    fill="none"
                    stroke="#20C997"
                    strokeWidth="12"
                    strokeDasharray={`${(retPct * circ).toFixed(1)} ${circ.toFixed(1)}`}
                    transform="rotate(-90 56 56)"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r="42"
                    fill="none"
                    stroke="#E5093D"
                    strokeWidth="12"
                    strokeDasharray={`${(matchPct * circ).toFixed(1)} ${circ.toFixed(1)}`}
                    strokeDashoffset={`${(-retPct * circ).toFixed(1)}`}
                    transform="rotate(-90 56 56)"
                  />
                  <text x="56" y="61" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">
                    {rate}%
                  </text>
                </svg>

                <div className="flex-1 space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span><span className="text-[#20C997]">●</span> Returned</span>
                    <strong>{returned}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span><span className="text-[#E5093D]">●</span> Matched</span>
                    <strong>{matched}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span><span className="text-[#A99AA2]">●</span> Open</span>
                    <strong>{activeCount}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity + Evidence Board */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-base">Recent Activity</h2>
                <Link href="/my-cases" className="text-xs font-semibold text-[#FF315C] hover:underline">
                  View All
                </Link>
              </div>
              {items.length === 0 ? (
                <p className="text-xs text-[#A99AA2] py-6 text-center">
                  No cases yet. Report a lost or found item to begin.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {items.slice(0, 5).map((item) => (
                    <Link
                      key={item.id}
                      href={`/items/${item.id}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#210E18] border border-[rgba(255,45,90,0.14)] hover:border-[#FF315C]/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.title}</div>
                        <div className="text-[11px] text-[#A99AA2] flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-[#FF315C]" />
                          {item.locationName} • {item.caseNumber}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                          item.status === 'returned'
                            ? 'bg-[#20C997]/15 text-[#20C997]'
                            : 'bg-[#E5093D]/15 text-[#FF315C]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#180D13] border border-[rgba(255,45,90,0.20)] p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-bold text-base">Active Evidence Board</h2>
                <p className="text-xs text-[#A99AA2] mt-1 leading-relaxed">
                  Secret clues are AES-256-GCM encrypted and hidden from public listings. Only verified owners unlock QR pickup codes.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 mt-6">
                <Link
                  href="/browse"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white font-bold text-xs"
                >
                  Browse Found Items
                </Link>
                <Link
                  href="/my-cases"
                  className="px-4 py-2 rounded-xl bg-[#210E18] border border-[rgba(255,45,90,0.25)] text-white font-bold text-xs"
                >
                  Monitor My Cases
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
