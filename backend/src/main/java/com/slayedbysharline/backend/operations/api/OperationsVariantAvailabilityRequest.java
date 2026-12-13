package com.slayedbysharline.backend.operations.api;

import jakarta.validation.constraints.NotNull;

public record OperationsVariantAvailabilityRequest(@NotNull Boolean available) {
}
