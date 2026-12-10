import { Lock, ShieldAlert, EyeOff, Cpu, MapPin, CheckCircle2 } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#E5093D]">
          Privacy-First Architecture
        </span>
        <h1 className="text-3xl sm:text-4xl font-black mt-1">
          How FindIt Protects Owners &amp; Stops Impostors
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
          Traditional lost-and-found boards leak too much information—allowing anyone to claim someone else&apos;s laptop or water bottle. FindIt flips the model.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="rounded-2xl glass-card p-6 space-y-2">
          <Lock className="w-6 h-6 text-[#E5093D]" />
          <h2 className="font-bold text-lg">AES-256-GCM Secret Encryption</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Owner secret details and finder hidden clues are encrypted at rest in SQLite and never included in public API responses or HTML.
          </p>
        </div>

        <div className="rounded-2xl glass-card p-6 space-y-2">
          <EyeOff className="w-6 h-6 text-emerald-500" />
          <h2 className="font-bold text-lg">Client-Side EXIF GPS Stripping</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Uploaded photos are resized to &le; 800px (~100KB) via HTML5 Canvas before upload, stripping camera EXIF &amp; GPS metadata automatically.
          </p>
        </div>

        <div className="rounded-2xl glass-card p-6 space-y-2">
          <ShieldAlert className="w-6 h-6 text-rose-500" />
          <h2 className="font-bold text-lg">Decoy Trap &amp; 24h Lockout</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Every Detective Quiz includes 1 decoy trick question to catch guessers, plus strict 3-attempt limits with a 24-hour anti-fraud lockout.
          </p>
        </div>

        <div className="rounded-2xl glass-card p-6 space-y-2">
          <Cpu className="w-6 h-6 text-sky-500" />
          <h2 className="font-bold text-lg">Zero-Bloat Explainable Engine</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Runs 100% locally with zero paid APIs or heavy ML weights: TF-IDF + synonyms (30%), dHash + color histogram (25%), attributes (15%), Haversine geo (15%), and time plausibility (15%).
          </p>
        </div>
      </div>

      <div className="rounded-2xl glass-card p-6 space-y-3">
        <div className="flex items-center gap-2 font-bold">
          <MapPin className="w-5 h-5 text-[#E5093D]" />
          Safe Campus Handoff Protocol
        </div>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            Meetups are restricted to well-lit, CCTV-monitored public campus hubs (Library Desk, Security Office, Student Union).
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            In-app anonymous chat prevents personal phone numbers from being exposed.
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            Both parties confirm handoff using a unique 6-digit pickup code &amp; QR pass.
          </li>
        </ul>
      </div>
    </div>
  );
}
