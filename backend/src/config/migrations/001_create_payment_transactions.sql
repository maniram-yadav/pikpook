-- Migration: 001_create_payment_transactions
-- Creates the payment_transactions table for custom transaction history
-- Designed for Google Cloud SQL PostgreSQL

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ──────────────────────────────────────────────────────────────────────────────
-- payment_transactions
-- ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payment_transactions (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Idempotency key generated before the payment intent is created so we can
  -- safely retry initiations and correlate webhook events back to the record.
  idempotency_key      VARCHAR(255) UNIQUE NOT NULL,

  -- The application user who initiated this transaction.
  user_id              VARCHAR(255) NOT NULL,

  -- Transaction classification.
  type    VARCHAR(50) NOT NULL
          CHECK (type IN ('recharge', 'deduction', 'refund', 'credit', 'adjustment')),

  -- Lifecycle status; starts at 'pending' and advances via webhook.
  status  VARCHAR(50) NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded')),

  -- Financial amounts.
  amount_usd           NUMERIC(10, 4),
  tokens               INTEGER,

  -- Payment provider details filled in when the payment intent is created.
  payment_provider     VARCHAR(50),
  payment_id           VARCHAR(255),
  payment_intent_id    VARCHAR(255),
  package_id           VARCHAR(100),

  -- Human-readable description for the transaction history UI.
  description          TEXT        NOT NULL,

  -- Arbitrary structured data: package details, provider response, etc.
  metadata             JSONB       NOT NULL DEFAULT '{}',

  -- Webhook receipt tracking.
  webhook_received_at  TIMESTAMPTZ,
  webhook_payload      JSONB,

  -- Error info when status = 'failed'.
  error_message        TEXT,

  -- Originating IP for audit purposes.
  ip_address           VARCHAR(45),

  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────────────────────────
-- Indexes
-- ──────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_pt_user_id
  ON payment_transactions (user_id);

CREATE INDEX IF NOT EXISTS idx_pt_idempotency_key
  ON payment_transactions (idempotency_key);

CREATE INDEX IF NOT EXISTS idx_pt_payment_id
  ON payment_transactions (payment_id)
  WHERE payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pt_payment_intent_id
  ON payment_transactions (payment_intent_id)
  WHERE payment_intent_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pt_status
  ON payment_transactions (status);

CREATE INDEX IF NOT EXISTS idx_pt_user_created
  ON payment_transactions (user_id, created_at DESC);

-- ──────────────────────────────────────────────────────────────────────────────
-- Auto-update updated_at
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pt_updated_at ON payment_transactions;

CREATE TRIGGER trg_pt_updated_at
  BEFORE UPDATE ON payment_transactions
  FOR EACH ROW
  EXECUTE FUNCTION fn_set_updated_at();

-- ──────────────────────────────────────────────────────────────────────────────
-- schema_migrations bookkeeping table (idempotent runner support)
-- ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS schema_migrations (
  version     VARCHAR(255) PRIMARY KEY,
  applied_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO schema_migrations (version)
VALUES ('001_create_payment_transactions')
ON CONFLICT (version) DO NOTHING;
