package com.fleetvane.tracking.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TelemetryRetentionCleanupJobTest {

    @Mock
    private JdbcTemplate jdbcTemplate;

    @Test
    void purgeOlderThanDeletesEventsPastConfiguredRetentionDays() {
        Instant now = Instant.parse("2026-12-15T12:00:00Z");
        when(jdbcTemplate.update(contains("DELETE FROM gps_events"), any(Timestamp.class))).thenReturn(14);
        when(jdbcTemplate.update(contains("DELETE FROM refresh_tokens"), any(Timestamp.class))).thenReturn(3);

        TelemetryRetentionCleanupJob job = new TelemetryRetentionCleanupJob(jdbcTemplate, 30);
        int deleted = job.purgeOlderThan(now);

        assertEquals(14, deleted);
        assertEquals(30, job.getRetentionDays());
        verify(jdbcTemplate).update("DELETE FROM gps_events WHERE recorded_at < ?", Timestamp.from(now.minus(30, ChronoUnit.DAYS)));
        verify(jdbcTemplate).update("DELETE FROM refresh_tokens WHERE expires_at < ?", Timestamp.from(now.minus(1, ChronoUnit.DAYS)));
    }
}
