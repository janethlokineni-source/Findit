'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Search, ShieldCheck, Lock, MapPin, PackageCheck, Sparkles } from 'lucide-react';

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center py-6">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Left Branding Panel (Desktop only) */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
          className="hidden lg:flex flex-col justify-between rounded-3xl glass-card p-10 min-h-[540px] relative overflow-hidden"
        >
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#E5093D]/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#FF315C]/15 blur-3xl pointer-events-none" />

          <div>
            <div className="inline-flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#E5093D] to-[#FF315C] shadow-[0_0_20px_rgba(229,9,61,0.45)] flex items-center justify-center text-white">
                <Search className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black tracking-tight">FindIt</span>
                <span className="ml-2 text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#E5093D]/15 text-[#FF315C] border border-[#FF315C]/35">
                  Detective
                </span>
              </div>
            </div>

            <h1 className="text-4xl font-black tracking-tight mt-8 leading-tight">
              Lost it?{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E5093D] to-[#FF315C]">
                Let&apos;s find it.
              </span>
            </h1>
            <p className="text-sm text-[#A99AA2] mt-3 leading-relaxed">
              Campus lost-and-found intelligence powered by 5-signal explainable matching, encrypted secret clues, and safe QR handoffs.
            </p>
          </div>

          {/* Floating Detective Visual */}
          <div className="my-6 relative h-36 flex items-center justify-center">
            <motion.div
              animate={{ y: [0, -8, 0], rotate: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-3xl bg-[#210E18] border border-[#FF315C]/40 flex items-center justify-center text-[#FF315C] shadow-[0_0_28px_rgba(229,9,61,0.3)]"
            >
              <Search className="w-10 h-10" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
              className="absolute left-8 top-3 p-2.5 rounded-xl bg-[#210E18] border border-[#FF315C]/25 text-[#20C997]"
            >
              <ShieldCheck className="w-5 h-5" />
            </motion.div>
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut', delay: 0.4 }}
              className="absolute right-10 top-4 p-2.5 rounded-xl bg-[#210E18] border border-[#FF315C]/25 text-[#FF315C]"
            >
              <MapPin className="w-5 h-5" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ repeat: Infinity, duration: 3.8, ease: 'easeInOut', delay: 0.8 }}
              className="absolute right-14 bottom-2 p-2.5 rounded-xl bg-[#210E18] border border-[#FF315C]/25 text-[#FF315C]"
            >
              <PackageCheck className="w-5 h-5" />
            </motion.div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#A99AA2] pt-4 border-t border-[rgba(255,45,90,0.18)]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#FF315C]" />
              bcrypt + httpOnly JWT
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#20C997]" />
              Zero-Leak Verification
            </span>
          </div>
        </motion.div>

        {/* Right Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md mx-auto rounded-3xl glass-card p-6 sm:p-8 shadow-2xl"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}
