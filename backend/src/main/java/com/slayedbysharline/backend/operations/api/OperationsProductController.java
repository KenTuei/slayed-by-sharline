package com.slayedbysharline.backend.operations.api;
import java.util.List;
import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import com.slayedbysharline.backend.operations.service.OperationsProductService;
@RestController
@RequestMapping("/api/operations/products")
public class OperationsProductController {
 private final OperationsProductService service;
 public OperationsProductController(OperationsProductService service) { this.service = service; }
 @GetMapping public List<OperationsProductResponse> list() { return service.listProducts(); }
 @GetMapping("/inventory-settings/low-stock-threshold") public int lowStockThreshold() { return service.lowStockThreshold(); }
 @GetMapping("/stock-adjustments") public List<OperationsProductService.StockAdjustmentView> stockHistory() { return service.stockHistory(); }
 @GetMapping("/price-changes") public List<OperationsProductService.PriceChangeView> priceHistory() { return service.priceHistory(); }
 @PatchMapping("/variants/{variantId}/stock") public List<OperationsProductResponse> updateStock(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID variantId, @Valid @RequestBody OperationsStockRequest request) { return service.updateStock(variantId, request, UUID.fromString(jwt.getSubject())); }
 @PatchMapping("/variants/{variantId}/availability") public List<OperationsProductResponse> updateAvailability(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID variantId, @Valid @RequestBody OperationsVariantAvailabilityRequest request) { return service.updateAvailability(variantId, request.available(), UUID.fromString(jwt.getSubject())); }
}
