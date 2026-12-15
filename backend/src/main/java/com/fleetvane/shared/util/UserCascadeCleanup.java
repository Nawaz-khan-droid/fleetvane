package com.fleetvane.shared.util;

import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Shared FK-safe cascade cleanup for user and non-demo tenant deletions
 * so Danger Zone self-deletion and Admin user deletion leave zero orphaned
 * Traccar device identifiers, saved routes, or GPS telemetry rows.
 */
public final class UserCascadeCleanup {

    private UserCascadeCleanup() {}

    public static void cleanupUserDependencies(JdbcTemplate jdbcTemplate, Long userId) {
        if (jdbcTemplate == null || userId == null) {
            return;
        }
        jdbcTemplate.update("DELETE FROM gps_devices WHERE driver_id = ?", userId);
        jdbcTemplate.update("UPDATE shipments SET driver_id = NULL WHERE driver_id = ?", userId);
        jdbcTemplate.update("DELETE FROM gps_events WHERE driver_id = ?", userId);
        jdbcTemplate.update("DELETE FROM driver_shifts WHERE driver_id = ?", userId);
        jdbcTemplate.update("DELETE FROM incident_reports WHERE driver_id = ?", userId);
        jdbcTemplate.update("UPDATE incident_reports SET shipment_id = NULL WHERE shipment_id IN (SELECT id FROM shipments WHERE client_id = ?)", userId);
        jdbcTemplate.update("DELETE FROM shipments WHERE client_id = ?", userId);
        jdbcTemplate.update("DELETE FROM driver_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM optimization_jobs WHERE requested_by = ?", userId);
        jdbcTemplate.update("DELETE FROM invitation_tokens WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
    }

    public static void cleanupOrphanedCompany(
            JdbcTemplate jdbcTemplate,
            Long companyId,
            Long deletedUserId,
            boolean wipeIfLastManager) {
        if (jdbcTemplate == null || companyId == null) {
            return;
        }
        Boolean isDemo = jdbcTemplate.queryForObject(
                "SELECT is_demo FROM companies WHERE id = ?", Boolean.class, companyId);
        if (Boolean.TRUE.equals(isDemo)) {
            return;
        }

        boolean shouldWipe = false;
        if (wipeIfLastManager) {
            Integer remainingManagers = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM users WHERE company_id = ? AND UPPER(role) = 'MANAGER' AND id <> ?",
                    Integer.class, companyId, deletedUserId);
            shouldWipe = (remainingManagers == null || remainingManagers == 0);
        } else {
            Integer remainingUsers = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM users WHERE company_id = ? AND id <> ?",
                    Integer.class, companyId, deletedUserId);
            Integer remainingShipments = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM shipments WHERE transport_company_id = ?",
                    Integer.class, companyId);
            shouldWipe = (remainingUsers == null || remainingUsers == 0)
                    && (remainingShipments == null || remainingShipments == 0);
        }

        if (!shouldWipe) {
            return;
        }

        jdbcTemplate.update("UPDATE incident_reports SET shipment_id = NULL WHERE shipment_id IN (SELECT id FROM shipments WHERE transport_company_id = ?)", companyId);
        jdbcTemplate.update("DELETE FROM incident_reports WHERE company_id = ?", companyId);
        jdbcTemplate.update("UPDATE shipments SET vehicle_id = NULL WHERE vehicle_id IN (SELECT id FROM vehicles WHERE company_id = ?)", companyId);
        jdbcTemplate.update("DELETE FROM shipments WHERE transport_company_id = ?", companyId);
        jdbcTemplate.update("DELETE FROM gps_events WHERE company_id = ? OR vehicle_id IN (SELECT id FROM vehicles WHERE company_id = ?)", companyId, companyId);
        jdbcTemplate.update("DELETE FROM gps_devices WHERE company_id = ?", companyId);
        jdbcTemplate.update("DELETE FROM driver_shifts WHERE company_id = ?", companyId);
        jdbcTemplate.update("DELETE FROM driver_profiles WHERE company_id = ?", companyId);
        jdbcTemplate.update("DELETE FROM vehicles WHERE company_id = ?", companyId);
        jdbcTemplate.update("DELETE FROM depots WHERE company_id = ?", companyId);

        if (wipeIfLastManager) {
            jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id IN (SELECT id FROM users WHERE company_id = ? AND id <> ?)", companyId, deletedUserId);
            jdbcTemplate.update("DELETE FROM invitation_tokens WHERE user_id IN (SELECT id FROM users WHERE company_id = ? AND id <> ?)", companyId, deletedUserId);
            jdbcTemplate.update("DELETE FROM optimization_jobs WHERE requested_by IN (SELECT id FROM users WHERE company_id = ? AND id <> ?)", companyId, deletedUserId);
            jdbcTemplate.update("DELETE FROM users WHERE company_id = ? AND id <> ?", companyId, deletedUserId);
        }

        jdbcTemplate.update("DELETE FROM companies WHERE id = ?", companyId);
    }
}
