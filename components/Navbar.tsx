'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  ChevronDown,
  User,
} from 'lucide-react';
import { useAuth } from './AuthContext';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export function Navbar() {
  const pathname = usePathname();
  const { user, dark, toggleDark, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    fetch('/api/notifications')
      .then((r) => (r.ok ? r.json() : { notifications: [], unreadCount: 0 }))
      .then((d) => {
        setNotifications(d.notifications || []);
        setUnreadCount(d.unreadCount || 0);
      })
      .catch(() => {});
  }, [user, pathname]);

  const markAllRead = async () => {
    await fetch('/api/notifications', { method: 'PATCH' });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const navLinks = user
    ? [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/report/lost', label: 'Report' },
        { href: '/browse', label: 'Browse' },
        { href: '/my-cases', label: 'My Cases' },
        ...(user.role === 'admin' ? [{ href: '/admin', label: 'Security Desk' }] : []),
      ]
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(255,45,90,0.20)] bg-white/85 dark:bg-[#10090D]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href={user ? '/dashboard' : '/login'} className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E5093D] to-[#FF315C] shadow-[0_0_16px_rgba(229,9,61,0.45)] flex items-center justify-center text-white group-hover:scale-105 transition-transform">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight">FindIt</span>
            <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E5093D]/15 text-[#FF315C] border border-[#FF315C]/30">
              Detective
            </span>
          </div>
        </Link>

        {user && (
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {navLinks.map((l) => {
              const active = pathname === l.href || (l.href === '/report/lost' && pathname.startsWith('/report'));
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white shadow-[0_4px_16px_rgba(229,9,61,0.38)]'
                      : 'text-slate-600 dark:text-[#A99AA2] hover:bg-[#210E18] hover:text-white'
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={toggleDark}
            aria-label="Toggle dark mode"
            className="p-2 rounded-xl text-slate-600 dark:text-[#A99AA2] hover:bg-[#210E18] hover:text-white transition-colors"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <>
              <div className="relative">
                <button
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    if (!notifOpen && unreadCount > 0) markAllRead();
                  }}
                  aria-label="Notifications"
                  className="relative p-2 rounded-xl text-slate-600 dark:text-[#A99AA2] hover:bg-[#210E18] hover:text-white transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF315C] animate-pulse" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl glass-card shadow-2xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[rgba(255,45,90,0.18)]">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#A99AA2]">
                        Case Alerts
                      </span>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#A99AA2] hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#A99AA2] py-4 text-center">
                        No alerts yet. Matches appear here automatically.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={n.link || '/my-cases'}
                            onClick={() => setNotifOpen(false)}
                            className="block p-2.5 rounded-xl bg-[#210E18] hover:border-[#FF315C]/50 border border-[rgba(255,45,90,0.18)] transition-colors"
                          >
                            <div className="text-xs font-semibold text-[#FF315C]">
                              {n.title}
                            </div>
                            <div className="text-xs text-[#A99AA2] mt-0.5">
                              {n.message}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-label="Account menu"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#210E18] border border-[rgba(255,45,90,0.25)] text-xs font-semibold text-white"
                >
                  <User className="w-3.5 h-3.5 text-[#FF315C]" />
                  <span>{user.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#A99AA2]" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl glass-card shadow-2xl p-2 z-50 space-y-1">
                    <div className="px-3 py-1.5 text-[11px] text-[#A99AA2] border-b border-[rgba(255,45,90,0.18)]">
                      Role: <strong className="uppercase text-[#FF315C]">{user.role}</strong>
                    </div>
                    <Link
                      href="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium hover:bg-[#210E18]"
                    >
                      Dashboard
                    </Link>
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

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
                className="md:hidden p-2 rounded-lg text-[#A99AA2]"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#A99AA2] hover:text-white hover:bg-[#210E18]"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] text-white font-semibold text-xs shadow-[0_4px_14px_rgba(229,9,61,0.35)]"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>

      {user && mobileOpen && (
        <div className="md:hidden border-t border-[rgba(255,45,90,0.20)] px-4 py-3 space-y-1 bg-[#10090D]">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-white hover:bg-[#210E18]"
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
