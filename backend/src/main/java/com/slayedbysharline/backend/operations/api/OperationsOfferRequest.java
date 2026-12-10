package com.slayedbysharline.backend.operations.api;
import java.math.BigDecimal; import java.time.Instant; import java.util.UUID; import jakarta.validation.constraints.*;
public record OperationsOfferRequest(@NotBlank @Size(max=120) String name,@NotBlank @Pattern(regexp="PERCENT|FIXED") String discountType,@NotNull @DecimalMin("0.01") BigDecimal discountValue,UUID productId,UUID variantId,@NotNull Instant startsAt,@NotNull Instant endsAt){ @AssertTrue(message="Select a product or a variant.") public boolean hasTarget(){return productId!=null||variantId!=null;} }
