package com.slayedbysharline.backend.operations.api;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
public record OperationsProductResponse(UUID id, String slug, String name, String description, String shortDescription, String material, String productColour, String design, String fit, String occasion, String careInstructions, String status, String categoryName, String categorySlug, List<Variant> variants, List<Image> images, BigDecimal priceFromKes, int totalAvailableStock) {
 public record Variant(UUID id, String sku, String sizeLabel, String colorName, BigDecimal priceKes, int stockOnHand, boolean active, boolean preorderEnabled) {}
 public record Image(UUID id, String location, String altText, int displayOrder) {}
}
