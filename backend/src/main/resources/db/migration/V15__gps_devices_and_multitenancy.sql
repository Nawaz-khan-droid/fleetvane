-- V15: GPS Devices (Traccar Client linking) & Multi-Tenancy column alignment

CREATE TABLE IF NOT EXISTS gps_devices (
    id                    BIGSERIAL        PRIMARY KEY,
    company_id            BIGINT           NOT NULL,
    driver_id             BIGINT           UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    device_name           VARCHAR(100)     NOT NULL,
    gps_device_identifier VARCHAR(128)     NOT NULL UNIQUE,
    last_latitude         DOUBLE PRECISION,
    last_longitude        DOUBLE PRECISION,
    last_speed            DOUBLE PRECISION,
    last_accuracy         DOUBLE PRECISION,
    last_heading          DOUBLE PRECISION DEFAULT 0.0,
    last_location_update  TIMESTAMP,
    created_at            TIMESTAMP        NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMP        NOT NULL DEFAULT NOW(),
    created_by            VARCHAR(255),
    updated_by            VARCHAR(255),
    version               BIGINT           NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_gps_devices_company_id ON gps_devices(company_id);
CREATE INDEX IF NOT EXISTS idx_gps_devices_identifier ON gps_devices(gps_device_identifier);
CREATE INDEX IF NOT EXISTS idx_gps_devices_driver_id ON gps_devices(driver_id);

-- Ensure multi-tenant company_id exists across driver, shift, incident, and telemetry tables
ALTER TABLE driver_profiles ADD COLUMN IF NOT EXISTS company_id BIGINT;
ALTER TABLE driver_shifts ADD COLUMN IF NOT EXISTS company_id BIGINT;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS company_id BIGINT;
ALTER TABLE gps_events ADD COLUMN IF NOT EXISTS company_id BIGINT;

-- Backfill company_id using ANSI SQL correlated subqueries (compatible with both PostgreSQL and H2)
UPDATE driver_profiles dp
SET company_id = (SELECT u.company_id FROM users u WHERE u.id = dp.user_id)
WHERE dp.company_id IS NULL;

UPDATE driver_shifts ds
SET company_id = (SELECT u.company_id FROM users u WHERE u.id = ds.driver_id)
WHERE ds.company_id IS NULL;

UPDATE incident_reports ir
SET company_id = (SELECT u.company_id FROM users u WHERE u.id = ir.driver_id)
WHERE ir.company_id IS NULL;

UPDATE gps_events ge
SET company_id = (SELECT v.company_id FROM vehicles v WHERE v.id = ge.vehicle_id)
WHERE ge.company_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_driver_profiles_company_id ON driver_profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_driver_shifts_company_id ON driver_shifts(company_id);
CREATE INDEX IF NOT EXISTS idx_incident_reports_company_id ON incident_reports(company_id);
CREATE INDEX IF NOT EXISTS idx_gps_events_company_id ON gps_events(company_id);
