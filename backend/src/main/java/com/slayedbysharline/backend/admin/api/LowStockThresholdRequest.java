package com.slayedbysharline.backend.admin.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record LowStockThresholdRequest(@Min(0) @Max(100000) int threshold) {}
