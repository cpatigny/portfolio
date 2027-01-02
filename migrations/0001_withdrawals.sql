CREATE TABLE withdrawals (
  id TEXT PRIMARY KEY NOT NULL,
  request_key TEXT NOT NULL UNIQUE,
  received INTEGER NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  contract TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  declaration TEXT NOT NULL
);
CREATE INDEX recent_address ON withdrawals(email, received);
CREATE INDEX recent_requests ON withdrawals(received);

CREATE TABLE deliveries (
  withdrawal_id TEXT NOT NULL REFERENCES withdrawals(id) ON DELETE CASCADE,
  recipient TEXT NOT NULL CHECK(recipient IN ('customer','owner')),
  state TEXT NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','accepted','manual')),
  due INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  provider_id TEXT,
  PRIMARY KEY(withdrawal_id,recipient)
);
CREATE INDEX due_mail ON deliveries(state,due);
-- Both jobs are created in the same transaction as the declaration.
CREATE TRIGGER enqueue AFTER INSERT ON withdrawals BEGIN
  INSERT INTO deliveries(withdrawal_id,recipient,due,state)
  VALUES (NEW.id,'customer',NEW.received,
    CASE WHEN (SELECT count(*) FROM withdrawals WHERE email=NEW.email AND received>=NEW.received-3600000)>3
    THEN 'manual' ELSE 'queued' END),
    (NEW.id,'owner',NEW.received,'queued');
  -- Preserve declarations even when a burst threatens the daily mail quota.
  UPDATE deliveries SET state='manual' WHERE withdrawal_id=NEW.id
    AND (SELECT count(*) FROM withdrawals WHERE received>=NEW.received-86400000)>40;
END;
CREATE TABLE alert_status (id INTEGER PRIMARY KEY, last_sent INTEGER NOT NULL);
