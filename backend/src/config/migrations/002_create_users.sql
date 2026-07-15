-- Migration: 002_create_users
-- Creates the users table for the PostgreSQL user-storage backend.
-- This is an alternative to the MongoDB `users` collection (see User.model.ts);
-- selected at runtime via DB_PROVIDER=postgres.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ──────────────────────────────────────────────────────────────────────────────
-- users
-- ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                      UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

  email                   VARCHAR(255) UNIQUE NOT NULL,
  password_hash           VARCHAR(255) NOT NULL,
  name                    VARCHAR(255) NOT NULL,

  role                    VARCHAR(20)  NOT NULL DEFAULT 'user'
                          CHECK (role IN ('user', 'admin')),

  token_balance           INTEGER      NOT NULL DEFAULT 0,

  -- Linked OAuth identities, e.g. [{ "provider": "google", "providerId": "..." }]
  oauth_providers         JSONB        NOT NULL DEFAULT '[]',

  refresh_token           TEXT,
  reset_password_token    VARCHAR(255),
  reset_password_expires  TIMESTAMPTZ,

  is_active               BOOLEAN      NOT NULL DEFAULT TRUE,

  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────────────────────────
-- Indexes
-- ──────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_email
  ON users (email);

CREATE INDEX IF NOT EXISTS idx_users_reset_password_token
  ON users (reset_password_token)
  WHERE reset_password_token IS NOT NULL;

-- ──────────────────────────────────────────────────────────────────────────────
-- Auto-update updated_at (fn_set_updated_at defined in 001_create_payment_transactions)
-- ──────────────────────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_users_updated_at ON users;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION fn_set_updated_at();

INSERT INTO schema_migrations (version)
VALUES ('002_create_users')
ON CONFLICT (version) DO NOTHING;
