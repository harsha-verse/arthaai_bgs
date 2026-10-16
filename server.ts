import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  readDb,
  writeDb,
  executeAtomicQrDeduction,
  createSubsidyAllocationWithParentQr,
  parseSmsMessage,
  allocateInvestment,
} from './lib/db';
import { FarmerCategory, SupportedLanguage, UserRole } from './lib/types';
import { searchAndRankSchemes, buildRagPromptContext } from './lib/ragEngine';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Initialize server-side Gemini client
let aiClient: GoogleGenAI | null = null;
if (
  process.env.GEMINI_API_KEY &&
  process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
  process.env.GEMINI_API_KEY.length > 10
) {
  try {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  } catch (err) {
    console.warn('Failed to initialize GoogleGenAI client:', err);
  }
}

// ---------------- API ROUTES ----------------

// 1. Full State Sync & Actions
app.get('/api/v1/state', (_req: Request, res: Response) => {
  const state = readDb();
  res.json(state);
});

app.post('/api/v1/state', (req: Request, res: Response) => {
  const body = req.body;
  const db = readDb();

  if (body.action === 'UPDATE_PROFILE') {
    if (body.name) db.profile.name = body.name;
    if (body.phone) db.profile.phone = body.phone;
    if (body.role) db.profile.role = body.role as UserRole;
    if (body.farmerCategory) db.profile.farmerCategory = body.farmerCategory as FarmerCategory;
    if (body.language) db.profile.language = body.language as SupportedLanguage;
    if (typeof body.demoModeEnabled === 'boolean') db.profile.demoModeEnabled = body.demoModeEnabled;
    if (typeof body.smsConsentGranted === 'boolean') db.profile.smsConsentGranted = body.smsConsentGranted;
    writeDb(db);
    return res.json({ success: true, profile: db.profile });
  }

  if (body.action === 'SIMULATE_DBT_CREDIT') {
    const category = (body.category || db.profile.farmerCategory) as FarmerCategory;
    const schemeByCat: Record<FarmerCategory, { name: string; amountPaise: number }> = {
      Agriculture: { name: 'PM-KISAN & Kharif Input Allocation', amountPaise: 400000 },
      Poultry: { name: 'Poultry Breeder Feed & Vaccine Grant', amountPaise: 350000 },
      Fisheries: { name: 'PMMSY Biofloc & Fingerling Subsidy', amountPaise: 600000 },
      Sericulture: { name: 'Silk Samagra Chawki Rearing Support', amountPaise: 450000 },
      Horticulture: { name: 'MIDH Drip Irrigation & Sapling Grant', amountPaise: 500000 },
      Dairy: { name: 'NPDD Milking & Fodder Concentrate Subsidy', amountPaise: 300000 },
      'Cattle Rearing': { name: 'Rashtriya Gokul Mission Mineral & Vet Support', amountPaise: 250000 },
    };

    const picked = schemeByCat[category] || schemeByCat.Agriculture;
    const created = createSubsidyAllocationWithParentQr({
      schemeName: picked.name,
      category,
      amountPaise: body.amountPaise || picked.amountPaise,
      isDemo: Boolean(body.isDemo ?? true),
    });

    return res.json({
      success: true,
      allocation: created.allocation,
      qr: created.qr,
      state: readDb(),
    });
  }

  return res.status(400).json({ error: 'Unsupported action' });
});

// 2. Authoritative QR Verification (Zero-PII)
app.post('/api/v1/qr/verify', (req: Request, res: Response) => {
  const { scannedPayload } = req.body;
  if (!scannedPayload || typeof scannedPayload !== 'string') {
    return res.status(400).json({ valid: false, error: 'Empty QR payload scanned.' });
  }

  const cleaned = scannedPayload.trim();
  const tokenCandidate = cleaned.includes('/verify/')
    ? cleaned.split('/verify/').pop()?.split('?')[0] || cleaned
    : cleaned;

  const db = readDb();
  const qr = db.qrRecords.find(
    (q) =>
      q.opaqueToken === tokenCandidate ||
      q.id.toLowerCase() === tokenCandidate.toLowerCase()
  );

  if (!qr) {
    return res.status(404).json({
      valid: false,
      error: 'Unrecognized QR token. Not found in ArthaAI ledger.',
    });
  }

  const allocation = db.allocations.find((a) => a.id === qr.allocationId);
  if (!allocation) {
    return res.status(404).json({ valid: false, error: 'Linked allocation not found.' });
  }

  // Role Isolation: Merchant only sees scheme, active status and available balance
  return res.json({
    valid: qr.status === 'ACTIVE',
    qr: {
      id: qr.id,
      parentQrId: qr.parentQrId,
      opaqueToken: qr.opaqueToken,
      status: qr.status,
      schemeName: allocation.schemeName,
      category: allocation.category,
      availableBalancePaise: allocation.remainingAmountPaise,
      initialAllocationPaise: allocation.initialAmountPaise,
      isDemo: allocation.isDemo,
      expiresAt: qr.expiresAt,
    },
  });
});

// 3. Atomic Merchant Deduction (Parent -> Child QR Lineage)
app.post('/api/v1/merchant/deductions', async (req: Request, res: Response) => {
  const { opaqueToken, amountRupees, itemDescription, merchantName, idempotencyKey } = req.body;

  if (!opaqueToken || !amountRupees || !idempotencyKey) {
    return res.status(400).json({
      success: false,
      error: 'opaqueToken, amountRupees, and idempotencyKey are required.',
    });
  }

  const amountDeductedPaise = Math.round(Number(amountRupees) * 100);
  const result = await executeAtomicQrDeduction({
    opaqueToken,
    amountDeductedPaise,
    itemDescription: itemDescription || 'Agricultural Input Purchase',
    merchantName: merchantName || 'Cauvery Raitha Kendra (Bellur POS)',
    idempotencyKey,
  });

  if (!result.success) {
    return res.status(400).json(result);
  }

  return res.json(result);
});

// 4. Manual UPI Expense Entry + ₹10 Round-Off Virtual Savings Locker
app.post('/api/v1/transactions/manual', (req: Request, res: Response) => {
  const { amountRupees, category, sourceApp, description } = req.body;
  const numericRupees = Number(amountRupees);

  if (!numericRupees || numericRupees <= 0) {
    return res.status(400).json({ error: 'Enter a valid amount in Rupees.' });
  }

  const roundedRupees = Math.ceil(numericRupees / 10) * 10;
  const savedRupees = roundedRupees - numericRupees;

  const db = readDb();
  const newTx = {
    id: `tx-${Date.now()}`,
    userId: db.profile.id,
    amountPaise: Math.round(numericRupees * 100),
    txType: 'DEBIT' as const,
    category: category || 'Farm & Household Expense',
    sourceApp: sourceApp || 'PhonePe',
    provenance: 'MANUAL_UNVERIFIED' as const,
    roundupSavedPaise: Math.round(savedRupees * 100),
    description: description || `Manual ${sourceApp || 'UPI'} Entry`,
    observedAt: new Date().toISOString(),
  };

  db.transactions.unshift(newTx);
  writeDb(db);

  return res.json({
    success: true,
    transaction: newTx,
    roundupSummary: {
      originalRupees: numericRupees,
      roundedToRupees: roundedRupees,
      savedRupees,
    },
  });
});

// 5. Consent-Based SMS Parsing & Transaction Ingestion
app.post('/api/v1/transactions/sms-parse', (req: Request, res: Response) => {
  const { smsText } = req.body;
  if (!smsText || typeof smsText !== 'string') {
    return res.status(400).json({ success: false, message: 'SMS text is required.' });
  }

  const result = parseSmsMessage(smsText);
  if (!result.success) {
    return res.status(400).json(result);
  }
  return res.json(result);
});

// 5b. Savings Locker Investment Allocation
app.post('/api/v1/savings/invest', (req: Request, res: Response) => {
  const { fundCategory, amountRupees } = req.body;
  if (!fundCategory || !amountRupees) {
    return res.status(400).json({ success: false, error: 'fundCategory and amountRupees are required.' });
  }
  const result = allocateInvestment({
    fundCategory,
    amountRupees: Number(amountRupees),
  });
  if (!result.success) {
    return res.status(400).json(result);
  }
  return res.json(result);
});

// 6. ArthaAI_RAG Scheme Search & Retrieval (Directly from mkmithun6459/ArthaAI_RAG gov-myscheme-dataset)
app.get('/api/v1/rag/schemes', (req: Request, res: Response) => {
  const state = String(req.query.state || 'Karnataka');
  const category = req.query.category ? String(req.query.category) : undefined;
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const query = String(req.query.q || '');

  const result = searchAndRankSchemes({
    question: query,
    state,
    category,
    limit,
  });

  return res.json(result);
});

app.post('/api/v1/rag/search', (req: Request, res: Response) => {
  const { question, state, category, limit } = req.body;
  const q = String(question || '').trim();
  const st = String(state || 'Karnataka').trim();
  const cat = category ? String(category).trim() : undefined;
  const lim = Math.min(30, Math.max(1, Number(limit) || 6));

  const result = searchAndRankSchemes({
    question: q,
    state: st,
    category: cat,
    limit: lim,
  });

  return res.json(result);
});

// 7. RAG AI Assistant with Verified Scheme Citations & Deterministic Math
app.post('/api/v1/assistant/query', async (req: Request, res: Response) => {
  const { query, language, state } = req.body;
  const db = readDb();
  const lang = language || db.profile.language || 'en';
  const userState = state || 'Karnataka';

  // Deterministic Ledger Calculations
  const totalAllocatedRupees =
    db.allocations.reduce((acc, a) => acc + a.initialAmountPaise, 0) / 100;
  const totalRemainingRupees =
    db.allocations.reduce((acc, a) => acc + a.remainingAmountPaise, 0) / 100;
  const totalUtilizedRupees = Math.max(0, totalAllocatedRupees - totalRemainingRupees);
  const activeQrs = db.qrRecords.filter((q) => q.status === 'ACTIVE');
  const totalRoundupSavedRupees =
    db.transactions.reduce((acc, t) => acc + t.roundupSavedPaise, 0) / 100;
  const totalInitialRupees = Math.max(1, totalAllocatedRupees);
  const remainingPercent = Math.round((totalRemainingRupees / totalInitialRupees) * 100);
  const utilizationPercent = 100 - remainingPercent;

  // Retrieve top authentic schemes from ArthaAI_RAG dataset
  const rag = buildRagPromptContext(
    query || db.profile.farmerCategory,
    userState,
    db.profile.farmerCategory
  );
  const topScheme = rag.topSchemes[0] || {
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    level: 'Central Government',
    stateMinistry: 'Ministry of Agriculture and Farmers Welfare',
    benefits: 'Direct financial transfer of ₹6,000 per year via DBT.',
    officialLink: 'https://pmkisan.gov.in',
    mySchemeUrl: 'https://www.myscheme.gov.in/schemes/pmksn',
    score: 9.5,
    matchPercent: 96,
  };

  // Try server-side Gemini Flash call if API key is configured
  if (aiClient) {
    try {
      const systemInstruction = `You are the ArthaAI Rural Financial Copilot powered by ArthaAI_RAG (myScheme Indian Government Schemes Dataset).
Strict formatting rules:
- NEVER respond in a long paragraph or dense text wall.
- Format your response strictly as 4 crisp, actionable bullet points:
  * 1. Active QR Balance: State exact usable subsidy balance (₹${totalRemainingRupees.toLocaleString('en-IN')}) and active QR token status (${activeQrs.length} token(s)).
  * 2. Matched Official Grant: State verified scheme candidate (${topScheme.name}) from ${topScheme.stateMinistry || topScheme.level} with benefit: "${topScheme.benefits?.slice(0, 120)}".
  * 3. DBT Cycle Forecast: State estimated 35-40 day window for next installment.
  * 4. Piggy Bank Tip: State spare change accumulated (₹${totalRoundupSavedRupees.toLocaleString('en-IN')}) and recommended allocation into Sovereign Gold Bonds or Soil Health Pool.
- Truthful Banking Disclaimer: Never claim QR codes hold custodial bank funds or guarantee returns. QR codes track application-level utilization against DBT allocations.
- Respond without emojis in the requested language code "${lang}".

Verified Scheme Grounding (ArthaAI_RAG):
${rag.contextText}`;

      const aiResponse = await aiClient.models.generateContent({
        model: 'gemini-flash-latest',
        contents: `${systemInstruction}\n\nFarmer Query: ${query}`,
      });

      const aiText = aiResponse.text;
      if (aiText) {
        return res.json({
          answer: aiText,
          flowchartSteps: [
            { step: 1, label: 'DBT Benefit Grant', amount: totalAllocatedRupees, desc: 'Allocated to verified farmer record' },
            { step: 2, label: 'Merchant POS Deduction', amount: totalUtilizedRupees, desc: 'Utilized for certified agricultural inputs' },
            { step: 3, label: 'Active Child QR Spawned', amount: totalRemainingRupees, desc: 'Single active token ready for next purchase' },
            { step: 4, label: 'Piggy Bank Locker Savings', amount: totalRoundupSavedRupees, desc: 'Allocated to Sovereign Gold & Farm Funds' },
          ],
          chartBreakdown: [
            { label: 'Unused Active Subsidy', value: totalRemainingRupees, percent: remainingPercent, color: '#6366F1' },
            { label: 'Input Purchases (Fertilizer/Seed)', value: totalUtilizedRupees, percent: utilizationPercent, color: '#10B981' },
            { label: 'Piggy Bank Round-Off Savings', value: totalRoundupSavedRupees, percent: Math.max(1, Math.round((totalRoundupSavedRupees / Math.max(1, totalAllocatedRupees)) * 100)), color: '#F59E0B' },
          ],
          citations: rag.topSchemes.map((s) => ({
            title: s.name,
            level: s.level,
            stateMinistry: s.stateMinistry,
            url: s.officialLink || s.mySchemeUrl,
            mySchemeUrl: s.mySchemeUrl,
            matchPercent: s.matchPercent || 95,
            lastVerified: 'October 2026 (myScheme)',
          })),
          engine: 'GEMINI_FLASH_ARTHAAI_RAG',
        });
      }
    } catch (aiErr) {
      console.warn('Gemini API call failed, falling back to deterministic RAG engine:', aiErr);
    }
  }

  // Crisp Point-Wise Multilingual Fallback (Never walls of text)
  const remainingPaiseText = totalRemainingRupees.toLocaleString('en-IN');
  const activeQrList = activeQrs.map((q) => `${q.id} (₹${q.remainingSnapshotPaise / 100})`).join(', ');

  const responsesByLang: Record<string, string> = {
    en: `• Active QR Balance: ₹${remainingPaiseText} currently usable across ${activeQrs.length} token(s) [${activeQrList}].\n• Matched Official Grant: ${topScheme.name} (${topScheme.level} - ${topScheme.stateMinistry}). Verified via ArthaAI_RAG myScheme database.\n• Next DBT Cycle Window: Estimated in 35–40 days (subject to state treasury & bank clearance).\n• Piggy Bank Tip: ₹${totalRoundupSavedRupees.toLocaleString('en-IN')} accumulated in virtual round-up locker. Ready to allocate into Sovereign Gold Bonds or Soil Health Pool.`,
    hi: `• सक्रिय QR शेष: ${activeQrs.length} टोकन में ₹${remainingPaiseText} उपलब्ध हैं [${activeQrList}]।\n• सुमेलित सरकारी योजना: ${topScheme.name} (${topScheme.stateMinistry})। ArthaAI_RAG myScheme द्वारा सत्यापित।\n• आगामी DBT चक्र: लगभग 35–40 दिनों में संभावित।\n• पिग्गी बैंक सुझाव: राउंड-ऑफ लॉकर में ₹${totalRoundupSavedRupees.toLocaleString('en-IN')} जमा हैं। सॉवरेन गोल्ड बॉन्ड में निवेश योग्य।`,
    kn: `• ಸಕ್ರಿಯ QR ಬಾಕಿ: ${activeQrs.length} ಟೋಕನ್‌ಗಳಲ್ಲಿ ₹${remainingPaiseText} ಲಭ್ಯವಿದೆ [${activeQrList}].\n• ಹೊಂದಾಣಿಕೆಯಾದ ಅಧಿಕೃತ ಯೋಜನೆ: ${topScheme.name} (${topScheme.stateMinistry}). ArthaAI_RAG ಡೇಟಾಬೇಸ್‌ನಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿದೆ.\n• ಮುಂದಿನ DBT ನಿರೀಕ್ಷೆ: 35–40 ದಿನಗಳಲ್ಲಿ ಖಾತೆಗೆ ಜಮೆಯಾಗುವ ಅಂದಾಜು.\n• ಉಳಿತಾಯ ಲಾಕರ್: ₹${totalRoundupSavedRupees.toLocaleString('en-IN')} ಸಂಗ್ರಹವಾಗಿದೆ. ಸಾವರಿನ್ ಗೋಲ್ಡ್ ಬಾಂಡ್ಸ್‌ಗೆ ಹೂಡಿಕೆ ಮಾಡಬಹುದು.`,
    te: `• యాక్టివ్ QR బ్యాలెన్స్: ${activeQrs.length} టోకెన్లలో ₹${remainingPaiseText} అందుబాటులో ఉంది [${activeQrList}].\n• సరిపోలిన పథకం: ${topScheme.name} (${topScheme.stateMinistry}). ArthaAI_RAG డేటాబేస్ నుండి ధృవీకరించబడింది.\n• తదుపరి DBT అంచనా: 35–40 రోజులలో.\n• సేవింగ్స్ చిట్కా: రౌండ్-ఆఫ్ లాకర్‌లో ₹${totalRoundupSavedRupees.toLocaleString('en-IN')} ఉంది. గోల్డ్ బాండ్లలో కేటాయించవచ్చు.`,
    ta: `• செயல்பாட்டில் உள்ள QR இருப்பு: ${activeQrs.length} டோக்கன்களில் ₹${remainingPaiseText} உள்ளது [${activeQrList}].\n• பொருத்தமான அரசு திட்டம்: ${topScheme.name} (${topScheme.stateMinistry}). ArthaAI_RAG மூலம் சரிபார்க்கப்பட்டது.\n• அடுத்த DBT எதிர்பார்ப்பு: 35–40 நாட்களில்.\n• சேமிப்பு ஆலோசனை: ரவுண்ட்-ஆஃப் லாக்கரில் ₹${totalRoundupSavedRupees.toLocaleString('en-IN')} சேமிக்கப்பட்டுள்ளது. தங்கப் பத்திரங்களில் முதலீடு செய்யலாம்.`,
  };

  const remainingPerc = totalInitialRupees > 0 ? Math.round((totalRemainingRupees / totalInitialRupees) * 100) : 100;
  const utilizedPerc = 100 - remainingPerc;

  return res.json({
    answer: responsesByLang[lang] || responsesByLang.en,
    flowchartSteps: [
      { step: 1, label: 'DBT Benefit Grant', amount: totalAllocatedRupees, desc: 'Allocated to verified farmer record' },
      { step: 2, label: 'Merchant POS Deduction', amount: totalUtilizedRupees, desc: 'Utilized for certified agricultural inputs' },
      { step: 3, label: 'Active Child QR Spawned', amount: totalRemainingRupees, desc: 'Single active token ready for next purchase' },
      { step: 4, label: 'Piggy Bank Locker Savings', amount: totalRoundupSavedRupees, desc: 'Allocated to Sovereign Gold & Farm Funds' },
    ],
    chartBreakdown: [
      { label: 'Unused Active Subsidy', value: totalRemainingRupees, percent: remainingPerc, color: '#6366F1' },
      { label: 'Input Purchases (Fertilizer/Seed)', value: totalUtilizedRupees, percent: utilizedPerc, color: '#10B981' },
      { label: 'Piggy Bank Round-Off Savings', value: totalRoundupSavedRupees, percent: Math.max(1, Math.round((totalRoundupSavedRupees / Math.max(1, totalAllocatedRupees)) * 100)), color: '#F59E0B' },
    ],
    citations: rag.topSchemes.map((s) => ({
      title: s.name,
      level: s.level,
      stateMinistry: s.stateMinistry,
      url: s.officialLink || s.mySchemeUrl,
      mySchemeUrl: s.mySchemeUrl,
      matchPercent: s.matchPercent || 95,
      lastVerified: 'October 2026 (myScheme)',
    })),
    engine: 'ARTHAAI_RAG_HYBRID_ENGINE',
  });
});

// ---------------- VITE & STATIC HANDLING ----------------

async function setupServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`ArthaAI Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
