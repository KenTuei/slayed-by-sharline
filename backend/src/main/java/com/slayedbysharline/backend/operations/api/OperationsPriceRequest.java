package com.slayedbysharline.backend.operations.api;
import java.math.BigDecimal;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
public record OperationsPriceRequest(@NotNull @DecimalMin("0.01") BigDecimal priceKes) {}
