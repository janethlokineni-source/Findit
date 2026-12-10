# FindIt — The Lost & Found Detective

> **Explainable Lost & Found Matching, Anti-Fraud Detective Verification, and Safe Campus Handoffs.**

## 1. Problem
Campus lost-and-found boards suffer from two fatal flaws:
1. **Fragmented, unsearchable posts** where a "blue water bottle" never matches a "navy HydroFlask tumbler".
2. **Zero ownership verification** — public listings leak distinguishing details, letting opportunists claim items that aren't theirs.

## 2. Solution
**FindIt** pairs a lightweight **5-signal explainable matching engine** with a **Detective Verification Case File**:
- **Smart Matching (0–100 score)**: Compares descriptions (TF-IDF + synonyms), photos (64-bit dHash + 12-bin color histogram), attributes (category/color/brand), Haversine campus distance, and time plausibility.
- **Privacy-First Secrets**: Owners record 2–3 secret details; finders hide 1 distinguishing detail. Both are **AES-256-GCM encrypted at rest** and never exposed publicly. Uploaded photos have **EXIF GPS stripped** client-side.
- **Detective Verification**: Claimants answer 3 questions (including 1 decoy trap) scored via fuzzy/token matching (plus optional Gemini/Ollama judge). 3-attempt limit with 24h anti-fraud lockout.
- **Safe Return Handoff**: Generates a 6-digit pickup code + QR pass, suggests CCTV-monitored campus meetup spots, and provides anonymous in-app chat.

## 3. Architecture

```mermaid
flowchart LR
  U[Student / Finder Browser] -->|Canvas: Resize <=800px & Strip EXIF + dHash| API[Next.js App Router API]
  API -->|Zod Validation + Rate Limit| DB[(SQLite + AES-256-GCM Secrets)]
  API --> ME[5-Signal Matching Engine]
  ME -->|Top 5 Matches + Reasons| DB
  API --> DV[Detective Verification Engine]
  DV -->|Optional| AI[Gemini / Ollama Judge]
  DV -->|Verified| QR[QR Pass + Safe Handoff Chat]
```

## 4. How Matching Works
Every Lost ↔ Found pair is scored 0–100 across 5 weighted signals:
- **Text Similarity (30%)**: TF-IDF + cosine similarity with item & color synonym expansion (`bottle ↔ flask ↔ tumbler`, `navy ↔ blue`).
- **Image Similarity (25%)**: Client-side 64-bit perceptual dHash Hamming similarity + 12-bin color histogram intersection (no heavy ML downloads).
- **Category, Color & Brand (15%)**: Exact category + normalized color overlap + brand matching.
- **Location Proximity (15%)**: Haversine distance + same campus building bonus.
- **Time Plausibility (15%)**: Found timestamp must follow lost timestamp, decaying smoothly over time.

## 5. Screenshots
*(Add screenshots from your live demo here)*
- Hero & Live Stats (`/`): Two-button CTA + "Run Demo Scenario"
- Browse Evidence Board (`/browse`): Grid + OpenStreetMap Leaflet view
- Detective Case File (`/items/[id]`): "Why this match?" bars + Verification Quiz + QR Handoff

## 6. Authentication & Security
- **Login-First Routing**: Unauthenticated visitors to `/` or any protected route are redirected by Next.js `middleware.ts` to `/login` (with `?next=` return support). Logged-in users visiting `/login` or `/signup` are redirected to `/dashboard`.
- **Password & Session Security**: Passwords are hashed with `bcryptjs` and validated with `zod`. Sessions use HMAC-SHA256 signed JWTs stored in `httpOnly`, `sameSite=lax`, `secure` (in production) cookies (`7`-day persistence).
- **Brute-Force Lockout & RBAC**: 5 failed login attempts trigger a 15-minute lockout per email/IP. Every protected API route verifies `getCurrentUser()`, and `/admin` + `/api/admin` are restricted to `admin` role.
- **Demo Accounts** (one-click on `/login`, seeded via `npm run seed`):
  - `student@demo.com` (`student`)
  - `finder@demo.com` (`finder`)
  - `admin@demo.com` (`admin`)

## 7. Setup in 3 Commands

```bash
npm install
npm run seed
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### Useful Scripts
- `npm test` — Run unit tests for the Matching & Verification engines
- `npm run size-check` — Verify source size is strictly under 10 MB

## 7. 3-Minute Hackathon Demo Script
1. **0:00 – 0:30 (Hook & Hero)**: Open `/` — show live stats, click **"Run Demo Scenario"** for a 10-second visual overview, then click **"Try Live Case Now"**.
2. **0:30 – 1:15 (Explainable Matching)**: On the Blue Water Bottle case (`/items/item_found_bottle_demo`), point out the **"Why this match?"** signal bars (synonyms `bottle ↔ tumbler`, `blue ↔ navy`, 14m library proximity).
3. **1:15 – 2:15 (Detective Verification)**: Click **"This is mine — Verify Ownership"**. Show that secret details are hidden; answer the 3 questions (including saying "No" to the neon-orange handle decoy!). Watch the **VERIFIED OWNER** stamp animate.
4. **2:15 – 3:00 (Safe Handoff & Impact)**: Show the **6-digit pickup code + QR pass**, send a quick anonymous chat message, click **"Mark as Returned"** (confetti!), and flash `/impact` and `/about` (EXIF strip + AES-256-GCM + `< 10 MB` repo).

## 8. Future Scope
- Campus SSO (SAML/OIDC) integration
- Push notifications via Web Push API
- Security desk barcode/RFID scanner integration
