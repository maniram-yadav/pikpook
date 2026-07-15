-- Migration: 004_add_email_verification
-- Adds signup email-verification support: new accounts must confirm a
-- one-time code sent to their email before they're allowed to log in.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email_verification_otp VARCHAR(6),
  ADD COLUMN IF NOT EXISTS email_verification_otp_expires TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_users_email_verification_otp
  ON users (email_verification_otp)
  WHERE email_verification_otp IS NOT NULL;

INSERT INTO schema_migrations (version)
VALUES ('004_add_email_verification')
ON CONFLICT (version) DO NOTHING;
