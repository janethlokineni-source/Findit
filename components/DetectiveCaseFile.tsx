'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import {
  ShieldCheck,
  Lock,
  AlertTriangle,
  CheckCircle2,
  QrCode,
  Send,
  Calendar,
  MapPin,
  Sparkles,
  FileSearch,
} from 'lucide-react';
import { CAMPUS_SPOTS } from '@/lib/constants';

export interface ClaimData {
  id: string;
  caseNumber: string;
  foundItemId: string;
  lostItemId?: string | null;
  questions: Array<{ id: string; prompt: string }>;
  trustScore: number;
  verdict: 'pending' | 'verified' | 'manual_review' | 'rejected';
  attempts: number;
  lockedUntil?: string | null;
  pickupCode?: string;
  qrPayload?: string;
  meetupSpot?: string;
  meetupTime?: string;
}

interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: string;
  body: string;
  createdAt: string;
}

const TIMELINE_STEPS = [
  { key: 'reported', label: 'Reported' },
  { key: 'matched', label: 'Matched' },
  { key: 'verified', label: 'Verified' },
  { key: 'meetup_scheduled', label: 'Meetup Scheduled' },
  { key: 'returned', label: 'Returned' },
];

export function DetectiveCaseFile({
  claim: initialClaim,
  itemStatus: initialStatus,
  onStatusChange,
}: {
  claim: ClaimData;
  itemStatus: string;
  onStatusChange?: (newStatus: string) => void;
}) {
  const [claim, setClaim] = useState<ClaimData>(initialClaim);
  const [itemStatus, setItemStatus] = useState(initialStatus);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Handoff state
  const safeSpots = CAMPUS_SPOTS.filter((s) => s.isSafeHandoff);
  const [meetupSpot, setMeetupSpot] = useState(
    initialClaim.meetupSpot || safeSpots[0]?.name || 'Main Library'
  );
  const [meetupTime, setMeetupTime] = useState(
    initialClaim.meetupTime || 'Today, 4:00 PM - 4:30 PM'
  );
  const [handoffBusy, setHandoffBusy] = useState(false);

  // Anonymous chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');

  useEffect(() => {
    setClaim(initialClaim);
  }, [initialClaim]);

  useEffect(() => {
    if (claim.verdict === 'verified' && claim.qrPayload) {
      QRCode.toDataURL(claim.qrPayload, {
        width: 180,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
      })
        .then(setQrDataUrl)
        .catch(() => {});
    }
  }, [claim.verdict, claim.qrPayload]);

  useEffect(() => {
    if (claim.verdict === 'verified') {
      fetch(`/api/claims/${claim.id}/messages`)
        .then((r) => r.json())
        .then((d) => setMessages(d.messages || []))
        .catch(() => {});
    }
  }, [claim.id, claim.verdict]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`/api/claims/${claim.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Verification failed');
        if (data.lockedUntil) {
          setClaim((prev) => ({ ...prev, lockedUntil: data.lockedUntil }));
        }
        return;
      }

      setClaim((prev) => ({
        ...prev,
        trustScore: data.trustScore,
        verdict: data.verdict,
        attempts: data.attempts,
        lockedUntil: data.lockedUntil,
        pickupCode: data.pickupCode,
        qrPayload: data.qrPayload,
      }));

      if (data.verdict === 'verified') {
        setItemStatus('verified');
        onStatusChange?.('verified');
      }
    } catch {
      setError('Network error while verifying');
    } finally {
      setSubmitting(false);
    }
  };

  const handleScheduleMeetup = async () => {
    setHandoffBusy(true);
    try {
      const res = await fetch(`/api/claims/${claim.id}/handoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'schedule', meetupSpot, meetupTime }),
      });
      if (res.ok) {
        setClaim((prev) => ({ ...prev, meetupSpot, meetupTime }));
        setItemStatus('meetup_scheduled');
        onStatusChange?.('meetup_scheduled');
      }
    } finally {
      setHandoffBusy(false);
    }
  };

  const handleMarkReturned = async () => {
    setHandoffBusy(true);
    try {
      const res = await fetch(`/api/claims/${claim.id}/handoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_returned' }),
      });
      if (res.ok) {
        setItemStatus('returned');
        onStatusChange?.('returned');
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.65 },
        });
      }
    } finally {
      setHandoffBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const res = await fetch(`/api/claims/${claim.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: chatText }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      setChatText('');
    }
  };

  const isLocked =
    claim.lockedUntil && new Date(claim.lockedUntil).getTime() > Date.now();
  const activeStepIndex = Math.max(
    0,
    TIMELINE_STEPS.findIndex((s) => s.key === itemStatus)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl glass-card p-6 shadow-2xl border-[#E5093D]/30 relative overflow-hidden"
    >
      {/* Header: Detective Case File */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#E5093D]/15 border border-[#E5093D]/40 flex items-center justify-center text-[#E5093D]">
            <FileSearch className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold tracking-wider text-[#FF315C]">
                DETECTIVE CASE FILE • {claim.caseNumber}
              </span>
            </div>
            <h2 className="text-xl font-bold mt-0.5">Ownership Verification &amp; Safe Handoff</h2>
          </div>
        </div>

        <AnimatePresence>
          {claim.verdict === 'verified' && (
            <motion.div
              initial={{ scale: 2, rotate: -18, opacity: 0 }}
              animate={{ scale: 1, rotate: -6, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className="px-4 py-1.5 rounded-lg border-2 border-emerald-500 text-emerald-500 font-black tracking-widest text-sm uppercase bg-emerald-500/10 shadow-md"
            >
              VERIFIED OWNER
            </motion.div>
          )}
          {claim.verdict === 'manual_review' && (
            <span className="px-3 py-1 rounded-full bg-[#E5093D]/15 text-[#E5093D] border border-[#E5093D]/30 text-xs font-bold">
              NEEDS MANUAL REVIEW ({claim.trustScore}%)
            </span>
          )}
          {claim.verdict === 'rejected' && (
            <span className="px-3 py-1 rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30 text-xs font-bold">
              VERIFICATION FAILED ({claim.trustScore}%)
            </span>
          )}
        </AnimatePresence>
      </div>

      {/* 5-step Status Timeline */}
      <div className="py-5 border-b border-slate-200/70 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
          {TIMELINE_STEPS.map((step, idx) => {
            const done = idx <= activeStepIndex;
            return (
              <div key={step.key} className="flex items-center gap-2 min-w-fit">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    done
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {done ? '✓' : idx + 1}
                </div>
                <span
                  className={`text-xs font-semibold ${
                    done
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {step.label}
                </span>
                {idx < TIMELINE_STEPS.length - 1 && (
                  <div
                    className={`w-6 sm:w-12 h-0.5 ${
                      idx < activeStepIndex
                        ? 'bg-emerald-500'
                        : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Verification Questions Form (shown until verified) */}
      {claim.verdict !== 'verified' && (
        <div className="mt-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Answer these 3 detective questions. Correct answers are never revealed publicly.
            </p>
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              Attempts: {claim.attempts}/3
            </span>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {claim.verdict === 'manual_review' && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#E5093D]/10 border border-[#E5093D]/30 text-[#FF315C] text-xs">
              <strong>Trust Score: {claim.trustScore}%</strong> — Borderline match. Sent to Campus Security Desk for manual review, or you can refine your answers if attempts remain.
            </div>
          )}

          {isLocked ? (
            <div className="p-5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-center">
              <Lock className="w-8 h-8 text-rose-500 mx-auto mb-2" />
              <h3 className="font-bold text-sm text-rose-500">
                Anti-Fraud Lockout Active (24h)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                3 failed verification attempts detected. Contact Campus Security Desk with your Student ID if this is an error.
              </p>
            </div>
          ) : (
            <form onSubmit={handleVerifySubmit} className="space-y-4">
              {claim.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800"
                >
                  <label className="block text-sm font-semibold mb-2">
                    <span className="text-[#E5093D] mr-1.5">Q{idx + 1}.</span>
                    {q.prompt}
                  </label>
                  <input
                    type="text"
                    required
                    value={answers[q.id] || ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Type your honest answer..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5093D]"
                  />
                </div>
              ))}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 disabled:opacity-50 text-white font-bold text-sm transition-colors shadow-lg"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting ? 'Analyzing Evidence...' : 'Submit Verification Answers'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Safe Return Handoff (shown when verified) */}
      {claim.verdict === 'verified' && (
        <div className="mt-6 grid lg:grid-cols-2 gap-6">
          {/* Left: Pickup Code, QR & Meetup Scheduler */}
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  6-Digit Pickup Code
                </div>
                <div className="text-3xl font-mono font-black tracking-widest mt-1">
                  {claim.pickupCode}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Trust Score: <strong>{claim.trustScore}%</strong> • Show QR or code at handoff
                </p>
              </div>
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Pickup QR Code"
                  className="w-24 h-24 rounded-xl bg-white p-1.5 border border-emerald-500/30 shrink-0"
                />
              ) : (
                <QrCode className="w-16 h-16 text-emerald-500" />
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <MapPin className="w-4 h-4 text-[#E5093D]" />
                Safe Public Meetup Spot
              </div>
              <select
                value={meetupSpot}
                onChange={(e) => setMeetupSpot(e.target.value)}
                disabled={itemStatus === 'returned'}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm"
              >
                {safeSpots.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} — {s.description}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2 text-sm font-bold pt-1">
                <Calendar className="w-4 h-4 text-[#E5093D]" />
                Time Slot
              </div>
              <input
                type="text"
                value={meetupTime}
                onChange={(e) => setMeetupTime(e.target.value)}
                disabled={itemStatus === 'returned'}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm"
              />

              <div className="flex flex-wrap gap-2 pt-2">
                {itemStatus !== 'returned' && (
                  <>
                    <button
                      onClick={handleScheduleMeetup}
                      disabled={handoffBusy}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-semibold text-xs transition-colors"
                    >
                      Confirm Safe Meetup
                    </button>
                    <button
                      onClick={handleMarkReturned}
                      disabled={handoffBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark as Returned
                    </button>
                  </>
                )}
                {itemStatus === 'returned' && (
                  <div className="w-full p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Case Closed! Item safely returned to owner.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Anonymous In-App Chat */}
          <div className="flex flex-col rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 h-80">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Anonymous Handoff Chat
              </span>
              <span className="text-[11px] text-emerald-500 font-medium">
                No phone numbers shared
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {messages.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Coordinate your handoff safely here without sharing personal contact info.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[#FF315C]">
                        {m.senderName}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200">{m.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendMessage} className="mt-2 flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Message finder or security desk..."
                className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-semibold text-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
