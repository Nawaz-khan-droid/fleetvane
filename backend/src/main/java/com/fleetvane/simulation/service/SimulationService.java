package com.fleetvane.simulation.service;

import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.routing.service.OsrmRoutingService;
import com.fleetvane.shipment.repository.ShipmentRepository;
import com.fleetvane.tracking.dto.VehicleLocationEvent;
import com.fleetvane.tracking.entity.GpsDevice;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import com.fleetvane.tracking.repository.GpsEventRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Pure in-memory fleet movement simulator.
 * Strictly isolated from real database tables (never mutates vehicles, shipments, or gps_events).
 * Skips any driver/vehicle with an active gpsDeviceIdentifier or recent real /api/gps/ping.
 * Broadcasts live simulated positions on /topic/simulation.vehicles.
 */
@Service
public class SimulationService {

    private static final long TICK_DELAY_SECONDS = 2L;
    private static final long TICK_PERIOD_SECONDS = 5L;
    private static final double DEFAULT_DEMO_DISTANCE_PER_TICK_KM = 1.0;

    private final OsrmRoutingService osrmRoutingService;
    private final SimpMessagingTemplate ws;
    private final GpsDeviceRepository gpsDeviceRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final Random random = new Random();

    @Value("${fleetvane.simulation.demo-distance-per-tick-km:1.0}")
    private double demoDistancePerTickKm = DEFAULT_DEMO_DISTANCE_PER_TICK_KM;

    private final Map<Long, SimulatedVehicleState> simulatedVehicles = new ConcurrentHashMap<>();
    private ScheduledExecutorService scheduler;
    private volatile boolean running = false;

    public record SimulatedVehicleDto(
        Long id,
        String plateNumber,
        String type,
        String model,
        Double capacity,
        String fuelType,
        String status,
        Double lat,
        Double lng,
        Double heading,
        Double speed,
        String driverName,
        String originAddress,
        String destinationAddress,
        Double originLat,
        Double originLng,
        Double destLat,
        Double destLng,
        List<double[]> routeGeometry,
        boolean simulated
    ) {}

    private static final class SimulatedVehicleState {
        final Long id;
        final String plateNumber;
        final String type;
        final String model;
        final Double capacity;
        final String fuelType;
        final String driverName;
        String originAddress;
        String destinationAddress;
        double originLat;
        double originLng;
        double destLat;
        double destLng;
        double lat;
        double lng;
        double heading;
        double speed;
        List<double[]> path;
        int pathIndex;

        SimulatedVehicleState(Long id, String plateNumber, String type, String model,
                              Double capacity, String fuelType, String driverName,
                              String originAddress, double originLat, double originLng,
                              String destinationAddress, double destLat, double destLng,
                              double initialHeading) {
            this.id = id;
            this.plateNumber = plateNumber;
            this.type = type;
            this.model = model;
            this.capacity = capacity;
            this.fuelType = fuelType;
            this.driverName = driverName;
            this.originAddress = originAddress;
            this.originLat = originLat;
            this.originLng = originLng;
            this.destinationAddress = destinationAddress;
            this.destLat = destLat;
            this.destLng = destLng;
            this.lat = originLat;
            this.lng = originLng;
            this.heading = initialHeading;
            this.speed = 42.0;
            this.path = List.of(new double[]{originLat, originLng}, new double[]{destLat, destLng});
            this.pathIndex = 0;
        }

        SimulatedVehicleDto toDto() {
            return new SimulatedVehicleDto(
                    id, plateNumber, type, model, capacity, fuelType, "IN_USE",
                    lat, lng, heading, speed, driverName,
                    originAddress, destinationAddress,
                    originLat, originLng, destLat, destLng,
                    path, true
            );
        }
    }

    /** Backwards-compatible constructor for unit tests. */
    public SimulationService(VehicleRepository vehicleRepository,
                             ShipmentRepository shipmentRepository,
                             GpsEventRepository gpsEventRepository) {
        this(vehicleRepository, null, shipmentRepository, gpsEventRepository, null, null, null, null);
    }

    @Autowired
    public SimulationService(@Autowired(required = false) VehicleRepository vehicleRepository,
                             @Autowired(required = false) UserRepository userRepository,
                             @Autowired(required = false) ShipmentRepository shipmentRepository,
                             @Autowired(required = false) GpsEventRepository gpsEventRepository,
                             @Autowired(required = false) OsrmRoutingService osrmRoutingService,
                             @Autowired(required = false) SimpMessagingTemplate ws,
                             @Autowired(required = false) GpsDeviceRepository gpsDeviceRepository,
                             @Autowired(required = false) DriverProfileRepository driverProfileRepository) {
        this.osrmRoutingService = osrmRoutingService;
        this.ws = ws;
        this.gpsDeviceRepository = gpsDeviceRepository;
        this.driverProfileRepository = driverProfileRepository;
    }

    public synchronized void start() {
        if (running) return;
        start(Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "simulation-ticker");
            t.setDaemon(true);
            return t;
        }));
    }

    synchronized void start(ScheduledExecutorService executor) {
        if (running) return;
        seedDemoData();
        executor.scheduleAtFixedRate(this::tickSafely,
                TICK_DELAY_SECONDS, TICK_PERIOD_SECONDS, TimeUnit.SECONDS);
        this.scheduler = executor;
        this.running = true;
    }

    public synchronized void stop() {
        if (!running) return;
        if (scheduler != null) scheduler.shutdownNow();
        scheduler = null;
        simulatedVehicles.clear();
        running = false;
    }

    public boolean isRunning() {
        return running;
    }

    public List<SimulatedVehicleDto> getSimulatedVehicles() {
        if (!running && simulatedVehicles.isEmpty()) {
            return List.of();
        }
        return simulatedVehicles.values().stream()
                .map(SimulatedVehicleState::toDto)
                .toList();
    }

    private void tickSafely() {
        try {
            advanceVehicles();
        } catch (Exception ignored) {
            // Never kill the scheduler on transient tick errors
        }
    }

    /**
     * Populates the in-memory simulated fleet list with realistic MMR road corridors.
     * Never writes to the real PostgreSQL/H2 database.
     */
    public int seedDemoData() {
        if (!simulatedVehicles.isEmpty()) {
            return 0;
        }

        List<SimulatedVehicleState> initialFleet = List.of(
                new SimulatedVehicleState(9001L, "SIM-MH-01", "TRUCK", "Tata Prima (Sim)", 15000.0, "DIESEL",
                        "Rajesh Kumar (Sim)",
                        "Mumbai Port Container Terminal", 19.0370, 72.8534,
                        "Navi Mumbai APMC Freight Hub", 19.0770, 72.9980, 45.0),
                new SimulatedVehicleState(9002L, "SIM-MH-02", "VAN", "Tata Ace EV (Sim)", 2000.0, "ELECTRIC",
                        "Priya Sharma (Sim)",
                        "Bandra Kurla Complex (BKC, G-Block)", 19.0660, 72.8680,
                        "Lower Parel Commercial Hub", 19.0010, 72.8310, 210.0),
                new SimulatedVehicleState(9003L, "SIM-MH-04", "TRUCK", "Ashok Leyland (Sim)", 20000.0, "DIESEL",
                        "Amit Singh (Sim)",
                        "Bhiwandi Freight Logistics Park", 19.2967, 73.0631,
                        "Thane Wagle Industrial Estate", 19.1860, 72.9560, 225.0),
                new SimulatedVehicleState(9004L, "SIM-MH-46", "VAN", "Eicher Pro (Sim)", 3500.0, "DIESEL",
                        "Vikram Desai (Sim)",
                        "JNPT Port Terminal, Nhava Sheva", 18.9490, 72.9510,
                        "Panvel Express Freight Depot", 18.9902, 73.1277, 75.0),
                new SimulatedVehicleState(9005L, "SIM-MH-12", "TRUCK", "Mahindra Bolero (Sim)", 1500.0, "DIESEL",
                        "Suresh Patil (Sim)",
                        "Andheri East (WEH Logistics Hub)", 19.1230, 72.8560,
                        "Powai (Tunga Village / SEEPZ)", 19.1210, 72.8980, 90.0)
        );

        for (SimulatedVehicleState state : initialFleet) {
            state.path = resolveRoadPath(
                    new double[]{state.originLat, state.originLng},
                    new double[]{state.destLat, state.destLng});
            if (!state.path.isEmpty()) {
                double[] startPt = state.path.get(0);
                state.lat = startPt[0];
                state.lng = startPt[1];
                if (state.path.size() > 1) {
                    double[] nextPt = state.path.get(1);
                    state.heading = bearing(startPt[0], startPt[1], nextPt[0], nextPt[1]);
                }
            }
            simulatedVehicles.put(state.id, state);
        }

        return initialFleet.size();
    }

    public int advanceVehicles() {
        if (simulatedVehicles.isEmpty()) {
            return 0;
        }
        int moved = 0;
        for (SimulatedVehicleState v : simulatedVehicles.values()) {
            // Never overwrite or simulate a driver/vehicle that has a real Traccar gpsDeviceIdentifier or recent ping
            if (isRealPhoneTracked(v.id, null)) {
                continue;
            }
            List<double[]> path = v.path;
            if (path == null || path.size() < 2) {
                continue;
            }

            int nextIndex = advancePathIndex(path, v.pathIndex, demoDistancePerTickKm);
            double[] prevPos = new double[]{v.lat, v.lng};
            double[] nextPos = path.get(nextIndex);

            v.pathIndex = nextIndex;
            v.lat = nextPos[0];
            v.lng = nextPos[1];
            v.heading = bearing(prevPos[0], prevPos[1], nextPos[0], nextPos[1]);
            v.speed = 35.0 + random.nextDouble() * 20.0;

            if (ws != null) {
                try {
                    VehicleLocationEvent event = new VehicleLocationEvent(
                            v.id,
                            v.plateNumber,
                            v.lat,
                            v.lng,
                            v.heading,
                            v.speed,
                            "IN_USE",
                            null,
                            null,
                            null,
                            null,
                            v.plateNumber,
                            null,
                            true
                    );
                    ws.convertAndSend("/topic/simulation.vehicles", event);
                } catch (Exception ignored) {}
            }

            // Seamlessly reverse leg when destination is reached so simulated vehicles never stall
            if (nextIndex >= path.size() - 1) {
                String oldOrigin = v.originAddress;
                double oldOLat = v.originLat;
                double oldOLng = v.originLng;

                v.originAddress = v.destinationAddress;
                v.originLat = v.destLat;
                v.originLng = v.destLng;
                v.destinationAddress = oldOrigin;
                v.destLat = oldOLat;
                v.destLng = oldOLng;

                List<double[]> reversed = new ArrayList<>(path);
                Collections.reverse(reversed);
                v.path = reversed;
                v.pathIndex = 0;
            }

            moved++;
        }
        return moved;
    }

    /**
     * Guard preventing simulated coordinates from colliding with real phone-tracked drivers/vehicles.
     */
    public boolean isRealPhoneTracked(Long vehicleId, Long driverId) {
        if (gpsDeviceRepository == null) {
            return false;
        }
        Instant recentCutoff = Instant.now().minus(10, ChronoUnit.MINUTES);
        if (driverId != null) {
            Optional<GpsDevice> byDriver = gpsDeviceRepository.findByDriverId(driverId);
            if (byDriver.isPresent() && hasActiveIdentifierOrRecentPing(byDriver.get(), recentCutoff)) {
                return true;
            }
        }
        if (vehicleId != null && driverProfileRepository != null) {
            for (DriverProfile profile : driverProfileRepository.findAll()) {
                if (vehicleId.equals(profile.getVehicleId()) && profile.getUserId() != null) {
                    Optional<GpsDevice> byProfileDriver = gpsDeviceRepository.findByDriverId(profile.getUserId());
                    if (byProfileDriver.isPresent() && hasActiveIdentifierOrRecentPing(byProfileDriver.get(), recentCutoff)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    private boolean hasActiveIdentifierOrRecentPing(GpsDevice device, Instant recentCutoff) {
        boolean hasIdentifier = device.getGpsDeviceIdentifier() != null && !device.getGpsDeviceIdentifier().isBlank();
        boolean hasRecentPing = device.getLastLocationUpdate() != null && device.getLastLocationUpdate().isAfter(recentCutoff);
        return hasIdentifier || hasRecentPing;
    }

    private List<double[]> resolveRoadPath(double[] origin, double[] dest) {
        if (osrmRoutingService != null) {
            try {
                OsrmRoutingService.RouteResult result = osrmRoutingService.getRoute(List.of(origin, dest));
                if (result != null && result.geometry() != null && result.geometry().size() > 1) {
                    return result.geometry();
                }
            } catch (Exception ignored) {}
        }
        return interpolateFallback(origin, dest, 25);
    }

    private List<double[]> interpolateFallback(double[] origin, double[] dest, int steps) {
        List<double[]> pts = new ArrayList<>(steps + 1);
        for (int i = 0; i <= steps; i++) {
            double t = (double) i / steps;
            pts.add(new double[]{
                    origin[0] + (dest[0] - origin[0]) * t,
                    origin[1] + (dest[1] - origin[1]) * t
            });
        }
        return pts;
    }

    private int advancePathIndex(List<double[]> path, int currentIndex, double distanceKm) {
        double travelledKm = 0.0;
        int nextIndex = currentIndex;
        while (nextIndex < path.size() - 1 && travelledKm < distanceKm) {
            double[] from = path.get(nextIndex);
            double[] to = path.get(nextIndex + 1);
            travelledKm += haversineKm(from[0], from[1], to[0], to[1]);
            nextIndex++;
        }
        if (nextIndex == currentIndex && currentIndex < path.size() - 1) {
            nextIndex = currentIndex + 1;
        }
        return nextIndex;
    }

    private double bearing(double lat1, double lng1, double lat2, double lng2) {
        double dLng = Math.toRadians(lng2 - lng1);
        double y = Math.sin(dLng) * Math.cos(Math.toRadians(lat2));
        double x = Math.cos(Math.toRadians(lat1)) * Math.sin(Math.toRadians(lat2))
                - Math.sin(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.cos(dLng);
        double deg = Math.toDegrees(Math.atan2(y, x));
        return (deg + 360.0) % 360.0;
    }

    private double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 6371.0 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
