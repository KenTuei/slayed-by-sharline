package com.slayedbysharline.backend.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.Map;
import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import com.slayedbysharline.backend.admin.api.AdminProductVariantRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantBulkItemRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantBulkUpdateRequest;
import com.slayedbysharline.backend.admin.service.AdminProductService;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.CatalogueInventorySettingsRepository;
import com.slayedbysharline.backend.catalogue.persistence.InventoryAdjustmentRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;
import com.slayedbysharline.backend.operations.service.OperationsOfferService;
import com.slayedbysharline.backend.operations.domain.OperationsPriceChange;
import com.slayedbysharline.backend.operations.persistence.OperationsPriceChangeRepository;

class AdminVariantPriceControlTest {
    @Test
    void bulkAdminPriceUpdateCreatesStaffAttributedPriceHistory() {
        var categories = mock(ProductCategoryRepository.class);
        var products = mock(ProductRepository.class);
        var variants = mock(ProductVariantRepository.class);
        var images = mock(ProductImageRepository.class);
        var users = mock(UserAccountRepository.class);
        var priceChanges = mock(OperationsPriceChangeRepository.class);
        var productId = UUID.randomUUID();
        var variantId = UUID.randomUUID();
        var actorId = UUID.randomUUID();
        var actor = mock(UserAccount.class);
        var product = new Product(new ProductCategory("handbags", "Handbags", 1),
            "bulk-price-history", "Test bag", "Description", ProductStatus.ACTIVE);
        ReflectionTestUtils.setField(product, "id", productId);
        var variant = new ProductVariant(product, "SBS-BULK-PRICE-HISTORY", null, "Tan",
            new BigDecimal("2400.00"), 2, false);
        ReflectionTestUtils.setField(variant, "id", variantId);
        when(products.findById(productId)).thenReturn(Optional.of(product));
        when(variants.findAllByProductIdForUpdate(productId)).thenReturn(List.of(variant));
        when(variants.existsBySkuAndIdNot("SBS-BULK-PRICE-HISTORY", variantId)).thenReturn(false);
        when(variants.findAllByProduct_IdOrderBySkuAsc(productId)).thenReturn(List.of(variant));
        when(images.findAllByProduct_IdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());
        when(users.findById(actorId)).thenReturn(Optional.of(actor));

        var service = new AdminProductService(categories, products, variants, images,
            mock(ImageStorageService.class), mock(InventoryAdjustmentRepository.class), users,
            mock(CatalogueInventorySettingsRepository.class), priceChanges);
        var variantUpdate = new AdminProductVariantRequest("SBS-BULK-PRICE-HISTORY", null, "Tan",
            new BigDecimal("2600.00"), null, 2, false, true, null);
        var request = new AdminProductVariantBulkUpdateRequest(List.of(
            new AdminProductVariantBulkItemRequest(variantId, variantUpdate)));

        service.updateVariantsInBulk(productId, request, actorId);

        var saved = ArgumentCaptor.forClass(OperationsPriceChange.class);
        verify(priceChanges).save(saved.capture());
        assertThat(saved.getValue().getPreviousPriceKes()).isEqualByComparingTo("2400.00");
        assertThat(saved.getValue().getNewPriceKes()).isEqualByComparingTo("2600.00");
        assertThat(saved.getValue().getChangedBy()).isSameAs(actor);
    }

    @Test
    void storefrontPreviewUsesActivePromotionQuotes() {
        var categories = mock(ProductCategoryRepository.class);
        var products = mock(ProductRepository.class);
        var variants = mock(ProductVariantRepository.class);
        var images = mock(ProductImageRepository.class);
        var productId = UUID.randomUUID();
        var variantId = UUID.randomUUID();
        var category = new ProductCategory("handbags", "Handbags", 1);
        var product = new Product(category, "preview-offer-test", "Test bag", "Description", ProductStatus.ACTIVE);
        ReflectionTestUtils.setField(product, "id", productId);
        var variant = new ProductVariant(product, "SBS-PREVIEW-OFFER", null, "Tan",
            new BigDecimal("2400.00"), 2, false);
        ReflectionTestUtils.setField(variant, "id", variantId);
        when(products.findBySlug("preview-offer-test")).thenReturn(Optional.of(product));
        when(variants.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(productId)).thenReturn(List.of(variant));
        when(images.findAllByProduct_IdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());
        var offers = mock(OperationsOfferService.class);
        var quote = new OperationsOfferService.PriceQuote(new BigDecimal("2400.00"),
            new BigDecimal("2000.00"), true, 15_000L);
        when(offers.priceQuotes(anyCollection(), any(Instant.class))).thenReturn(Map.of(variantId, quote));

        var service = new AdminProductService(categories, products, variants, images,
            mock(ImageStorageService.class), mock(InventoryAdjustmentRepository.class),
            mock(UserAccountRepository.class), mock(CatalogueInventorySettingsRepository.class),
            mock(OperationsPriceChangeRepository.class));
        ReflectionTestUtils.setField(service, "offerService", offers);

        var preview = service.storefrontPreview("preview-offer-test");

        assertThat(preview.product().priceFromKes()).isEqualByComparingTo("2000.00");
        assertThat(preview.product().priceFromOriginalKes()).isEqualByComparingTo("2400.00");
        assertThat(preview.product().priceFromOnOffer()).isTrue();
        assertThat(preview.product().promotionRevalidateAfterMs()).isEqualTo(15_000L);
        assertThat(preview.variants().getFirst().priceKes()).isEqualByComparingTo("2000.00");
        assertThat(preview.variants().getFirst().originalPriceKes()).isEqualByComparingTo("2400.00");
        assertThat(preview.variants().getFirst().onOffer()).isTrue();
    }

    @Test
    void adminProductManagementCanStillUpdateVariantPrice() {
        var categories = mock(ProductCategoryRepository.class);
        var products = mock(ProductRepository.class);
        var variants = mock(ProductVariantRepository.class);
        var images = mock(ProductImageRepository.class);
        var productId = UUID.randomUUID();
        var variantId = UUID.randomUUID();
        var category = new ProductCategory("handbags", "Handbags", 1);
        var product = new Product(category, "admin-price-test", "Test bag", "Description", ProductStatus.ACTIVE);
        ReflectionTestUtils.setField(product, "id", productId);
        var variant = new ProductVariant(product, "SBS-ADMIN-PRICE-TEST", null, "Tan",
            new BigDecimal("2400.00"), 2, false);
        ReflectionTestUtils.setField(variant, "id", variantId);
        when(products.findById(productId)).thenReturn(Optional.of(product));
        when(variants.findAllByIdInForUpdate(List.of(variantId))).thenReturn(List.of(variant));
        when(variants.existsBySkuAndIdNot("SBS-ADMIN-PRICE-TEST", variantId)).thenReturn(false);
        when(variants.findAllByProduct_IdOrderBySkuAsc(productId)).thenReturn(List.of(variant));
        when(images.findAllByProduct_IdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());
        var users = mock(UserAccountRepository.class);
        var actorId = UUID.randomUUID();
        var actor = mock(UserAccount.class);
        var priceChanges = mock(OperationsPriceChangeRepository.class);
        when(users.findById(actorId)).thenReturn(Optional.of(actor));

        var service = new AdminProductService(categories, products, variants, images,
            mock(ImageStorageService.class), mock(InventoryAdjustmentRepository.class),
            users, mock(CatalogueInventorySettingsRepository.class), priceChanges);
        var request = new AdminProductVariantRequest("SBS-ADMIN-PRICE-TEST", null, "Tan",
            new BigDecimal("2600.00"), null, 2, false, true, null);

        var result = service.updateVariant(productId, variantId, request, actorId);

        assertThat(variant.getPriceKes()).isEqualByComparingTo("2600.00");
        assertThat(result.variants().getFirst().priceKes()).isEqualByComparingTo("2600.00");
        var saved = ArgumentCaptor.forClass(OperationsPriceChange.class);
        verify(priceChanges).save(saved.capture());
        assertThat(saved.getValue().getPreviousPriceKes()).isEqualByComparingTo("2400.00");
        assertThat(saved.getValue().getNewPriceKes()).isEqualByComparingTo("2600.00");
        assertThat(saved.getValue().getChangedBy()).isSameAs(actor);
    }
}
