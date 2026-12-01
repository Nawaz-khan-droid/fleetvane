-- V17: Backfill orphan legacy manager company_id (e.g., John@company.com ID 36)
--      and add configurable resource limits (default 20) to companies.

-- 1. Create real TRANSPORT company rows for any MANAGER missing a valid company row
INSERT INTO companies (name, type, status, is_demo, created_by, created_at, updated_at, version)
SELECT
    CASE
        WHEN u.name IS NOT NULL AND TRIM(u.name) <> '' THEN TRIM(u.name) || ' Transport'
        ELSE 'Transport #' || CAST(u.id AS VARCHAR(32))
    END,
    'TRANSPORT',
    'ACTIVE',
    FALSE,
    'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64)),
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    0
FROM users u
WHERE UPPER(u.role) = 'MANAGER'
  AND (
      u.company_id IS NULL
      OR NOT EXISTS (SELECT 1 FROM companies c WHERE c.id = u.company_id)
  );

-- 2. Re-point any child tenant records carrying the orphaned legacy company_id
UPDATE vehicles v
SET company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = v.company_id
    LIMIT 1
)
WHERE v.company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = v.company_id
  );

UPDATE driver_profiles dp
SET company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = dp.company_id
    LIMIT 1
)
WHERE dp.company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = dp.company_id
  );

UPDATE gps_devices gd
SET company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = gd.company_id
    LIMIT 1
)
WHERE gd.company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = gd.company_id
  );

UPDATE shipments s
SET transport_company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = s.transport_company_id
    LIMIT 1
)
WHERE s.transport_company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = s.transport_company_id
  );

UPDATE incident_reports ir
SET company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = ir.company_id
    LIMIT 1
)
WHERE ir.company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = ir.company_id
  );

UPDATE driver_shifts ds
SET company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = ds.company_id
    LIMIT 1
)
WHERE ds.company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = ds.company_id
  );

UPDATE gps_events ge
SET company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = ge.company_id
    LIMIT 1
)
WHERE ge.company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = ge.company_id
  );

UPDATE depots d
SET company_id = (
    SELECT c.id FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = d.company_id
    LIMIT 1
)
WHERE d.company_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM users u
    JOIN companies c ON c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    WHERE u.company_id = d.company_id
  );

-- 3. Update the manager users themselves to point to their new real company_id
UPDATE users u
SET company_id = (
    SELECT c.id FROM companies c
    WHERE c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
    LIMIT 1
)
WHERE EXISTS (
    SELECT 1 FROM companies c
    WHERE c.created_by = 'V17_BACKFILL:' || CAST(u.id AS VARCHAR(64))
);

-- 4. Add configurable company resource quotas (default 20)
ALTER TABLE companies ADD COLUMN IF NOT EXISTS max_vehicles INT NOT NULL DEFAULT 20;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS max_drivers  INT NOT NULL DEFAULT 20;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS max_devices  INT NOT NULL DEFAULT 20;

ALTER TABLE companies DROP CONSTRAINT IF EXISTS chk_companies_max_vehicles;
ALTER TABLE companies ADD CONSTRAINT chk_companies_max_vehicles CHECK (max_vehicles >= 0);

ALTER TABLE companies DROP CONSTRAINT IF EXISTS chk_companies_max_drivers;
ALTER TABLE companies ADD CONSTRAINT chk_companies_max_drivers CHECK (max_drivers >= 0);

ALTER TABLE companies DROP CONSTRAINT IF EXISTS chk_companies_max_devices;
ALTER TABLE companies ADD CONSTRAINT chk_companies_max_devices CHECK (max_devices >= 0);
