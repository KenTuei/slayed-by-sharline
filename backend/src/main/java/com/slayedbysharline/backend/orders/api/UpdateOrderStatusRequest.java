package com.slayedbysharline.backend.orders.api;

import jakarta.validation.constraints.NotNull;

import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;

public record UpdateOrderStatusRequest(@NotNull CustomerOrderStatus status) {
}
