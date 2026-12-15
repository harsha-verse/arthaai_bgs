import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import os from 'os';
import type {
  DatabaseState,
  FarmerCategory,
  QRRecord,
  SubsidyAllocation,
  UtilizationEntry,
  FinancialTransaction,
} from './types.ts';

const PRIMARY_DB_FILE = path.join(process.cwd(), '.arthaai-db.json');
const FALLBACK_DB_FILE = path.join(os.tmpdir(), '.arthaai-db.json');
let activeDbFile = PRIMARY_DB_FILE;
let memoryDb: DatabaseState | null = null;

// In-process mutex lock to prevent concurrent race conditions during QR deduction
let isLocked = false;

async function acquireLock(): Promise<void> {
  while (isLocked) {
    await new Promise((r) => setTimeout(r, 15));
  }
  isLocked = true;
}

function releaseLock(): void {
  isLocked = false;
}

export function createOpaqueToken(qrId: string): string {
  const randomBytes = crypto.randomBytes(12).toString('hex');
  return `arth_qr_${qrId.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${randomBytes}`;
}

export function getInitialSeedState(): DatabaseState {
  const now = new Date().toISOString();
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString();

  const alloc1Id = 'alloc-fert-001';
  const parentQrId = 'QR-PARENT-101';
  const childQrId = 'QR-CHILD-102';
  const alloc2Id = 'alloc-seed-002';
  const alloc2QrId = 'QR-PARENT-201';

  return {
    profile: {
      id: 'usr-farmer-01',
      name: 'Ramesh Gowda',
      phone: '+91 98450 11223',
      role: 'FARMER',
      farmerCategory: 'Agriculture',
      language: 'en',
      landSizeAcres: 3.5,
      yieldQuintals: 24,
      roundupCadence: 'EVERY_TX',
      demoModeEnabled: false,
      smsConsentGranted: true,
    },
    portfolio: {
      soilHealthPaise: 40000, // ₹400
      machineryLeasePaise: 25000, // ₹250
      goldBondsPaise: 50000, // ₹500
      corpFundsPaise: 15000, // ₹150
    },
    allocations: [
      {
        id: alloc1Id,
        userId: 'usr-farmer-01',
        schemeCode: 'PM-KISAN-FERT',
        schemeName: 'Nutrient Based Fertilizer Allocation (Kharif)',
        category: 'Agriculture',
        initialAmountPaise: 1000000, // ₹10,000.00
        remainingAmountPaise: 300000, // ₹3,000.00 remaining
        reconciliationStatus: 'CREDIT_MATCHED',
        evidenceSource: 'STATEMENT_IMPORT',
        isDemo: false,
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      },
      {
        id: alloc2Id,
        userId: 'usr-farmer-01',
        schemeCode: 'NFSM-SEED-2026',
        schemeName: 'Certified High-Yield Seed Subsidy',
        category: 'Agriculture',
        initialAmountPaise: 500000, // ₹5,000.00
        remainingAmountPaise: 500000, // ₹5,000.00 remaining
        reconciliationStatus: 'CREDIT_MATCHED',
        evidenceSource: 'STATEMENT_IMPORT',
        isDemo: false,
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
    ],
    qrRecords: [
      {
        id: parentQrId,
        allocationId: alloc1Id,
        parentQrId: null,
        opaqueToken: 'arth_qr_parent_101_9f8a7b6c5d4e',
        schemeName: 'Nutrient Based Fertilizer Allocation (Kharif)',
        category: 'Agriculture',
        allocatedSnapshotPaise: 1000000,
        remainingSnapshotPaise: 0,
        status: 'USED_PARTIAL',
        version: 1,
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        expiresAt: nextMonth,
      },
      {
        id: childQrId,
        allocationId: alloc1Id,
        parentQrId: parentQrId,
        opaqueToken: 'arth_qr_child_102_3c2d1e0f9a8b',
        schemeName: 'Nutrient Based Fertilizer Allocation (Kharif)',
        category: 'Agriculture',
        allocatedSnapshotPaise: 300000, // ₹3,000 active child QR
        remainingSnapshotPaise: 300000,
        status: 'ACTIVE',
        version: 2,
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        expiresAt: nextMonth,
      },
      {
        id: alloc2QrId,
        allocationId: alloc2Id,
        parentQrId: null,
        opaqueToken: 'arth_qr_parent_201_7a6b5c4d3e2f',
        schemeName: 'Certified High-Yield Seed Subsidy',
        category: 'Agriculture',
        allocatedSnapshotPaise: 500000, // ₹5,000 active parent QR
        remainingSnapshotPaise: 500000,
        status: 'ACTIVE',
        version: 1,
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        expiresAt: nextMonth,
      },
    ],
    utilizationLedger: [
      {
        id: 'util-001',
        allocationId: alloc1Id,
        consumedQrId: parentQrId,
        generatedChildQrId: childQrId,
        merchantId: 'merch-agro-01',
        merchantName: 'Cauvery Raitha Kendra (Bellur)',
        category: 'Agriculture',
        amountDeductedPaise: 700000, // ₹7,000 deducted from ₹10,000
        remainingAfterPaise: 300000, // ₹3,000 child QR spawned
        itemDescription: 'NPK Complex & Neem Coated Urea Bags (14 Units)',
        idempotencyKey: 'seed-idem-001',
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    ],
    transactions: [
      {
        id: 'tx-101',
        userId: 'usr-farmer-01',
        amountPaise: 1000000,
        txType: 'CREDIT',
        category: 'Fertilizer Subsidy',
        sourceApp: 'Bank_CSV',
        provenance: 'CSV_STATEMENT',
        roundupSavedPaise: 0,
        description: 'DBT Credit: PM-KISAN-FERT Ref #882910',
        observedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      },
      {
        id: 'tx-102',
        userId: 'usr-farmer-01',
        amountPaise: 700000,
        txType: 'DEBIT',
        category: 'Agriculture Inputs',
        sourceApp: 'Merchant_QR',
        provenance: 'MERCHANT_LEDGER',
        roundupSavedPaise: 0,
        description: 'Merchant QR Utilization: Cauvery Raitha Kendra',
        observedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
      {
        id: 'tx-103',
        userId: 'usr-farmer-01',
        amountPaise: 48800, // ₹488 -> rounds to ₹490 -> saves ₹2 (200 paise)
        txType: 'DEBIT',
        category: 'Groceries & Provisions',
        sourceApp: 'PhonePe',
        provenance: 'CSV_STATEMENT',
        roundupSavedPaise: 200, // ₹2.00
        description: 'UPI Spend: Local Provision Store',
        observedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      },
      {
        id: 'tx-104',
        userId: 'usr-farmer-01',
        amountPaise: 24300, // ₹243 -> rounds to ₹250 -> saves ₹7 (700 paise)
        txType: 'DEBIT',
        category: 'Diesel & Transport',
        sourceApp: 'GPay',
        provenance: 'MANUAL_UNVERIFIED',
        roundupSavedPaise: 700, // ₹7.00
        description: 'Tractor Fuel Top-up',
        observedAt: now,
      },
    ],
    schemes: [
      {
        id: 'SCH-PM-KISAN',
        title: 'PM-KISAN Samman Nidhi',
        authority: 'Ministry of Agriculture & Farmers Welfare, Govt of India',
        category: 'Agriculture',
        minLandAcres: 0.5,
        benefitSummary: '₹6,000 per year in three equal installments of ₹2,000 every 4 months.',
        eligibilityCriteria: ['Small and marginal landholding farmer families', 'Cultivable land record verified'],
        officialUrl: 'https://pmkisan.gov.in',
        lastVerifiedDate: '2026-10-01',
      },
      {
        id: 'SCH-KUSUM',
        title: 'PM-KUSUM Solar Pump Subsidy',
        authority: 'Ministry of New and Renewable Energy (MNRE)',
        category: 'Agriculture',
        minLandAcres: 1.5,
        benefitSummary: 'Up to 60% subsidy on standalone solar agricultural water pumps.',
        eligibilityCriteria: ['Individual farmers or water user associations', 'Valid land ownership & irrigation source'],
        officialUrl: 'https://pmkusum.mnre.gov.in',
        lastVerifiedDate: '2026-09-25',
      },
      {
        id: 'SCH-NLM-POULTRY',
        title: 'National Livestock Mission (Poultry Rural Entrepreneurship)',
        authority: 'Dept of Animal Husbandry & Dairying',
        category: 'Poultry',
        minLandAcres: 0.25,
        benefitSummary: '50% capital subsidy up to ₹25 Lakh for rural poultry hatchery and mother units.',
        eligibilityCriteria: ['Farmers, SHGs, FPOs', 'Training or experience in poultry management'],
        officialUrl: 'https://nlm.udyamimitra.in',
        lastVerifiedDate: '2026-10-05',
      },
      {
        id: 'SCH-PMMSY-FISH',
        title: 'Pradhan Mantri Matsya Sampada Yojana (PMMSY)',
        authority: 'Department of Fisheries, Govt of India',
        category: 'Fisheries',
        minLandAcres: 0.5,
        benefitSummary: '40%–60% financial assistance for new pond construction, biofloc units, and fish feed.',
        eligibilityCriteria: ['Fishers, Fish Farmers, SHGs', 'Own or leased pond/water body'],
        officialUrl: 'https://pmmsy.dof.gov.in',
        lastVerifiedDate: '2026-10-02',
      },
      {
        id: 'SCH-SILK-SAMAGRA',
        title: 'Silk Samagra-2 Mulberry & Rearing House Grant',
        authority: 'Central Silk Board & State Sericulture Dept',
        category: 'Sericulture',
        minLandAcres: 1.0,
        benefitSummary: 'Subsidy up to ₹1.75 Lakh for rearing house construction and chawki rearing equipment.',
        eligibilityCriteria: ['Registered sericulturists with mulberry plantation'],
        officialUrl: 'https://csb.gov.in',
        lastVerifiedDate: '2026-09-19',
      },
      {
        id: 'SCH-MIDH-HORT',
        title: 'Mission for Integrated Development of Horticulture (MIDH)',
        authority: 'Ministry of Agriculture, Department of Horticulture',
        category: 'Horticulture',
        minLandAcres: 1.0,
        benefitSummary: 'Assistance for polyhouse, drip irrigation, tissue culture saplings, and packhouse storage.',
        eligibilityCriteria: ['Individual growers, FPOs, and progressive horticulture farmers'],
        officialUrl: 'https://midh.gov.in',
        lastVerifiedDate: '2026-10-04',
      },
      {
        id: 'SCH-NPDD-DAIRY',
        title: 'National Programme for Dairy Development (NPDD)',
        authority: 'Department of Animal Husbandry and Dairying',
        category: 'Dairy',
        minLandAcres: 0.2,
        benefitSummary: 'Grant support for bulk milk coolers, milking machines, and cattle induction.',
        eligibilityCriteria: ['Dairy cooperative members and rural milk producers'],
        officialUrl: 'https://dahd.nic.in',
        lastVerifiedDate: '2026-10-04',
      },
      {
        id: 'SCH-RGM-CATTLE',
        title: 'Rashtriya Gokul Mission Indigenous Breed Support',
        authority: 'Department of Animal Husbandry and Dairying',
        category: 'Cattle Rearing',
        minLandAcres: 0.5,
        benefitSummary: 'Subsidy for breed improvement, AI technician services, and high-yield cattle shed setup.',
        eligibilityCriteria: ['Cattle rearers and indigenous breed conservationists'],
        officialUrl: 'https://dahd.nic.in/schemes/programmes/rashtriya-gokul-mission',
        lastVerifiedDate: '2026-09-30',
      },
    ],
    auditEvents: [
      {
        id: 'aud-1',
        actorRole: 'MERCHANT',
        action: 'QR_PARTIAL_DEDUCTION',
        targetId: parentQrId,
        details: 'Deducted ₹7,000 from QR-PARENT-101; Spawned active child QR-CHILD-102 with ₹3,000 balance.',
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    ],
    idempotencyKeys: {},
  };
}

export function readDb(): DatabaseState {
  if (memoryDb) {
    return memoryDb;
  }
  try {
    const fileToRead = fs.existsSync(activeDbFile)
      ? activeDbFile
      : fs.existsSync(FALLBACK_DB_FILE)
        ? FALLBACK_DB_FILE
        : null;

    if (!fileToRead) {
      const seed = getInitialSeedState();
      memoryDb = seed;
      writeDb(seed);
      return seed;
    }
    const raw = fs.readFileSync(fileToRead, 'utf-8');
    const state = JSON.parse(raw) as DatabaseState;
    let mutated = false;
    if (!state.portfolio) {
      state.portfolio = {
        soilHealthPaise: 40000,
        machineryLeasePaise: 25000,
        goldBondsPaise: 50000,
        corpFundsPaise: 15000,
      };
      mutated = true;
    }
    if (!state.profile.role) {
      state.profile.role = 'FARMER';
      mutated = true;
    }
    memoryDb = state;
    if (mutated) {
      writeDb(state);
    }
    return state;
  } catch {
    const seed = getInitialSeedState();
    memoryDb = seed;
    return seed;
  }
}

export function writeDb(state: DatabaseState): void {
  memoryDb = state;
  const serialized = JSON.stringify(state, null, 2);
  try {
    fs.writeFileSync(activeDbFile, serialized, 'utf-8');
  } catch {
    try {
      activeDbFile = FALLBACK_DB_FILE;
      fs.writeFileSync(activeDbFile, serialized, 'utf-8');
    } catch {
      // Keep in-memory state when filesystem is strictly read-only
    }
  }
}

export function allocateInvestment(params: {
  fundCategory: 'soilHealth' | 'machineryLease' | 'goldBonds' | 'corpFunds';
  amountRupees: number;
}): { success: boolean; error?: string; portfolio?: DatabaseState['portfolio']; remainingRoundupRupees?: number } {
  const db = readDb();
  const amountPaise = Math.round(params.amountRupees * 100);
  if (amountPaise <= 0) {
    return { success: false, error: 'Enter a valid investment amount.' };
  }

  // Calculate current available round-off savings
  const totalRoundupPaise = db.transactions.reduce((acc, t) => acc + (t.roundupSavedPaise || 0), 0);
  const totalInvestedPaise =
    (db.portfolio.soilHealthPaise || 0) +
    (db.portfolio.machineryLeasePaise || 0) +
    (db.portfolio.goldBondsPaise || 0) +
    (db.portfolio.corpFundsPaise || 0);

  // Allocate into fund
  if (params.fundCategory === 'soilHealth') {
    db.portfolio.soilHealthPaise = (db.portfolio.soilHealthPaise || 0) + amountPaise;
  } else if (params.fundCategory === 'machineryLease') {
    db.portfolio.machineryLeasePaise = (db.portfolio.machineryLeasePaise || 0) + amountPaise;
  } else if (params.fundCategory === 'goldBonds') {
    db.portfolio.goldBondsPaise = (db.portfolio.goldBondsPaise || 0) + amountPaise;
  } else if (params.fundCategory === 'corpFunds') {
    db.portfolio.corpFundsPaise = (db.portfolio.corpFundsPaise || 0) + amountPaise;
  }

  // Append audit event
  const fundNames = {
    soilHealth: 'Soil Health Fund (8.5% est. p.a.)',
    machineryLease: 'Machinery Lease Pool (9.2% est. p.a.)',
    goldBonds: 'Sovereign Gold Bonds (11.4% est. p.a.)',
    corpFunds: 'Rural Infrastructure Corp Fund (7.8% est. p.a.)',
  };
  db.auditEvents.unshift({
    id: `aud-${Date.now()}`,
    actorRole: 'FARMER',
    action: 'VIRTUAL_SAVINGS_INVESTED',
    targetId: params.fundCategory,
    details: `Allocated ₹${params.amountRupees} from Round-Off Locker to ${fundNames[params.fundCategory]}`,
    createdAt: new Date().toISOString(),
  });

  writeDb(db);
  return {
    success: true,
    portfolio: db.portfolio,
    remainingRoundupRupees: Math.max(0, (totalRoundupPaise - totalInvestedPaise - amountPaise) / 100),
  };
}

/**
 * ATOMIC PARENT-CHILD QR DEDUCTION ENGINE
 */
export async function executeAtomicQrDeduction(params: {
  opaqueToken: string;
  amountDeductedPaise: number;
  itemDescription: string;
  merchantName: string;
  idempotencyKey: string;
}): Promise<{
  success: boolean;
  error?: string;
  receipt?: UtilizationEntry;
  consumedQr?: QRRecord;
  newChildQr?: QRRecord | null;
}> {
  await acquireLock();
  try {
    const db = readDb();

    // 1. Check Idempotency Key (prevent double-click / network retry duplicate spend)
    if (db.idempotencyKeys && db.idempotencyKeys[params.idempotencyKey]) {
      const existingReceipt = db.idempotencyKeys[params.idempotencyKey];
      const consumedQr = db.qrRecords.find((q) => q.id === existingReceipt.consumedQrId);
      const newChildQr = existingReceipt.generatedChildQrId
        ? db.qrRecords.find((q) => q.id === existingReceipt.generatedChildQrId) || null
        : null;
      return {
        success: true,
        receipt: existingReceipt,
        consumedQr,
        newChildQr,
      };
    }

    // 2. Locate QR Record by Opaque Token or QR ID
    const tokenCandidate = params.opaqueToken.trim();
    const qrIndex = db.qrRecords.findIndex(
      (q) =>
        q.opaqueToken === tokenCandidate ||
        q.id.toLowerCase() === tokenCandidate.toLowerCase()
    );

    if (qrIndex === -1) {
      return { success: false, error: 'QR reference not found in authoritative ledger.' };
    }

    const targetQr = db.qrRecords[qrIndex];

    // 3. Enforce Single Active QR Rule
    if (targetQr.status !== 'ACTIVE') {
      return {
        success: false,
        error: `QR ${targetQr.id} is already marked ${targetQr.status}. Only the latest active child QR can be scanned.`,
      };
    }

    // 4. Validate Allocation & Positive Deduction Amount
    const allocIndex = db.allocations.findIndex((a) => a.id === targetQr.allocationId);
    if (allocIndex === -1) {
      return { success: false, error: 'Linked subsidy allocation record missing.' };
    }

    const allocation = db.allocations[allocIndex];
    if (params.amountDeductedPaise <= 0) {
      return { success: false, error: 'Deduction amount must be greater than ₹0.' };
    }

    if (params.amountDeductedPaise > allocation.remainingAmountPaise) {
      return {
        success: false,
        error: `Insufficient allocation balance. Available: ₹${(
          allocation.remainingAmountPaise / 100
        ).toLocaleString('en-IN')}`,
      };
    }

    // 5. Perform Atomic State Transition
    const newRemainingPaise = allocation.remainingAmountPaise - params.amountDeductedPaise;
    const nowIso = new Date().toISOString();

    // Mark current QR as inactive
    targetQr.status = newRemainingPaise > 0 ? 'USED_PARTIAL' : 'USED_FULL';
    targetQr.remainingSnapshotPaise = 0;

    // Update allocation remaining balance
    allocation.remainingAmountPaise = newRemainingPaise;

    // 6. Spawn New Active Child QR if positive remainder exists
    let childQr: QRRecord | null = null;
    if (newRemainingPaise > 0) {
      const childSeq = db.qrRecords.length + 101;
      const childId = `QR-CHILD-${childSeq}`;
      childQr = {
        id: childId,
        allocationId: allocation.id,
        parentQrId: targetQr.id,
        opaqueToken: createOpaqueToken(childId),
        schemeName: allocation.schemeName,
        category: allocation.category,
        allocatedSnapshotPaise: newRemainingPaise,
        remainingSnapshotPaise: newRemainingPaise,
        status: 'ACTIVE',
        version: targetQr.version + 1,
        createdAt: nowIso,
        expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      };
      db.qrRecords.push(childQr);
    }

    // 7. Write Utilization Ledger Entry
    const utilizationEntry: UtilizationEntry = {
      id: `util-${Date.now()}`,
      allocationId: allocation.id,
      consumedQrId: targetQr.id,
      generatedChildQrId: childQr ? childQr.id : null,
      merchantId: 'merch-agro-01',
      merchantName: params.merchantName || 'Cauvery Raitha Kendra (Bellur POS)',
      category: allocation.category,
      amountDeductedPaise: params.amountDeductedPaise,
      remainingAfterPaise: newRemainingPaise,
      itemDescription: params.itemDescription || 'Agricultural Input Purchase',
      idempotencyKey: params.idempotencyKey,
      createdAt: nowIso,
    };

    if (!db.utilizationLedger) db.utilizationLedger = [];
    db.utilizationLedger.unshift(utilizationEntry);

    if (!db.idempotencyKeys) db.idempotencyKeys = {};
    db.idempotencyKeys[params.idempotencyKey] = utilizationEntry;

    // 8. Also append to Farmer's Transaction Timeline
    if (!db.transactions) db.transactions = [];
    db.transactions.unshift({
      id: `tx-${Date.now()}`,
      userId: allocation.userId,
      amountPaise: params.amountDeductedPaise,
      txType: 'DEBIT',
      category: `${allocation.category} Subsidy Used`,
      sourceApp: 'Merchant_QR',
      provenance: 'MERCHANT_LEDGER',
      roundupSavedPaise: 0,
      description: `${params.itemDescription} @ ${utilizationEntry.merchantName} (via ${targetQr.id})`,
      observedAt: nowIso,
    });

    // 9. Record Security Audit Event
    if (!db.auditEvents) db.auditEvents = [];
    db.auditEvents.unshift({
      id: `aud-${Date.now()}`,
      actorRole: 'MERCHANT',
      action: childQr ? 'QR_PARTIAL_DEDUCTION_CHILD_SPAWNED' : 'QR_FULL_DEDUCTION_CLOSED',
      targetId: targetQr.id,
      details: `Deducted ₹${params.amountDeductedPaise / 100} from ${targetQr.id}. ${
        childQr
          ? `Spawned new active Child QR ${childQr.id} for ₹${newRemainingPaise / 100}.`
          : 'Allocation fully utilized (₹0 remaining).'
      }`,
      createdAt: nowIso,
    });

    writeDb(db);

    return {
      success: true,
      receipt: utilizationEntry,
      consumedQr: targetQr,
      newChildQr: childQr,
    };
  } finally {
    releaseLock();
  }
}

/**
 * CREATE NEW SUBSIDY ALLOCATION & PARENT QR
 */
export function createSubsidyAllocationWithParentQr(params: {
  schemeName: string;
  category: FarmerCategory;
  amountPaise: number;
  isDemo: boolean;
}): { allocation: SubsidyAllocation; qr: QRRecord } {
  const db = readDb();
  const nowIso = new Date().toISOString();
  const allocId = `alloc-${Date.now()}`;
  const qrSeq = db.qrRecords.length + 101;
  const qrId = `QR-PARENT-${qrSeq}`;

  const allocation: SubsidyAllocation = {
    id: allocId,
    userId: db.profile.id,
    schemeCode: `DBT-${params.category.toUpperCase().slice(0, 4)}-${qrSeq}`,
    schemeName: params.schemeName,
    category: params.category,
    initialAmountPaise: params.amountPaise,
    remainingAmountPaise: params.amountPaise,
    reconciliationStatus: params.isDemo ? 'PAYMENT_REPORTED' : 'CREDIT_MATCHED',
    evidenceSource: params.isDemo ? 'DEMO_SIMULATOR' : 'MANUAL_REPORTED',
    isDemo: params.isDemo,
    createdAt: nowIso,
  };

  const qr: QRRecord = {
    id: qrId,
    allocationId: allocId,
    parentQrId: null,
    opaqueToken: createOpaqueToken(qrId),
    schemeName: params.schemeName,
    category: params.category,
    allocatedSnapshotPaise: params.amountPaise,
    remainingSnapshotPaise: params.amountPaise,
    status: 'ACTIVE',
    version: 1,
    createdAt: nowIso,
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
  };

  db.allocations.unshift(allocation);
  db.qrRecords.push(qr);

  db.transactions.unshift({
    id: `tx-${Date.now()}`,
    userId: db.profile.id,
    amountPaise: params.amountPaise,
    txType: 'CREDIT',
    category: `${params.category} DBT`,
    sourceApp: 'Bank_CSV',
    provenance: params.isDemo ? 'DEMO_SIMULATION' : 'MANUAL_UNVERIFIED',
    roundupSavedPaise: 0,
    description: `${params.isDemo ? '[DEMO] ' : ''}Benefit Allocation: ${params.schemeName}`,
    observedAt: nowIso,
  });

  db.auditEvents.unshift({
    id: `aud-${Date.now()}`,
    actorRole: 'SYSTEM',
    action: 'PARENT_QR_GENERATED',
    targetId: qrId,
    details: `Created Parent QR ${qrId} for ₹${params.amountPaise / 100} (${params.schemeName}).`,
    createdAt: nowIso,
  });

  writeDb(db);
  return { allocation, qr };
}

/**
 * PARSE SMS MESSAGE FOR DBT AND EXPENSES (WITH CONSENT)
 */
export function parseSmsMessage(smsText: string): {
  success: boolean;
  transaction?: FinancialTransaction;
  allocation?: SubsidyAllocation;
  qr?: QRRecord;
  parsedType?: 'DBT_CREDIT' | 'UPI_EXPENSE' | 'UNKNOWN';
  message: string;
} {
  const db = readDb();
  if (!db.profile.smsConsentGranted) {
    return {
      success: false,
      message: 'SMS Parsing requires user consent. Please enable SMS permissions in your Profile.',
    };
  }

  const clean = smsText.trim();
  // Regex pattern matching Indian bank / UPI SMS formats
  // e.g., "Rs 450.00 debited from A/c XX1234 to Merchant via UPI" or "A/c *1234 credited by Rs 2,000.00 for DBT PM-KISAN"
  const amountMatch = clean.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) {
    return {
      success: false,
      parsedType: 'UNKNOWN',
      message: 'Could not extract valid currency amount from message text.',
    };
  }

  const numeric = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (isNaN(numeric) || numeric <= 0) {
    return {
      success: false,
      parsedType: 'UNKNOWN',
      message: 'Extracted amount is invalid.',
    };
  }

  const isCredit = /credited|received|deposit|dbt|subsidy|refund/i.test(clean) && !/debited|spent|paid/i.test(clean);
  const nowIso = new Date().toISOString();

  if (isCredit) {
    // Check if DBT scheme subsidy
    const isSubsidy = /dbt|pm-kisan|kisan|subsidy|scheme|fertilizer|seed/i.test(clean);
    if (isSubsidy) {
      const schemeName = /fertilizer/i.test(clean)
        ? 'Nutrient Based Fertilizer Allocation (Kharif)'
        : /seed/i.test(clean)
        ? 'Certified High-Yield Seed Subsidy'
        : 'PM-KISAN DBT Direct Benefit Transfer';

      const created = createSubsidyAllocationWithParentQr({
        schemeName,
        category: db.profile.farmerCategory,
        amountPaise: Math.round(numeric * 100),
        isDemo: false,
      });

      return {
        success: true,
        allocation: created.allocation,
        qr: created.qr,
        parsedType: 'DBT_CREDIT',
        message: `Parsed DBT Credit of ₹${numeric.toLocaleString('en-IN')} and generated active Parent QR ${created.qr.id}!`,
      };
    } else {
      const tx: FinancialTransaction = {
        id: `tx-${Date.now()}`,
        userId: db.profile.id,
        amountPaise: Math.round(numeric * 100),
        txType: 'CREDIT',
        category: 'General Inflow',
        sourceApp: 'SMS',
        provenance: 'SMS_PARSED',
        roundupSavedPaise: 0,
        description: `SMS Credit Alert: ${clean.slice(0, 80)}`,
        observedAt: nowIso,
      };
      db.transactions.unshift(tx);
      writeDb(db);
      return {
        success: true,
        transaction: tx,
        parsedType: 'DBT_CREDIT',
        message: `Parsed bank credit of ₹${numeric.toLocaleString('en-IN')}`,
      };
    }
  } else {
    // Debit / Expense with ₹10 round-off
    const rounded = Math.ceil(numeric / 10) * 10;
    const saved = rounded - numeric;
    const sourceApp: FinancialTransaction['sourceApp'] = /gpay|google pay/i.test(clean)
      ? 'GPay'
      : /paytm/i.test(clean)
      ? 'Paytm'
      : /phonepe/i.test(clean)
      ? 'PhonePe'
      : 'SMS';

    const tx: FinancialTransaction = {
      id: `tx-${Date.now()}`,
      userId: db.profile.id,
      amountPaise: Math.round(numeric * 100),
      txType: 'DEBIT',
      category: 'Farm & Daily Spend',
      sourceApp,
      provenance: 'SMS_PARSED',
      roundupSavedPaise: Math.round(saved * 100),
      description: `SMS Debit Alert: ${clean.slice(0, 80)}`,
      observedAt: nowIso,
    };
    db.transactions.unshift(tx);
    writeDb(db);

    return {
      success: true,
      transaction: tx,
      parsedType: 'UPI_EXPENSE',
      message: `Parsed expense of ₹${numeric}. Rounded to ₹${rounded} (₹${saved} saved to Virtual Locker)!`,
    };
  }
}
