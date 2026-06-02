-- Migration: Update integration types — remove sms/telegram, add google_sheets
ALTER TABLE integrations DROP CONSTRAINT IF EXISTS integrations_type_check;

UPDATE integrations SET type = 'google_sheets' WHERE type = 'google_forms';
DELETE FROM integrations WHERE type IN ('sms', 'telegram');

ALTER TABLE integrations
  ADD CONSTRAINT integrations_type_check
  CHECK (type IN ('1c', 'email', 'webhook', 'google_sheets'));
