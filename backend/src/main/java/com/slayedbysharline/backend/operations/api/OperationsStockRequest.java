package com.slayedbysharline.backend.operations.api;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
public record OperationsStockRequest(@NotNull @PositiveOrZero Integer quantity, @NotBlank String reason) {}
