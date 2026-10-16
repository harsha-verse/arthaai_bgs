# ArthaAI — QR-Based Subsidy Utilization Tracking & Rural Financial Intelligence Platform

ArthaAI bridges the visibility gap after Direct Benefit Transfers (DBT) reach rural beneficiaries. It delivers an authoritative Parent-Child QR subsidy utilization ledger, a camera-based merchant POS scanner with atomic remainder generation, ₹10 round-off virtual savings, consent-based SMS transaction parsing, and a Gemini-powered multilingual RAG advisor grounded in verified government scheme records.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following core product and architectural choices were confirmed during Phase 1 clarification:
> - **AI Engine**: Gemini Flash (`gemini-flash-latest` via `@google/genai`) augmented with a verified scheme RAG catalog and deterministic integer paise ledger math to eliminate hallucination.
> - **Navigation Architecture**: Top institutional navigation bar with instant role switching between Beneficiary Portal, Merchant POS Scanner, and Admin Audit Console.
> - **Transaction Ingestion**: Consent-based SMS parser simulation alongside manual UPI entry with automatic ₹10 round-off savings.

- **Confirmed Decision 1**: Subdomain Switcher allows farmers to toggle between Agriculture, Poultry, Fisheries, Sericulture, Horticulture, Dairy, and Cattle Rearing, dynamically re-ranking scheme RAG recommendations.
- **Confirmed Decision 2**: Zero-PII QR references ensure merchant terminals only see authorized allocation categories and balances without exposing bank details, Aadhaar, or phone numbers.
- **Confirmed Decision 3**: Real device camera scanning via HTML5 Camera API with an instant Quick-Select fallback for single-device demonstration.

---

## 1. Overview & Core Concept

- **What It Does**: ArthaAI acts as an authoritative application ledger and intelligent financial copilot for rural benefit recipients. When a farmer spends part of an allocation (e.g., ₹7,000 from a ₹10,000 fertilizer subsidy at an agro-dealer), the merchant's camera scans the farmer's QR code. The system executes an atomic transaction, marks the parent QR consumed, and automatically spawns an active ₹3,000 Child QR on the farmer's phone for future use.
- **Target Personas**:
  1. *Rural Beneficiary / Farmer*: Views subsidy balances, presents high-contrast QR codes, logs farm expenditures, rounds up spare change into a virtual digital locker, and asks voice/text questions in 5 regional languages (English, Hindi, Kannada, Telugu, Tamil).
  2. *Rural Input Merchant / Fertilizer POS Dealer*: Scans farmer QRs via device camera, verifies authoritative balance from the server, records eligible items (seed, fertilizer, feed), and receives atomic deduction receipts.
  3. *Authorized Organization / Government Admin*: Tracks aggregate subsidy utilization rates, audits Parent-Child QR lineage chains, and exports tamper-evident ledger records to CSV.
- **Key Value**: Eliminates diversion and cash leakage by providing continuous post-DBT visibility without requiring complex banking custodial infrastructure.

---

## 2. User Experience & Visual Design

### 60:30:10 Design Tokens & Color Harmony
The interface adheres strictly to a calm, high-contrast, institutional fintech palette:
- **60% Primary Neutral Canvas**: `#F8FAF9` (soft off-white surface for cards, backgrounds, and modal backdrops).
- **30% Secondary Structural Surface**: `#DCE8E2` (muted sage surface for navigation bars, active cards, tables, and control containers).
- **10% Key Action Accent**: `#176B52` (deep emerald for primary action buttons, active badges, key financial figures, and verified indicators).
- **Typography & Neutrals**: Dark slate `#11221C` for high-contrast primary text, muted slate `#425850` for secondary metadata, and border hairline `#C4D6CD`.
- **Anti-Slop Discipline**: Zero unboxed pill spam, no emojis, no code-comment headings (`//`), no fake telemetry tickers, and strict tabular numerals (`tabular-nums`) for currency and percentages.

### Key User Flows

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TOP INSTITUTIONAL BAR                           │
│  [ArthaAI Wordmark]    [Beneficiary Portal] [Merchant POS] [Admin]     │
└────────────────────────────────────────────────────────────────────────┘
                                    │
          ┌─────────────────────────┼─────────────────────────┐
          ▼                         ▼                         ▼
┌───────────────────┐     ┌───────────────────┐     ┌───────────────────┐
│BENEFICIARY PORTAL │     │   MERCHANT POS    │     │    ADMIN AUDIT    │
│• Category Switcher│     │• Live Camera Feed │     │• Utilization KPIs │
│• 4 Primary KPIs   │     │• Instant QR Decode│     │• QR Lineage Graph │
│• Active QR Modal  │     │• Backend Check    │     │• Security Audits  │
│• Lineage Trace    │     │• Deduction Amount │     │• Export CSV       │
│• ₹10 Round-Off    │     │• Spawn Child QR   │     └───────────────────┘
│• SMS Msg Parser   │     │• Merchant Ledger  │
│• Multilingual RAG │     └───────────────────┘
└───────────────────┘
```

1. **Beneficiary Experience**:
   - Opens dashboard with high-level cards: *Remaining Tracked Allocation*, *Verified Merchant Utilization (% used)*, *Next Expected DBT Forecast (35-40 days)*, and *₹10 Round-Off Digital Locker*.
   - Taps any active QR card to reveal a fullscreen, high-contrast QR modal with opaque cryptographic token string for merchant scanning.
   - Inspects the *Parent → Child QR Lineage Tree* showing exact deduction history, timestamps, and merchant invoices.
   - Uses the *SMS Parser & Manual UPI Logger* to record spends, automatically rounding up to the nearest ₹10.
   - Talks or types into the *Multilingual RAG Coach* in English, Hindi, Kannada, Telugu, or Tamil, receiving answers citing official scheme guidelines.

2. **Merchant Experience**:
   - Taps "Start Real Camera Scanner" to trigger device camera permissions and scan the farmer's physical or phone screen.
   - Instantly retrieves the verified backend balance (never trusting client QR parameters).
   - Enters item description (e.g., "Urea & Potash Fertilizer") and deduction amount.
   - Submits with idempotency protection. The server marks the scanned QR `USED_PARTIAL` and atomically creates a new child QR for the remainder.

3. **Admin Experience**:
   - Monitors aggregate utilization ratios across farmer categories.
   - Inspects the immutable audit log of all QR generations, deductions, and child spawns.
   - Exports the utilization ledger directly to CSV.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Integer Paise Financial Ledger**:
  - *Chosen Approach*: All money values are stored and calculated as integer paise (`BIGINT` in DB, `number` representing paise in server memory), converted to formatted Rupees (`₹X,XXX.XX`) solely at display boundaries.
  - *Why*: Eliminates JavaScript binary floating-point rounding errors (`0.1 + 0.2 !== 0.3`).
- **Decision 2: Authoritative Opaque QR References**:
  - *Chosen Approach*: The QR code encodes only a random opaque token (`arth_qr_child_102_3c2d1e0f9a8b`) and verification endpoint URL. No beneficiary name, phone, Aadhaar, or balance is encoded in the QR.
  - *Why*: Protects beneficiary privacy and prevents counterfeit/forged balance manipulations. The server database is the single source of truth.
- **Decision 3: Server-Authoritative Mutex Concurrency**:
  - *Chosen Approach*: A concurrency mutex lock and unique idempotency keys protect the deduction engine against double-clicks, duplicate network requests, or race conditions.
  - *Why*: Guarantees that at most one active QR exists per allocation and prevents overspending.
- **Decision 4: Multilingual RAG Grounding**:
  - *Chosen Approach*: RAG queries pass authenticated ledger numbers and retrieved scheme records (PM-KISAN, PM-KUSUM, PMMSY, Silk Samagra, NPDD) to Gemini 2.5 Flash on the server side, with a resilient deterministic fallback in 5 Indian languages.
  - *Why*: Ensures 100% availability even without an external API key or network latency.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                          BROWSER CLIENT (React 19)                     │
│  ┌──────────────────────┬──────────────────────┬────────────────────┐  │
│  │  Beneficiary Portal  │  Merchant Camera POS │ Admin Audit View   │  │
│  │  (Fullscreen QR, STT)│  (html5-qrcode engine│ (CSV Export, Trees)│  │
│  └──────────┬───────────┴──────────┬───────────┴──────────┬─────────┘  │
└─────────────┼──────────────────────┼──────────────────────┼────────────┘
              │                      │                      │
              ▼                      ▼                      ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    FULL-STACK API LAYER (Express / Vite)               │
│  • GET  /api/v1/state                  (Live state & Demo sync)        │
│  • POST /api/v1/state                  (Profile & Demo DBT triggers)   │
│  • POST /api/v1/qr/verify              (Opaque token authorization)    │
│  • POST /api/v1/merchant/deductions    (Atomic Parent->Child Engine)   │
│  • POST /api/v1/transactions/manual    (UPI + ₹10 Round-off Locker)    │
│  • POST /api/v1/transactions/sms-parse (Consent SMS Aggregator)        │
│  • POST /api/v1/assistant/query        (Gemini Flash + Scheme RAG)     │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
                ┌────────────────────┴────────────────────┐
                ▼                                         ▼
┌───────────────────────────────┐         ┌──────────────────────────────┐
│ MUTEX-LOCKED LEDGER ENGINE    │         │  SERVER-SIDE GEMINI API      │
│ • Single active QR constraint │         │  • @google/genai SDK         │
│ • Parent -> Child QR lineage  │         │  • Grounded Scheme Context   │
│ • Append-only audit logs      │         │  • Multilingual (EN/HI/KN/   │
│ • Persistent .arthaai-db.json │         │    TE/TA)                    │
└───────────────────────────────┘         └──────────────────────────────┘
```

### Data Models & State (`lib/types.ts`)

- `SubsidyAllocation`: `id`, `userId`, `schemeCode`, `schemeName`, `category`, `initialAmountPaise`, `remainingAmountPaise`, `reconciliationStatus`, `evidenceSource`, `isDemo`, `createdAt`.
- `QRRecord`: `id`, `allocationId`, `parentQrId`, `opaqueToken`, `schemeName`, `category`, `allocatedSnapshotPaise`, `remainingSnapshotPaise`, `status` (`ACTIVE` | `USED_PARTIAL` | `USED_FULL` | `EXPIRED` | `REVOKED`), `version`, `createdAt`, `expiresAt`.
- `UtilizationEntry`: `id`, `allocationId`, `consumedQrId`, `generatedChildQrId`, `merchantId`, `merchantName`, `amountDeductedPaise`, `remainingAfterPaise`, `itemDescription`, `idempotencyKey`, `createdAt`.
- `FinancialTransaction`: `id`, `userId`, `amountPaise`, `txType` (`CREDIT` | `DEBIT`), `category`, `sourceApp` (`PhonePe` | `GPay` | `Paytm` | `Bank_CSV` | `Merchant_QR` | `SMS`), `provenance`, `roundupSavedPaise`, `description`, `observedAt`.
- `SchemeDocument`: `id`, `title`, `authority`, `category`, `minLandAcres`, `benefitSummary`, `eligibilityCriteria`, `officialUrl`, `lastVerifiedDate`.
- `AuditEvent`: `id`, `actorRole`, `action`, `targetId`, `details`, `createdAt`.

### Implementation Steps
1. **Dependencies**: Install `qrcode.react` and `html5-qrcode` to power the live camera and QR generation.
2. **Backend Engine**:
   - Create `lib/types.ts` with strict TypeScript types and integer paise math.
   - Create `lib/db.ts` implementing persistent JSON storage, mutex locking, atomic Parent-to-Child QR generation, and official government schemes data.
   - Create `server.ts` / API middleware connecting all `/api/v1/*` routes with server-side Gemini Flash SDK integration.
3. **Frontend Application**:
   - Update `metadata.json` and `index.html` with accurate branding ("ArthaAI — QR-Based Subsidy Utilization & Rural Financial Intelligence").
   - Configure Tailwind 60:30:10 tokens in `src/index.css`.
   - Build `App.tsx` incorporating top navigation role switcher, Beneficiary Portal (Active QR cards, fullscreen modal, Lineage tree, ₹10 Round-Off Saver, SMS parser, Voice/Text RAG Coach), Merchant POS Scanner (HTML5 camera stream, token verification, atomic deduction, receipt), and Admin Audit Console (CSV export, lineage explorer, tamper logs).
4. **Verification**: Run `compile_applet` and verify all flows: camera scanner, QR parent-to-child deduction, round-off math, and multilingual RAG queries.
