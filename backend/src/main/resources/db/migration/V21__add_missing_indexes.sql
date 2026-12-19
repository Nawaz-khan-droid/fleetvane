-- V21: Add missing indexes for multi-tenant filtering and cascade deletes
CREATE INDEX IF NOT EXISTS idx_users_company_id ON users(company_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_company_id ON vehicles(company_id);
CREATE INDEX IF NOT EXISTS idx_depots_company_id ON depots(company_id);
CREATE INDEX IF NOT EXISTS idx_gps_events_driver_id ON gps_events(driver_id);
