package com.fleetvane.bootstrap;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.fleet.entity.Vehicle;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.routing.service.OsrmRoutingService;
import com.fleetvane.shipment.entity.Shipment;
import com.fleetvane.shipment.repository.ShipmentRepository;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.repository.CompanyRepository;
import com.fleetvane.tracking.entity.GpsDevice;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Component
@Profile({"dev", "demo"})
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final String DEMO_TRANSPORT_COMPANY_NAME = "Demo Transport Logistics";
    private static final String DEMO_SHIPPER_COMPANY_NAME = "Acme Corp";

    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final ShipmentRepository shipmentRepository;
    private final CompanyRepository companyRepository;
    private final PasswordEncoder passwordEncoder;
    private final String managerEmail;
    private final String managerPassword;
    private final String clientEmail;
    private final String clientPassword;

    @Autowired(required = false)
    private OsrmRoutingService osrmRoutingService;

    @Autowired(required = false)
    private GpsDeviceRepository gpsDeviceRepository;

    private static final List<double[]> LEGACY_OFFROAD_SEED_COORDS = List.of(
            new double[]{19.0520, 72.9150},
            new double[]{19.0450, 72.8550},
            new double[]{19.2410, 73.0100},
            new double[]{18.9680, 73.0400},
            new double[]{19.1120, 72.8750}
    );

    public DataInitializer(UserRepository userRepository,
                           VehicleRepository vehicleRepository,
                           DriverProfileRepository driverProfileRepository,
                           ShipmentRepository shipmentRepository,
                           CompanyRepository companyRepository,
                           PasswordEncoder passwordEncoder,
                           @Value("${fleetvane.demo.manager-email:manager@fleetvane.com}") String managerEmail,
                           @Value("${fleetvane.demo.manager-password:Manager123!}") String managerPassword,
                           @Value("${fleetvane.demo.client-email:client@fleetvane.com}") String clientEmail,
                           @Value("${fleetvane.demo.client-password:Client123!}") String clientPassword) {
        this.userRepository = userRepository;
        this.vehicleRepository = vehicleRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.shipmentRepository = shipmentRepository;
        this.companyRepository = companyRepository;
        this.passwordEncoder = passwordEncoder;
        this.managerEmail = managerEmail;
        this.managerPassword = managerPassword;
        this.clientEmail = clientEmail;
        this.clientPassword = clientPassword;
    }

    @Override
    public void run(String... args) throws Exception {
        List<Company> allCompanies = companyRepository.findAll();
        Company transportCompany = resolveOrCreateDemoCompany(allCompanies, DEMO_TRANSPORT_COMPANY_NAME, "TRANSPORT");
        Company shipperCompany = resolveOrCreateDemoCompany(allCompanies, DEMO_SHIPPER_COMPANY_NAME, "SHIPPER");
        seedUsers(transportCompany.getId(), shipperCompany.getId());
        Map<String, Vehicle> vehiclesByPlate = seedVehicles(transportCompany.getId());
        List<Vehicle> demoVehicles = List.copyOf(vehiclesByPlate.values());
        seedDrivers(demoVehicles);
        seedShipments(transportCompany.getId(), vehiclesByPlate);
        alignDemoVehiclesToRoads(demoVehicles);
        synchronizeActiveAssignments(transportCompany.getId());
        log.info("=================================================================");
        log.info("FleetVane Pre-Seeded Demo Accounts Ready (isDemo = true):");
        log.info("  Fleet Manager     : {} / {}", managerEmail, managerPassword);
        log.info("  Driver            : driver1@fleetvane.com / Driver123!");
        log.info("  Client/Dispatcher : {} / {}", clientEmail, clientPassword);
        log.info("=================================================================");
    }

    private Company resolveOrCreateDemoCompany(List<Company> existingCompanies, String name, String type) {
        Company company = existingCompanies.stream()
                .filter(c -> name.equalsIgnoreCase(c.getName()))
                .findFirst()
                .orElseGet(() -> new Company(name, type));
        if (!company.isDemo() || company.getId() == null) {
            company.setDemo(true);
            company = companyRepository.save(company);
        }
        return company;
    }

    private void upsertDemoUser(String email, String rawPassword, String name, String role, Long companyId) {
        User user = userRepository.findByEmail(email).orElse(null);
        boolean isNew = (user == null);
        if (user == null) {
            user = new User(email, passwordEncoder.encode(rawPassword), name, role);
        } else if (user.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
        }
        user.setName(name);
        user.setRole(role);
        user.setCompanyId(companyId);
        user.setStatus("ACTIVE");
        user.setDemo(true);
        userRepository.save(user);
    }

    private void seedUsers(Long transportId, Long shipperId) {
        upsertDemoUser(managerEmail, managerPassword, "Operations Manager", "MANAGER", transportId);
        upsertDemoUser(clientEmail, clientPassword, "Demo Client", "CLIENT", shipperId);

        String[] driverEmails = {"driver1@fleetvane.com", "driver2@fleetvane.com", "driver3@fleetvane.com"};
        String[] driverNames = {"Rajesh Kumar", "Priya Sharma", "Amit Singh"};
        for (int i = 0; i < driverEmails.length; i++) {
            upsertDemoUser(driverEmails[i], "Driver123!", driverNames[i], "DRIVER", transportId);
        }
    }

    private Map<String, Vehicle> seedVehicles(Long transportId) {
        Map<String, Vehicle> existingByPlate = new HashMap<>();
        for (Vehicle v : vehicleRepository.findAll()) {
            if (v.getPlateNumber() != null) {
                existingByPlate.put(v.getPlateNumber().toUpperCase(Locale.ROOT), v);
            }
        }
        // Ensure 5 demo vehicles exist with on-road MMR arterial coordinates along their active consignment corridors
        Map<String, Vehicle> demoByPlate = new HashMap<>();
        demoByPlate.put("MH-01-AB-1234", createOrUpdateVehicle(existingByPlate, "MH-01-AB-1234", "TRUCK", "Tata Prima", 15000.0, 30.0, "DIESEL", "IN_USE", 19.0628, 72.9685, 78.0, 1L, transportId));
        demoByPlate.put("MH-02-CD-5678", createOrUpdateVehicle(existingByPlate, "MH-02-CD-5678", "VAN", "Tata Ace EV", 2000.0, 8.0, "ELECTRIC", "IN_USE", 19.0405, 72.8412, 185.0, 3L, transportId));
        demoByPlate.put("MH-04-EF-9012", createOrUpdateVehicle(existingByPlate, "MH-04-EF-9012", "TRUCK", "Ashok Leyland", 20000.0, 40.0, "DIESEL", "IN_USE", 19.2422, 73.0085, 215.0, 2L, transportId));
        demoByPlate.put("MH-46-GH-3456", createOrUpdateVehicle(existingByPlate, "MH-46-GH-3456", "VAN", "Eicher Pro", 3500.0, 12.0, "DIESEL", "IN_USE", 18.9776, 73.0378, 82.0, 5L, transportId));
        demoByPlate.put("MH-12-IJ-7890", createOrUpdateVehicle(existingByPlate, "MH-12-IJ-7890", "TRUCK", "Mahindra Bolero Maxi Truck", 1500.0, 6.0, "DIESEL", "IN_USE", 19.1279, 72.8744, 98.0, 6L, transportId));
        return demoByPlate;
    }

    private Vehicle createOrUpdateVehicle(Map<String, Vehicle> existingByPlate, String plate, String type, String model, Double capacity, Double volume,
                                          String fuel, String status, Double lat, Double lng, Double heading, Long depotId, Long transportId) {
        Vehicle v = existingByPlate.get(plate.toUpperCase(Locale.ROOT));

        if (v == null) {
            v = new Vehicle();
            v.setPlateNumber(plate);
            v.setLat(lat);
            v.setLng(lng);
            v.setHeading(heading);
        } else {
            if (v.getLat() == null || v.getLng() == null || isLegacyOffRoadSeedCoord(v.getLat(), v.getLng())) {
                v.setLat(lat);
                v.setLng(lng);
                v.setHeading(heading);
            } else if (v.getHeading() == null) {
                v.setHeading(heading);
            }
        }
        v.setType(type);
        v.setModel(model);
        v.setCapacity(capacity);
        v.setMaxVolumeM3(volume);
        v.setCurrentWeightKg(0.0);
        v.setCurrentVolumeM3(0.0);
        v.setFuelType(fuel);
        v.setStatus(status);
        v.setDepotId(depotId);
        v.setCompanyId(transportId);
        return vehicleRepository.save(v);
    }

    private void seedDrivers(List<Vehicle> demoVehicles) {
        List<Vehicle> vehicles = demoVehicles.stream()
                .filter(v -> v.getPlateNumber() != null && v.getPlateNumber().startsWith("MH-") && v.getId() != null)
                .sorted((a, b) -> a.getId().compareTo(b.getId()))
                .toList();

        String[] emails = {"driver1@fleetvane.com", "driver2@fleetvane.com", "driver3@fleetvane.com"};
        String[] licenses = {"MH-DL-2024-001", "KA-DL-2024-002", "DL-DL-2024-003"};

        for (int i = 0; i < emails.length && i < vehicles.size(); i++) {
            User user = userRepository.findByEmail(emails[i]).orElse(null);
            if (user != null) {
                Long vehicleId = vehicles.get(i).getId();
                DriverProfile profile = driverProfileRepository.findByUserId(user.getId()).orElse(null);
                if (profile == null) {
                    profile = new DriverProfile(user.getId(), licenses[i], vehicleId, true);
                } else {
                    profile.setVehicleId(vehicleId);
                    profile.setIsAvailable(true);
                    if (profile.getLicenseNumber() == null) {
                        profile.setLicenseNumber(licenses[i]);
                    }
                }
                profile.setCompanyId(user.getCompanyId());
                driverProfileRepository.save(profile);
            }
        }
    }

    private void seedShipments(Long transportId, Map<String, Vehicle> vehiclesByPlate) {
        Long clientId = userRepository.findByEmail(clientEmail).map(User::getId).orElse(1L);

        List<Vehicle> vehicles = vehiclesByPlate.values().stream()
                .filter(v -> v.getPlateNumber() != null && v.getPlateNumber().startsWith("MH-")
                        && transportId.equals(v.getCompanyId()) && v.getId() != null)
                .sorted((a, b) -> a.getId().compareTo(b.getId()))
                .toList();
        if (vehicles.isEmpty()) return;

        Long v1 = vehicles.size() > 0 ? vehicles.get(0).getId() : null;

        Long d1 = userRepository.findByEmail("driver1@fleetvane.com").map(User::getId).orElse(null);
        Long d2 = userRepository.findByEmail("driver2@fleetvane.com").map(User::getId).orElse(null);
        Long d3 = userRepository.findByEmail("driver3@fleetvane.com").map(User::getId).orElse(null);

        // Disconnect any legacy out-of-region shipments ONLY inside the demo company so real users' shipments stay untouched
        List<Shipment> existing = shipmentRepository.findAll();
        for (Shipment s : existing) {
            if (!transportId.equals(s.getTransportCompanyId())) {
                continue;
            }
            String origin = s.getOriginAddress() != null ? s.getOriginAddress() : "";
            String dest = s.getDestinationAddress() != null ? s.getDestinationAddress() : "";
            if (origin.contains("Nagpur") || dest.contains("Nagpur")
                    || origin.contains("Delhi") || dest.contains("Delhi")
                    || origin.contains("Bangalore") || dest.contains("Bangalore")
                    || origin.contains("Kolkata") || dest.contains("Kolkata")
                    || origin.contains("Chakan") || dest.contains("Chakan")
                    || origin.contains("Hinjewadi") || dest.contains("Hinjewadi")
                    || origin.contains("Pune") || dest.contains("Pune")
                    || origin.contains("Whitefield") || dest.contains("Whitefield")
                    || origin.contains("Connaught") || dest.contains("Connaught")
                    || origin.contains("HSR") || dest.contains("HSR")
                    || origin.contains("Nehru Place") || dest.contains("Nehru Place")
                    || origin.contains("Chandni Chowk") || dest.contains("Chandni Chowk")
                    || origin.contains("Salt Lake") || dest.contains("Salt Lake")
                    || (s.getDeliveryLatitude() != null && s.getDeliveryLatitude() > 20.0)) {
                if (s.getVehicleId() != null || !"DELIVERED".equals(s.getStatus())) {
                    s.setVehicleId(null);
                    s.setDriverId(null);
                    s.setStatus("DELIVERED");
                    shipmentRepository.save(s);
                }
            }
        }

        // Ensure each of the 5 demo vehicles has exactly one realistic active IN_TRANSIT consignment in MMR matching its corridor
        Vehicle vTataPrima = vehiclesByPlate.get("MH-01-AB-1234");
        Vehicle vBolero = vehiclesByPlate.get("MH-02-CD-5678");
        Vehicle vAshok = vehiclesByPlate.get("MH-04-EF-9012");
        Vehicle vEicher = vehiclesByPlate.get("MH-46-GH-3456");
        Vehicle vTataAce = vehiclesByPlate.get("MH-12-IJ-7890");

        if (vTataPrima != null) {
            updateOrSaveActiveShipment(vTataPrima.getId(), clientId, "Mumbai Port Container Terminal", 19.0370, 72.8534, "Navi Mumbai APMC Freight Hub", 19.0770, 72.9980, 4200.0, 150, 100, 80, d1, transportId, "Heavy Machinery");
        }
        if (vBolero != null) {
            updateOrSaveActiveShipment(vBolero.getId(), clientId, "Bandra Kurla Complex (BKC, G-Block)", 19.0660, 72.8680, "Lower Parel Commercial Hub", 19.0010, 72.8310, 650.0, 80, 60, 40, d2, transportId, "Electronics & Hardware");
        }
        if (vAshok != null) {
            updateOrSaveActiveShipment(vAshok.getId(), clientId, "Bhiwandi Freight Logistics Park", 19.2967, 73.0631, "Thane Wagle Industrial Estate", 19.1860, 72.9560, 7800.0, 200, 150, 100, d3, transportId, "Textiles & Apparel");
        }
        if (vEicher != null) {
            updateOrSaveActiveShipment(vEicher.getId(), clientId, "JNPT Port Terminal, Nhava Sheva", 18.9490, 72.9510, "Panvel Express Freight Depot", 18.9902, 73.1277, 1100.0, 90, 70, 50, d1, transportId, "Pharmaceuticals");
        }
        if (vTataAce != null) {
            updateOrSaveActiveShipment(vTataAce.getId(), clientId, "Andheri East (WEH Logistics Hub)", 19.1230, 72.8560, "Powai (Tunga Village / SEEPZ)", 19.1210, 72.8980, 850.0, 110, 80, 60, d2, transportId, "Automotive Components");
        }

        // Ensure pending REQUESTED shipments exist for live route optimization demonstration in demo company
        boolean hasPending = shipmentRepository.findByStatus("REQUESTED").stream()
                .filter(s -> transportId.equals(s.getTransportCompanyId()))
                .count() >= 2;
        if (!hasPending) {
            saveShipment(clientId, "REQUESTED", "Dadar Commercial Center", 19.0178, 72.8478, "Kurla West Logistics Hub", 19.0726, 72.8845, 500.0, 70, 50, 40, null, null, transportId, "Consumer Retail");
            saveShipment(clientId, "REQUESTED", "Goregaon NESCO Exhibition Hub", 19.1550, 72.8550, "Borivali Western Depot", 19.2307, 72.8567, 920.0, 100, 70, 50, null, null, transportId, "FMCG Products");
            saveShipment(clientId, "REQUESTED", "Vashi Sector 17 Commercial Hub", 19.0660, 72.9980, "Airoli Knowledge Park", 19.1579, 72.9989, 450.0, 60, 40, 30, null, null, transportId, "Medical Supplies");
        }

        // Ensure at least one delivered historical record with complete proof exists in demo company
        boolean hasDelivered = shipmentRepository.findByStatus("DELIVERED").stream()
                .anyMatch(s -> transportId.equals(s.getTransportCompanyId()));
        if (!hasDelivered) {
            saveShipment(clientId, "DELIVERED", "Colaba Cargo Depot", 18.9067, 72.8147, "Worli Seaface Business Hub", 19.0166, 72.8166, 320.0, 50, 40, 30, v1, d1, transportId, "Express Documents");
        }
    }

    private boolean isLegacyOffRoadSeedCoord(double lat, double lng) {
        for (double[] legacy : LEGACY_OFFROAD_SEED_COORDS) {
            if (Math.abs(lat - legacy[0]) < 1e-4 && Math.abs(lng - legacy[1]) < 1e-4) {
                return true;
            }
        }
        return false;
    }

    private boolean hasRealLinkedDevice(Vehicle vehicle, List<DriverProfile> allProfiles) {
        if (gpsDeviceRepository == null || vehicle.getId() == null) {
            return false;
        }
        for (DriverProfile dp : allProfiles) {
            if (vehicle.getId().equals(dp.getVehicleId()) && dp.getUserId() != null) {
                GpsDevice device = gpsDeviceRepository.findByDriverId(dp.getUserId()).orElse(null);
                if (device != null && device.getGpsDeviceIdentifier() != null && !device.getGpsDeviceIdentifier().isBlank()) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Snaps demo vehicles (when not actively tracked by a real Traccar device) onto an actual
     * OSRM road polyline vertex of their active IN_TRANSIT consignment so they render on-road.
     */
    private void alignDemoVehiclesToRoads(List<Vehicle> demoVehicles) {
        if (osrmRoutingService == null) {
            return;
        }
        List<DriverProfile> allProfiles = driverProfileRepository.findAll();
        for (Vehicle vehicle : demoVehicles) {
            if (hasRealLinkedDevice(vehicle, allProfiles)) {
                continue;
            }
            List<Shipment> active = shipmentRepository.findByVehicleIdAndStatusIn(vehicle.getId(), List.of("IN_TRANSIT", "DISPATCHED", "ASSIGNED"));
            if (active.isEmpty()) {
                continue;
            }
            Shipment s = active.get(0);
            if (s.getPickupLatitude() == null || s.getPickupLongitude() == null
                    || s.getDeliveryLatitude() == null || s.getDeliveryLongitude() == null) {
                continue;
            }
            try {
                OsrmRoutingService.RouteResult route = osrmRoutingService.getRoute(List.of(
                        new double[]{s.getPickupLatitude(), s.getPickupLongitude()},
                        new double[]{s.getDeliveryLatitude(), s.getDeliveryLongitude()}
                ));
                if (route != null && route.geometry() != null && route.geometry().size() > 2) {
                    List<double[]> pts = route.geometry();
                    int midIdx = Math.max(1, pts.size() / 2);
                    double[] prev = pts.get(midIdx - 1);
                    double[] curr = pts.get(midIdx);
                    vehicle.setLat(curr[0]);
                    vehicle.setLng(curr[1]);
                    vehicle.setHeading(computeBearing(prev[0], prev[1], curr[0], curr[1]));
                    vehicleRepository.save(vehicle);
                }
            } catch (Exception ex) {
                log.debug("Could not snap demo vehicle {} to OSRM road at startup: {}", vehicle.getPlateNumber(), ex.getMessage());
            }
        }
    }

    private double computeBearing(double lat1, double lng1, double lat2, double lng2) {
        double dLng = Math.toRadians(lng2 - lng1);
        double y = Math.sin(dLng) * Math.cos(Math.toRadians(lat2));
        double x = Math.cos(Math.toRadians(lat1)) * Math.sin(Math.toRadians(lat2))
                - Math.sin(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.cos(dLng);
        return (Math.toDegrees(Math.atan2(y, x)) + 360.0) % 360.0;
    }

    private void synchronizeActiveAssignments(Long transportId) {
        shipmentRepository.findAll().stream()
                .filter(s -> transportId.equals(s.getTransportCompanyId())
                        && ("ASSIGNED".equals(s.getStatus())
                            || "DISPATCHED".equals(s.getStatus())
                            || "IN_TRANSIT".equals(s.getStatus()))
                        && s.getVehicleId() != null)
                .forEach(s -> {
                    vehicleRepository.findById(s.getVehicleId()).ifPresent(vehicle -> {
                        vehicle.setStatus("IN_USE");
                        vehicleRepository.save(vehicle);
                    });
                    if (s.getDriverId() != null) {
                        driverProfileRepository.findByUserId(s.getDriverId()).ifPresent(dp -> {
                            dp.setVehicleId(s.getVehicleId());
                            dp.setIsAvailable(true);
                            driverProfileRepository.save(dp);
                        });
                    }
                });
    }

    private void updateOrSaveActiveShipment(Long vehicleId, Long clientId, String originAddr, Double oLat, Double oLng,
                                            String destAddr, Double dLat, Double dLng, Double weight, int l, int w, int h,
                                            Long driverId, Long transportId, String category) {
        if (vehicleId == null) return;
        List<Shipment> active = shipmentRepository.findByVehicleIdAndStatusIn(vehicleId, List.of("ASSIGNED", "IN_TRANSIT", "DISPATCHED"));
        Shipment s;
        if (!active.isEmpty()) {
            s = active.get(0);
        } else {
            s = new Shipment();
            s.setVehicleId(vehicleId);
            s.setClientId(clientId);
            s.setTransportCompanyId(transportId);
        }
        s.setStatus("IN_TRANSIT");
        s.setAssignedAt(Instant.now().minus(2, ChronoUnit.HOURS));
        s.setPickedUpAt(Instant.now().minus(1, ChronoUnit.HOURS));
        s.setDeliveredAt(null);
        s.setOriginAddress(originAddr);
        s.setPickupLatitude(oLat);
        s.setPickupLongitude(oLng);
        s.setDestinationAddress(destAddr);
        s.setDeliveryLatitude(dLat);
        s.setDeliveryLongitude(dLng);
        s.setWeight(weight);
        s.setLengthCm((double) l);
        s.setWidthCm((double) w);
        s.setHeightCm((double) h);
        s.setVolumeM3((l * w * h) / 1_000_000.0);
        s.setDriverId(driverId);
        s.setCategory(category);
        shipmentRepository.save(s);
    }

    private void saveShipment(Long clientId, String status, String originAddr, Double oLat, Double oLng,
                               String destAddr, Double dLat, Double dLng, Double weight, int l, int w, int h) {
        Long transportId = companyRepository.findByType("TRANSPORT").stream().findFirst().map(com.fleetvane.shared.entity.Company::getId).orElse(1L);
        saveShipment(clientId, status, originAddr, oLat, oLng, destAddr, dLat, dLng, weight, l, w, h, null, null, transportId);
    }

    private void saveShipment(Long clientId, String status, String originAddr, Double oLat, Double oLng,
                               String destAddr, Double dLat, Double dLng, Double weight, int l, int w, int h,
                               Long vehicleId, Long driverId) {
        Long transportId = companyRepository.findByType("TRANSPORT").stream().findFirst().map(com.fleetvane.shared.entity.Company::getId).orElse(1L);
        saveShipment(clientId, status, originAddr, oLat, oLng, destAddr, dLat, dLng, weight, l, w, h, vehicleId, driverId, transportId);
    }

    private void saveShipment(Long clientId, String status, String originAddr, Double oLat, Double oLng,
                               String destAddr, Double dLat, Double dLng, Double weight, int l, int w, int h,
                               Long vehicleId, Long driverId, Long transportCompanyId) {
        saveShipment(clientId, status, originAddr, oLat, oLng, destAddr, dLat, dLng, weight, l, w, h, vehicleId, driverId, transportCompanyId, "General Freight");
    }

    private void saveShipment(Long clientId, String status, String originAddr, Double oLat, Double oLng,
                               String destAddr, Double dLat, Double dLng, Double weight, int l, int w, int h,
                               Long vehicleId, Long driverId, Long transportCompanyId, String category) {
        Shipment s = new Shipment();
        s.setClientId(clientId);
        s.setTransportCompanyId(transportCompanyId);
        s.setStatus(status);
        s.setOriginAddress(originAddr);
        s.setPickupLatitude(oLat);
        s.setPickupLongitude(oLng);
        s.setDestinationAddress(destAddr);
        s.setDeliveryLatitude(dLat);
        s.setDeliveryLongitude(dLng);
        s.setWeight(weight);
        s.setLengthCm((double) l);
        s.setWidthCm((double) w);
        s.setHeightCm((double) h);
        s.setVolumeM3((l * w * h) / 1_000_000.0);
        s.setVehicleId(vehicleId);
        s.setDriverId(driverId);
        s.setCategory(category != null ? category : "General Freight");
        if ("ASSIGNED".equals(status) || "IN_TRANSIT".equals(status)) {
            s.setAssignedAt(Instant.now().minus(2, ChronoUnit.HOURS));
        }
        if ("IN_TRANSIT".equals(status)) {
            s.setPickedUpAt(Instant.now().minus(1, ChronoUnit.HOURS));
        }
        if ("DELIVERED".equals(status)) {
            s.setAssignedAt(Instant.now().minus(24, ChronoUnit.HOURS));
            s.setPickedUpAt(Instant.now().minus(20, ChronoUnit.HOURS));
            s.setDeliveredAt(Instant.now().minus(4, ChronoUnit.HOURS));
        }
        shipmentRepository.save(s);
    }
}
