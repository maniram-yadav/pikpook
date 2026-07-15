-- Migration: 003_rename_reset_password_to_otp
-- The forgot-password flow now emails a 6-digit OTP instead of a link token.
-- Rename the columns that store it so the schema reflects that.

ALTER TABLE users RENAME COLUMN reset_password_token TO reset_password_otp;
ALTER TABLE users RENAME COLUMN reset_password_expires TO reset_password_otp_expires;

ALTER TABLE users ALTER COLUMN reset_password_otp TYPE VARCHAR(6);

DROP INDEX IF EXISTS idx_users_reset_password_token;

CREATE INDEX IF NOT EXISTS idx_users_reset_password_otp
  ON users (reset_password_otp)
  WHERE reset_password_otp IS NOT NULL;

INSERT INTO schema_migrations (version)
VALUES ('003_rename_reset_password_to_otp')
ON CONFLICT (version) DO NOTHING;
