package com.fleetvane.tracking.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Periodically purges aged GPS telemetry breadcrumbs and expired refresh tokens
 * to keep Supabase PostgreSQL free-tier storage bounded and prevent stale location retention.
 */
@Service
public class TelemetryRetentionCleanupJob {

    private static final Logger log = LoggerFactory.getLogger(TelemetryRetentionCleanupJob.class);

    private final JdbcTemplate jdbcTemplate;
    private final int retentionDays;

    public TelemetryRetentionCleanupJob(
            JdbcTemplate jdbcTemplate,
            @Value("${fleetvane.retention.gps-events-days:${GPS_EVENTS_RETENTION_DAYS:30}}") int retentionDays) {
        this.jdbcTemplate = jdbcTemplate;
        this.retentionDays = Math.max(1, retentionDays);
    }

    @Scheduled(initialDelayString = "PT2M", fixedDelayString = "PT6H")
    @Transactional
    public void purgeExpiredTelemetry() {
        purgeOlderThan(Instant.now());
    }

    int purgeOlderThan(Instant now) {
        Timestamp telemetryCutoff = Timestamp.from(now.minus(retentionDays, ChronoUnit.DAYS));
        Timestamp expiredTokenCutoff = Timestamp.from(now.minus(1, ChronoUnit.DAYS));

        int deletedEvents = jdbcTemplate.update(
                "DELETE FROM gps_events WHERE recorded_at < ?",
                telemetryCutoff
        );
        int deletedRefreshTokens = jdbcTemplate.update(
                "DELETE FROM refresh_tokens WHERE expires_at < ?",
                expiredTokenCutoff
        );

        if (deletedEvents > 0 || deletedRefreshTokens > 0) {
            log.info("Retention cleanup complete (>{}d): deleted {} gps_events rows and {} expired refresh_tokens.",
                    retentionDays, deletedEvents, deletedRefreshTokens);
        }
        return deletedEvents;
    }

    public int getRetentionDays() {
        return retentionDays;
    }
}
