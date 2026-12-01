package com.fleetvane.simulation.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Lifecycle contract for the pure in-memory simulation engine:
 * start (idempotent, seeds in-memory fleet + schedules ticks),
 * stop (idempotent, clears in-memory fleet), and zero real-DB writes.
 */
@ExtendWith(MockitoExtension.class)
class SimulationServiceTest {

    @Mock private com.fleetvane.fleet.repository.VehicleRepository vehicleRepository;
    @Mock private com.fleetvane.shipment.repository.ShipmentRepository shipmentRepository;
    @Mock private com.fleetvane.tracking.repository.GpsEventRepository gpsEventRepository;
    @Mock private ScheduledExecutorService executor;

    private SimulationService service;

    @BeforeEach
    void setUp() {
        service = new SimulationService(vehicleRepository, shipmentRepository, gpsEventRepository);
    }

    @Test
    @DisplayName("start: seeds in-memory fleet without touching real DB repositories")
    void startSeedsInMemoryAndSchedules() {
        service.start(executor);

        assertThat(service.isRunning()).isTrue();
        assertThat(service.getSimulatedVehicles()).hasSize(5);
        verifyNoInteractions(vehicleRepository, shipmentRepository, gpsEventRepository);
        verify(executor).scheduleAtFixedRate(any(Runnable.class), eq(2L), eq(5L), eq(TimeUnit.SECONDS));
    }

    @Test
    @DisplayName("start while running is a no-op (no double scheduler)")
    void startIsIdempotent() {
        service.start(executor);
        service.start(executor);

        verify(executor, times(1)).scheduleAtFixedRate(any(Runnable.class), anyLong(), anyLong(), any());
    }

    @Test
    @DisplayName("stop shuts the scheduler down and clears simulated vehicles")
    void stopShutsDown() {
        service.start(executor);
        assertThat(service.getSimulatedVehicles()).isNotEmpty();

        service.stop();

        assertThat(service.isRunning()).isFalse();
        assertThat(service.getSimulatedVehicles()).isEmpty();
        verify(executor).shutdownNow();

        service.stop(); // idempotent
        verify(executor, times(1)).shutdownNow();
    }

    @Test
    @DisplayName("Ticks advance simulated vehicles smoothly without touching DB")
    void ticksAdvanceInMemoryFleet() {
        service.start(executor);

        ArgumentCaptor<Runnable> tick = ArgumentCaptor.forClass(Runnable.class);
        verify(executor).scheduleAtFixedRate(tick.capture(), anyLong(), anyLong(), any());

        double initialLat = service.getSimulatedVehicles().get(0).lat();
        tick.getValue().run();
        double nextLat = service.getSimulatedVehicles().get(0).lat();

        assertThat(service.isRunning()).isTrue();
        assertThat(nextLat).isNotEqualTo(initialLat);
        verifyNoInteractions(vehicleRepository, shipmentRepository, gpsEventRepository);
    }
}
