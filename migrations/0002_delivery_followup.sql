-- Mark manual follow-up without claiming acceptance by Resend.
ALTER TABLE deliveries ADD COLUMN resolved_at INTEGER;
ALTER TABLE deliveries ADD COLUMN uncertain INTEGER NOT NULL DEFAULT 0 CHECK (uncertain IN (0,1));
UPDATE deliveries SET uncertain=1 WHERE attempts>0 AND state='queued';
DROP TABLE alert_status;
