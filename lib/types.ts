export type UserRole = 'FARMER' | 'MERCHANT' | 'ADMIN';

export type FarmerCategory =
  | 'Agriculture'
  | 'Poultry'
  | 'Fisheries'
  | 'Sericulture'
  | 'Horticulture'
  | 'Dairy'
  | 'Cattle Rearing';

export type SupportedLanguage = 'en' | 'hi' | 'kn' | 'te' | 'ta';

export type QRStatus = 'ACTIVE' | 'USED_PARTIAL' | 'USED_FULL' | 'EXPIRED' | 'REVOKED';

export interface QRRecord {
  id: string;
  allocationId: string;
  parentQrId: string | null;
  opaqueToken: string; // Cryptographic reference without PII or raw trusted balance
  schemeName: string;
  category: FarmerCategory;
  allocatedSnapshotPaise: number;
  remainingSnapshotPaise: number;
  status: QRStatus;
  version: number;
  createdAt: string;
  expiresAt: string;
}

export interface SubsidyAllocation {
  id: string;
  userId: string;
  schemeCode: string;
  schemeName: string;
  category: FarmerCategory;
  initialAmountPaise: number;
  remainingAmountPaise: number;
  reconciliationStatus: 'EXPECTED' | 'PAYMENT_REPORTED' | 'CREDIT_MATCHED' | 'NEEDS_REVIEW' | 'UNVERIFIED';
  evidenceSource: 'STATEMENT_IMPORT' | 'MANUAL_REPORTED' | 'DEMO_SIMULATOR' | 'SMS_PARSED';
  isDemo: boolean;
  createdAt: string;
}

export interface UtilizationEntry {
  id: string;
  allocationId: string;
  consumedQrId: string;
  generatedChildQrId: string | null;
  merchantId: string;
  merchantName: string;
  category: FarmerCategory;
  amountDeductedPaise: number;
  remainingAfterPaise: number;
  itemDescription: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface FinancialTransaction {
  id: string;
  userId: string;
  amountPaise: number;
  txType: 'CREDIT' | 'DEBIT';
  category: string;
  sourceApp: 'PhonePe' | 'GPay' | 'Paytm' | 'Bank_CSV' | 'Merchant_QR' | 'SMS' | 'Manual';
  provenance: 'MANUAL_UNVERIFIED' | 'CSV_STATEMENT' | 'MERCHANT_LEDGER' | 'DEMO_SIMULATION' | 'SMS_PARSED';
  roundupSavedPaise: number;
  description: string;
  observedAt: string;
}

export interface SchemeDocument {
  id: string;
  title: string;
  authority: string;
  category: FarmerCategory;
  minLandAcres: number;
  benefitSummary: string;
  eligibilityCriteria: string[];
  officialUrl: string;
  lastVerifiedDate: string;
}

export interface AuditEvent {
  id: string;
  actorRole: 'FARMER' | 'MERCHANT' | 'ADMIN' | 'SYSTEM';
  action: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface InvestmentPortfolio {
  soilHealthPaise: number;
  machineryLeasePaise: number;
  goldBondsPaise: number;
  corpFundsPaise: number;
}

export interface DatabaseState {
  profile: {
    id: string;
    name: string;
    phone: string;
    role: UserRole;
    farmerCategory: FarmerCategory;
    language: SupportedLanguage;
    landSizeAcres: number;
    yieldQuintals: number;
    roundupCadence: 'EVERY_TX' | 'DAILY' | 'WEEKLY';
    demoModeEnabled: boolean;
    smsConsentGranted: boolean;
  };
  portfolio: InvestmentPortfolio;
  allocations: SubsidyAllocation[];
  qrRecords: QRRecord[];
  utilizationLedger: UtilizationEntry[];
  transactions: FinancialTransaction[];
  schemes: SchemeDocument[];
  auditEvents: AuditEvent[];
  idempotencyKeys: Record<string, UtilizationEntry>;
}

export interface RagScheme {
  id: string;
  name: string;
  slug: string;
  level: 'Central Government' | 'State / UT Government';
  stateMinistry: string;
  applicationMode: string;
  tags: string[];
  description: string;
  eligibilityCriteria: string;
  eligibilityGeneral?: string;
  exclusions?: string;
  benefits: string;
  applicationProcess: string;
  documentsRequired?: string;
  faqs?: string;
  officialLink: string;
  mySchemeUrl: string;
  score?: number;
  rank?: number;
  matchPercent?: number;
  keywordHits?: number;
  matchedKeywords?: string[];
}

export interface RagSearchResult {
  question: string;
  state: string;
  category?: string;
  count: number;
  schemes: RagScheme[];
  source: string;
  timestamp: string;
}
