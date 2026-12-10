# FindIt — The Lost & Found Detective

> **Explainable Lost & Found Matching, Anti-Fraud Detective Verification, and Safe Campus Handoffs.**

- **Live Web App (Vercel)**: https://findit-rho-two.vercel.app
- **Live Static Site (GitHub Pages)**: https://janethlokineni-source.github.io/Findit/
- **GitHub Repository**: https://github.com/janethlokineni-source/FindIt.git

---

## 1. Problem Statement & Alignment

Campus lost-and-found systems fail because:
1. **Unstructured, unsearchable posts** mean a *"blue water bottle"* never matches a *"navy HydroFlask tumbler"*.
2. **Public listings leak identifying details**, allowing opportunists to claim items that do not belong to them.
3. **Unsafe handoffs** expose personal phone numbers or unmonitored meetup locations.

### Feature-to-Requirement Mapping

| Challenge Requirement | How FindIt Solves It | Implementation |
|---|---|---|
| **Report Lost & Found Items** | 4-step guided wizard with category, color, brand, campus map pin, date/time, and client-side photo compression (`<= 800px`, EXIF GPS stripped). | [components/ReportForm.tsx](components/ReportForm.tsx), [lib/image-client.ts](lib/image-client.ts), [app/api/items/route.ts](app/api/items/route.ts) |
| **Smart Explainable Matching** | Weighted 0–100 score across 5 signals: TF-IDF + synonyms (30%), dHash + color histogram (25%), attributes (15%), Haversine geo (15%), and time plausibility (15%). | [lib/matching/engine.ts](lib/matching/engine.ts), [components/MatchBreakdownCard.tsx](components/MatchBreakdownCard.tsx) |
| **Private Ownership Verification** | Generates 3 questions from encrypted owner secrets + hidden finder clues + 1 decoy trap; fuzzy/Levenshtein scoring; 3-attempt / 24h anti-fraud lockout. | [lib/verify/questions.ts](lib/verify/questions.ts), [components/DetectiveCaseFile.tsx](components/DetectiveCaseFile.tsx) |
| **Safe Return Handoff** | Issues 6-digit pickup code + QR pass, suggests CCTV-monitored campus spots, anonymous in-app chat, and case status timeline (`Reported → Matched → Verified → Returned`). | [app/api/claims/[id]/handoff/route.ts](app/api/claims/[id]/handoff/route.ts), [app/api/claims/[id]/messages/route.ts](app/api/claims/[id]/messages/route.ts) |
| **Authentication & RBAC** | Login-first routing via Next.js middleware, `bcryptjs` password hashing, HMAC-SHA256 JWT `httpOnly` cookies, 5-attempt login lockout, and Admin-only Security Desk. | [middleware.ts](middleware.ts), [lib/auth.ts](lib/auth.ts), [app/login/page.tsx](app/login/page.tsx) |
| **Accessibility & Efficiency** | Skip-to-content links, ARIA labels, lazy-loaded compressed images, paginated API queries (`limit`/`offset`), and `< 1.2 MB` source footprint. | [components/AppFrame.tsx](components/AppFrame.tsx), [app/browse/page.tsx](app/browse/page.tsx), [scripts/size-check.mjs](scripts/size-check.mjs) |

---

## 2. Architecture

```mermaid
flowchart LR
  U[Browser: Next.js / HTML5 Canvas] -->|EXIF Stripped + Compressed <=100KB| MW[Next.js Middleware: JWT & RBAC]
  MW --> API[App Router API Routes + Zod]
  API -->|AES-256-GCM Secrets| DB[(SQLite: node:sqlite)]
  API --> ME[5-Signal Matching Engine]
  API --> DV[Detective Verification Engine]
  DV -->|Verified| QR[6-Digit Code + QR Pass + Safe Chat]
```

---

## 3. Testing & Verification

Run the automated unit and end-to-end integration test suites with:

```bash
npm test
```

### Latest Test Results (`11/11` Passing)
- `lib/matching/engine.test.ts` (**6/6 passed**): 5-signal scoring, synonym expansion (`bottle ↔ flask ↔ tumbler`, `navy ↔ blue`), Haversine distance, time plausibility, and perceptual hash + color histogram similarity.
- `lib/verify/fuzzy.test.ts` (**3/3 passed**): Fuzzy token/Levenshtein answer scoring, decoy trap detection, and owner vs. guesser evaluation.
- `lib/flows.integration.test.ts` (**2/2 passed**): `bcryptjs` hashing + JWT signing/verification, and full end-to-end Lost + Found submission → auto-match → verification quiz → owner vs. guesser verdict.

Additional checks:
- `npx tsc --noEmit` — 0 TypeScript errors
- `npm run build` — Production build passes cleanly
- `npm run size-check` — Verifies source size is under 10 MB

---

## 4. Security Highlights
- **Passwords**: Hashed with `bcryptjs` (never stored or logged in plaintext).
- **Sessions**: Signed HMAC-SHA256 JWTs stored in `httpOnly`, `sameSite=lax`, protocol-aware `secure` cookies (`7`-day persistence).
- **Authorization**: Server-side `middleware.ts` + `getCurrentUser()` on every protected API route; claim verification, handoff, and chat enforce claimant/reporter ownership; `/admin` and `/api/admin` require `admin` role.
- **Brute-Force Protection**: 5 failed login attempts trigger a 15-minute lockout; 3 failed verification attempts trigger a 24-hour claim lockout.
- **Privacy**: Secret/hidden item clues are encrypted at rest with AES-256-GCM and redacted from all public listings.

---

## 5. Setup & Run Locally

```bash
npm install
npm run seed   # Optional: populates sample demo data & demo@demo.com accounts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
