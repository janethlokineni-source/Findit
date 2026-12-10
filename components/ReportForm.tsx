'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Upload,
  Camera,
  MapPin,
  Lock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  ITEM_CATEGORIES,
  CAMPUS_SPOTS,
  COMMON_COLORS,
  HOLDER_OPTIONS,
} from '@/lib/constants';
import { processImageClient } from '@/lib/image-client';

const CampusMap = dynamic(() => import('./CampusMap'), {
  ssr: false,
  loading: () => (
    <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
  ),
});

export function ReportForm({ type }: { type: 'lost' | 'found' }) {
  const router = useRouter();
  const isLost = type === 'lost';
  const [step, setStep] = useState(1);

  // Step 1: Basics
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('bottle');
  const [brand, setBrand] = useState('');
  const [colors, setColors] = useState<string[]>(['blue']);
  const [description, setDescription] = useState('');

  // Step 2: Photo
  const [photoData, setPhotoData] = useState('');
  const [imageHash, setImageHash] = useState('');
  const [colorHist, setColorHist] = useState<number[]>([]);
  const [photoMeta, setPhotoMeta] = useState<{ orig: number; comp: number } | null>(
    null
  );
  const [processingImg, setProcessingImg] = useState(false);

  // Step 3: When & Where
  const defaultSpot = CAMPUS_SPOTS[0];
  const [eventTime, setEventTime] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });
  const [locationName, setLocationName] = useState(defaultSpot.name);
  const [lat, setLat] = useState(defaultSpot.lat);
  const [lng, setLng] = useState(defaultSpot.lng);

  // Step 4: Secrets / Custody
  const [secret1, setSecret1] = useState('');
  const [secret2, setSecret2] = useState('');
  const [secret3, setSecret3] = useState('');
  const [currentHolder, setCurrentHolder] = useState('library_counter');
  const [hiddenDetail, setHiddenDetail] = useState('');
  const [contactMethod, setContactMethod] = useState('in-app');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const toggleColor = (c: string) => {
    setColors((prev) =>
      prev.includes(c)
        ? prev.length > 1
          ? prev.filter((x) => x !== c)
          : prev
        : prev.length < 4
        ? [...prev, c]
        : prev
    );
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    setProcessingImg(true);
    setError('');
    try {
      const res = await processImageClient(file);
      setPhotoData(res.dataUrl);
      setImageHash(res.imageHash);
      setColorHist(res.colorHist);
      setPhotoMeta({ orig: res.originalSizeKb, comp: res.compressedSizeKb });
    } catch {
      setError('Could not process image. Try a standard PNG or JPG.');
    } finally {
      setProcessingImg(false);
    }
  };

  const handleSpotSelect = (spotName: string) => {
    setLocationName(spotName);
    const found = CAMPUS_SPOTS.find((s) => s.name === spotName);
    if (found) {
      setLat(found.lat);
      setLng(found.lng);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          title,
          category,
          description,
          colors,
          brand,
          photoData,
          imageHash,
          colorHist,
          eventTime: new Date(eventTime).toISOString(),
          locationName,
          lat,
          lng,
          contactMethod,
          currentHolder: isLost ? '' : currentHolder,
          secretDetails: isLost ? [secret1, secret2, secret3].filter(Boolean) : [],
          hiddenDetail: isLost ? '' : hiddenDetail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Submission failed');
        setSubmitting(false);
        return;
      }
      router.push(`/items/${data.item.id}?new=1`);
    } catch {
      setError('Network error submitting report.');
      setSubmitting(false);
    }
  };

  const steps = ['Item Details', 'Photo (EXIF-Safe)', 'Location & Time', isLost ? 'Secret Clues' : 'Custody & Clues'];

  return (
    <div className="max-w-3xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          {steps.map((label, idx) => {
            const num = idx + 1;
            const active = step >= num;
            return (
              <div
                key={label}
                className={`flex items-center gap-1.5 ${
                  active ? 'text-[#E5093D]' : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    active
                      ? 'bg-[#E5093D] text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {step > num ? '✓' : num}
                </span>
                <span className="hidden sm:inline">{label}</span>
              </div>
            );
          })}
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <motion.div
            animate={{ width: `${(step / 4) * 100}%` }}
            className="h-full bg-gradient-to-r from-[#E5093D] to-emerald-500 rounded-full"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl glass-card p-6 sm:p-8 shadow-xl">
        {error && (
          <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold">
                {isLost ? 'What did you lose?' : 'What did you find?'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Our matching engine uses synonyms (e.g. bottle / flask / tumbler) automatically.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Item Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isLost
                    ? 'e.g. Blue Insulated Water Bottle'
                    : 'e.g. Navy HydroFlask Tumbler'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm capitalize"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Brand (optional)</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. HydroFlask, Apple, Fossil"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2">Color(s) *</label>
              <div className="flex flex-wrap gap-2">
                {COMMON_COLORS.map((c) => {
                  const selected = colors.includes(c);
                  return (
                    <button
                      type="button"
                      key={c}
                      onClick={() => toggleColor(c)}
                      className={`px-3 py-1 rounded-full text-xs font-medium capitalize border transition-colors ${
                        selected
                          ? 'bg-[#E5093D] text-white border-[#E5093D] font-bold'
                          : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Public Description *</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe general appearance & where you noticed it. Keep secret identifying marks for Step 4!"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!title.trim() || !description.trim()) {
                    setError('Please fill in title and description.');
                    return;
                  }
                  setError('');
                  setStep(2);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm"
              >
                Next: Photo
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold">Upload or Snap a Photo</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Photos are compressed in your browser (&le; 800px, ~100KB) and EXIF GPS metadata is automatically stripped for privacy.
              </p>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFile(e.dataTransfer.files[0]);
              }}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center hover:border-[#E5093D] transition-colors"
            >
              {photoData ? (
                <div className="space-y-3">
                  <img
                    src={photoData}
                    alt="Uploaded preview"
                    className="max-h-56 mx-auto rounded-xl object-contain border border-slate-200 dark:border-slate-700"
                  />
                  {photoMeta && (
                    <div className="inline-flex items-center gap-2 text-xs px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      EXIF GPS stripped • {photoMeta.orig}KB &rarr; {photoMeta.comp}KB
                    </div>
                  )}
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoData('');
                        setImageHash('');
                        setColorHist([]);
                        setPhotoMeta(null);
                      }}
                      className="text-xs text-rose-500 underline"
                    >
                      Remove photo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 py-4">
                  <Upload className="w-10 h-10 text-[#E5093D] mx-auto" />
                  <p className="text-sm font-medium">
                    {processingImg
                      ? 'Compressing & generating visual hash...'
                      : 'Drag & drop an image here, or choose an option below'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5093D]/15 text-[#FF315C] border border-[#E5093D]/30 text-xs font-semibold">
                      <Upload className="w-3.5 h-3.5" />
                      Choose File
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFile(e.target.files?.[0])}
                      />
                    </label>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                      <Camera className="w-3.5 h-3.5" />
                      Camera Capture
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => handleFile(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Optional — if you don&apos;t have a photo, FindIt generates an icon signature from your category &amp; color.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm"
              >
                Next: Location &amp; Time
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold">When &amp; Where?</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Select a campus spot or click anywhere on the OpenStreetMap to drop an exact pin.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Date &amp; Time {isLost ? 'Lost' : 'Found'} *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Campus Spot *</label>
                <select
                  value={locationName}
                  onChange={(e) => handleSpotSelect(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {CAMPUS_SPOTS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E5093D]" />
                  Tap map to fine-tune pin
                </span>
                <span className="font-mono text-slate-400">
                  {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>
              <CampusMap
                mode="picker"
                selectedLat={lat}
                selectedLng={lng}
                onPickLocation={(newLat, newLng) => {
                  setLat(newLat);
                  setLng(newLng);
                }}
              />
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 text-white font-bold text-sm"
              >
                Next: Verification Clues
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#E5093D]/10 border border-[#E5093D]/30">
              <Lock className="w-5 h-5 text-[#E5093D] shrink-0 mt-0.5" />
              <div className="text-xs">
                <strong className="text-[#FF315C]">
                  Encrypted &amp; Never Shown Publicly
                </strong>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  {isLost
                    ? 'These secret details are encrypted at rest and only used by our Detective Verification engine to prove you are the real owner.'
                    : 'Hiding one distinguishing detail prevents impostors from guessing. Only the true owner will know it!'}
                </p>
              </div>
            </div>

            {isLost ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Secret Detail #1 (e.g., sticker, scratch, wallpaper) *
                  </label>
                  <input
                    type="text"
                    required
                    value={secret1}
                    onChange={(e) => setSecret1(e.target.value)}
                    placeholder="e.g. NASA astronaut sticker on the bottom"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Secret Detail #2 (contents, initials, serial last 4)
                  </label>
                  <input
                    type="text"
                    value={secret2}
                    onChange={(e) => setSecret2(e.target.value)}
                    placeholder="e.g. Small dent on the right side"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Secret Detail #3 (optional)
                  </label>
                  <input
                    type="text"
                    value={secret3}
                    onChange={(e) => setSecret3(e.target.value)}
                    placeholder="e.g. Initials ML written under cap"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Where is the item right now? *
                  </label>
                  <select
                    value={currentHolder}
                    onChange={(e) => setCurrentHolder(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {HOLDER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Hide 1 Distinguishing Detail from Public Listing *
                  </label>
                  <input
                    type="text"
                    required
                    value={hiddenDetail}
                    onChange={(e) => setHiddenDetail(e.target.value)}
                    placeholder="e.g. NASA astronaut sticker on the bottom"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                  <p className="text-[11px] text-slate-400 mt-1 inline-flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-[#E5093D]" />
                    FindIt will quiz claimants on this detail before unlocking handoff.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Preferred Contact Method</label>
              <select
                value={contactMethod}
                onChange={(e) => setContactMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="in-app">Anonymous In-App Chat (Recommended)</option>
                <option value="campus-email">Campus Email (after verification)</option>
              </select>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#E5093D] to-[#FF315C] hover:brightness-110 disabled:opacity-50 text-white font-bold text-sm shadow-lg"
              >
                <Sparkles className="w-4 h-4" />
                {submitting ? 'Running Matching Engine...' : 'Submit & Find Matches'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
