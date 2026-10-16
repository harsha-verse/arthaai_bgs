-- ArthaAI Production PostgreSQL + pgvector Schema Migration (db/schema.sql)
-- Enforces integer paise math, zero-PII QR tokens, and single active QR per allocation invariant.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Users & Profiles
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(15) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('FARMER', 'MERCHANT', 'ADMIN')),
  farmer_category VARCHAR(40) DEFAULT 'Agriculture'
    CHECK (farmer_category IN ('Agriculture', 'Poultry', 'Fisheries', 'Sericulture', 'Horticulture', 'Dairy', 'Cattle Rearing')),
  language VARCHAR(10) DEFAULT 'en' CHECK (language IN ('en', 'hi', 'kn', 'te', 'ta')),
  land_size_acres NUMERIC(6,2) DEFAULT 2.50,
  yield_quintals NUMERIC(8,2) DEFAULT 18.00,
  sms_consent_granted BOOLEAN DEFAULT TRUE,
  is_demo BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tracked Subsidy Allocations (Application Ledger, NOT Bank Custody)
CREATE TABLE IF NOT EXISTS subsidy_allocations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_code VARCHAR(50) NOT NULL,
  scheme_name VARCHAR(160) NOT NULL,
  category VARCHAR(40) NOT NULL,
  initial_amount_paise BIGINT NOT NULL CHECK (initial_amount_paise > 0),
  remaining_amount_paise BIGINT NOT NULL CHECK (remaining_amount_paise >= 0),
  reconciliation_status VARCHAR(30) NOT NULL DEFAULT 'CREDIT_MATCHED'
    CHECK (reconciliation_status IN ('EXPECTED', 'PAYMENT_REPORTED', 'CREDIT_MATCHED', 'NEEDS_REVIEW', 'UNVERIFIED')),
  evidence_source VARCHAR(40) NOT NULL DEFAULT 'STATEMENT_IMPORT',
  is_demo BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Parent-Child QR Lineage Records (Opaque Reference Only)
CREATE TABLE IF NOT EXISTS qr_records (
  id VARCHAR(40) PRIMARY KEY,
  allocation_id UUID NOT NULL REFERENCES subsidy_allocations(id) ON DELETE CASCADE,
  parent_qr_id VARCHAR(40) REFERENCES qr_records(id),
  opaque_token VARCHAR(120) UNIQUE NOT NULL,
  opaque_token_hash VARCHAR(128) UNIQUE NOT NULL,
  allocated_snapshot_paise BIGINT NOT NULL,
  remaining_snapshot_paise BIGINT NOT NULL,
  status VARCHAR(25) NOT NULL CHECK (status IN ('ACTIVE', 'USED_PARTIAL', 'USED_FULL', 'EXPIRED', 'REVOKED')),
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

-- CRITICAL INVARIANT: At most ONE Active QR per Subsidy Allocation at any instant
CREATE UNIQUE INDEX IF NOT EXISTS idx_single_active_qr_per_allocation
  ON qr_records (allocation_id)
  WHERE status = 'ACTIVE';

-- 4. Merchant Utilization Ledger (Append-Only Audit Trail)
CREATE TABLE IF NOT EXISTS utilization_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  allocation_id UUID NOT NULL REFERENCES subsidy_allocations(id),
  consumed_qr_id VARCHAR(40) NOT NULL REFERENCES qr_records(id),
  generated_child_qr_id VARCHAR(40) REFERENCES qr_records(id),
  merchant_id UUID NOT NULL REFERENCES users(id),
  merchant_name VARCHAR(140) NOT NULL,
  amount_deducted_paise BIGINT NOT NULL CHECK (amount_deducted_paise > 0),
  remaining_after_paise BIGINT NOT NULL CHECK (remaining_after_paise >= 0),
  item_description VARCHAR(255) NOT NULL,
  idempotency_key VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. General Financial Transactions & Round-Up Savings
CREATE TABLE IF NOT EXISTS financial_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  amount_paise BIGINT NOT NULL,
  tx_type VARCHAR(15) NOT NULL CHECK (tx_type IN ('CREDIT', 'DEBIT')),
  category VARCHAR(60) NOT NULL,
  source_app VARCHAR(40) NOT NULL CHECK (source_app IN ('PhonePe', 'GPay', 'Paytm', 'Bank_CSV', 'Merchant_QR', 'SMS', 'Manual')),
  provenance VARCHAR(40) NOT NULL CHECK (provenance IN ('MANUAL_UNVERIFIED', 'CSV_STATEMENT', 'MERCHANT_LEDGER', 'DEMO_SIMULATION', 'SMS_PARSED')),
  roundup_saved_paise BIGINT NOT NULL DEFAULT 0,
  description VARCHAR(255),
  observed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. RAG Scheme Catalog & Vector Chunks
CREATE TABLE IF NOT EXISTS schemes_catalog (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  authority VARCHAR(160) NOT NULL,
  category VARCHAR(40) NOT NULL,
  min_land_acres NUMERIC(5,2) DEFAULT 0,
  benefit_summary TEXT NOT NULL,
  eligibility_text TEXT NOT NULL,
  official_url TEXT NOT NULL,
  last_verified_date DATE NOT NULL,
  embedding vector(768)
);
