package com.fleetvane.tracking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateGpsDeviceRequest(
    @NotBlank(message = "Device name is required")
    @Size(max = 100, message = "Device name must be at most 100 characters")
    String name,

    @NotBlank(message = "Device identifier is required")
    @Size(max = 128, message = "Device identifier must be at most 128 characters")
    String identifier,

    Long driverId
) {}
