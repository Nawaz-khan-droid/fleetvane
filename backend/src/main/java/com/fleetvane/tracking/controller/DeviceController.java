package com.fleetvane.tracking.controller;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.tracking.dto.CreateGpsDeviceRequest;
import com.fleetvane.tracking.dto.GpsDeviceDto;
import com.fleetvane.tracking.dto.UpdateGpsDeviceRequest;
import com.fleetvane.tracking.service.DeviceService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/devices")
@PreAuthorize("hasAnyAuthority('MANAGER', 'ADMIN', 'ROLE_MANAGER', 'ROLE_ADMIN')")
public class DeviceController {

    private static final Logger log = LoggerFactory.getLogger(DeviceController.class);

    private final DeviceService deviceService;
    private final UserRepository userRepository;

    @Value("${server.port:8080}")
    private int serverPort;

    public DeviceController(DeviceService deviceService, UserRepository userRepository) {
        this.deviceService = deviceService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<GpsDeviceDto> getAllDevices(Authentication authentication) {
        return deviceService.getAllDevices(resolveCompanyId(authentication));
    }

    @GetMapping("/server-info")
    public Map<String, Object> getServerInfo(HttpServletRequest request) {
        String forwardedHost = request.getHeader("X-Forwarded-Host");
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        String lanIp = resolveLanIpv4();

        String traccarUrl;
        if (forwardedHost != null && !forwardedHost.isBlank()
                && !forwardedHost.startsWith("localhost")
                && !forwardedHost.startsWith("127.0.0.1")) {
            String proto = (forwardedProto != null && !forwardedProto.isBlank()) ? forwardedProto : "https";
            traccarUrl = proto + "://" + forwardedHost.trim() + "/api/gps/ping";
        } else if (lanIp != null) {
            traccarUrl = "http://" + lanIp + ":" + serverPort + "/api/gps/ping";
        } else {
            traccarUrl = "http://localhost:" + serverPort + "/api/gps/ping";
        }

        return Map.of(
                "lanIp", lanIp != null ? lanIp : "localhost",
                "port", serverPort,
                "traccarUrl", traccarUrl
        );
    }

    private String resolveLanIpv4() {
        String fallback = null;
        try {
            for (NetworkInterface nif : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!nif.isUp() || nif.isLoopback() || nif.isVirtual()) continue;
                String displayName = nif.getDisplayName() != null ? nif.getDisplayName().toLowerCase() : "";
                boolean isVirtualAdapter = displayName.contains("virtual")
                        || displayName.contains("vmware")
                        || displayName.contains("vbox")
                        || displayName.contains("hyper-v")
                        || displayName.contains("docker");
                for (InetAddress addr : Collections.list(nif.getInetAddresses())) {
                    if (!(addr instanceof Inet4Address) || addr.isLoopbackAddress() || addr.isLinkLocalAddress()) {
                        continue;
                    }
                    String ip = addr.getHostAddress();
                    if (!isVirtualAdapter && addr.isSiteLocalAddress()
                            && (displayName.contains("wi-fi") || displayName.contains("wireless") || displayName.contains("wlan") || displayName.contains("ethernet"))) {
                        return ip;
                    }
                    if (!isVirtualAdapter && fallback == null) {
                        fallback = ip;
                    }
                }
            }
        } catch (Exception ex) {
            log.debug("Unable to enumerate network interfaces for LAN IP detection: {}", ex.getMessage());
        }
        return fallback;
    }

    @PostMapping
    public ResponseEntity<GpsDeviceDto> createDevice(
            @Valid @RequestBody CreateGpsDeviceRequest request,
            Authentication authentication) {
        GpsDeviceDto created = deviceService.createDevice(resolveCompanyId(authentication), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public GpsDeviceDto updateDevice(
            @PathVariable Long id,
            @Valid @RequestBody UpdateGpsDeviceRequest request,
            Authentication authentication) {
        return deviceService.updateDevice(id, resolveCompanyId(authentication), request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDevice(
            @PathVariable Long id,
            Authentication authentication) {
        deviceService.deleteDevice(id, resolveCompanyId(authentication));
        return ResponseEntity.noContent().build();
    }

    private Long resolveCompanyId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new BusinessException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        try {
            Long userId = Long.parseLong(authentication.getName());
            return userRepository.findById(userId)
                    .map(User::getCompanyId)
                    .orElseThrow(() -> new BusinessException("Authenticated user not found", HttpStatus.UNAUTHORIZED));
        } catch (NumberFormatException e) {
            throw new BusinessException("Authentication must use user ID as principal name", HttpStatus.UNAUTHORIZED);
        }
    }
}
