package com.slayedbysharline.backend.operations.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.PatchMapping;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.CatalogueInventorySettingsRepository;
import com.slayedbysharline.backend.catalogue.persistence.InventoryAdjustmentRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;
import com.slayedbysharline.backend.operations.api.OperationsProductController;
import com.slayedbysharline.backend.operations.api.OperationsStockRequest;

class OperationsProductServiceTest {
    private final ProductRepository products = mock(ProductRepository.class);
    private final ProductVariantRepository variants = mock(ProductVariantRepository.class);
    private final InventoryAdjustmentRepository adjustments = mock(InventoryAdjustmentRepository.class);
    private final UserAccountRepository users = mock(UserAccountRepository.class);
    private final UUID actorId = UUID.randomUUID();
    private final ProductVariant selected = variant("SBS-TEST-36", "36", "Red", 3);
    private final ProductVariant sibling = variant("SBS-TEST-37", "37", "Red", 8);
    private final OperationsProductService service = new OperationsProductService(
        products, variants, mock(ProductImageRepository.class), mock(ImageStorageService.class),
        adjustments, users, mock(com.slayedbysharline.backend.operations.persistence.OperationsPriceChangeRepository.class),
        mock(CatalogueInventorySettingsRepository.class));

    @BeforeEach
    void setUp() {
        when(variants.findAllByIdInForUpdate(anyCollection())).thenReturn(List.of(selected));
        when(users.findById(actorId)).thenReturn(Optional.of(mock(UserAccount.class)));
        when(products.findAllByOrderByUpdatedAtDesc()).thenReturn(List.of());
    }

    @Test
    void operationsCanAdjustStockForOneVariantAndRecordReason() {
        service.updateStock(selected.getId(), new OperationsStockRequest(12, "Restocked"), actorId);

        assertThat(selected.getStockOnHand()).isEqualTo(12);
        assertThat(sibling.getStockOnHand()).isEqualTo(8);
        verify(adjustments).save(org.mockito.ArgumentMatchers.argThat(adjustment ->
            adjustment.getPreviousStock() == 3 && adjustment.getNewStock() == 12));
    }

    @Test
    void operationsCanChangeAvailabilityForOneVariantWithoutChangingPriceOrStock() {
        BigDecimal price = selected.getPriceKes();

        service.updateAvailability(selected.getId(), false, actorId);

        assertThat(selected.isActive()).isFalse();
        assertThat(sibling.isActive()).isTrue();
        assertThat(selected.getPriceKes()).isEqualByComparingTo(price);
        assertThat(selected.getStockOnHand()).isEqualTo(3);
    }

    @Test
    void operationsCannotDisableTheLastAvailableOptionOnAnActiveProduct() {
        when(variants.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(selected.getProduct().getId()))
            .thenReturn(List.of(selected));

        assertThatThrownBy(() -> service.updateAvailability(selected.getId(), false, actorId))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(error -> ((ResponseStatusException) error).getStatusCode())
            .isEqualTo(HttpStatus.CONFLICT);
        assertThat(selected.isActive()).isTrue();
    }

    @Test
    void operationsApiDoesNotExposeVariantPriceMutation() {
        assertThat(java.util.Arrays.stream(OperationsProductController.class.getDeclaredMethods())
            .filter(method -> method.isAnnotationPresent(PatchMapping.class))
            .flatMap(method -> java.util.Arrays.stream(method.getAnnotation(PatchMapping.class).value()))
            .toList()).doesNotContain("/variants/{variantId}/price");
    }

    private ProductVariant variant(String sku, String size, String color, int stock) {
        var category = new ProductCategory("test-handbags-" + sku.toLowerCase(), "Handbags", 1);
        var product = new Product(category, "test-product-" + sku.toLowerCase(), "Test product",
            "Product", ProductStatus.ACTIVE);
        ReflectionTestUtils.setField(product, "id", UUID.randomUUID());
        var variant = new ProductVariant(product, sku, size, color, new BigDecimal("2400.00"), stock, false);
        ReflectionTestUtils.setField(variant, "id", UUID.randomUUID());
        return variant;
    }
}
