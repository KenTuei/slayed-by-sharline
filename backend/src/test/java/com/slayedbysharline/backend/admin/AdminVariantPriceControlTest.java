package com.slayedbysharline.backend.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.slayedbysharline.backend.admin.api.AdminProductVariantRequest;
import com.slayedbysharline.backend.admin.service.AdminProductService;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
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

class AdminVariantPriceControlTest {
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

        var service = new AdminProductService(categories, products, variants, images,
            mock(ImageStorageService.class), mock(InventoryAdjustmentRepository.class),
            mock(UserAccountRepository.class), mock(CatalogueInventorySettingsRepository.class));
        var request = new AdminProductVariantRequest("SBS-ADMIN-PRICE-TEST", null, "Tan",
            new BigDecimal("2600.00"), null, 2, false, true, null);

        var result = service.updateVariant(productId, variantId, request, UUID.randomUUID());

        assertThat(variant.getPriceKes()).isEqualByComparingTo("2600.00");
        assertThat(result.variants().getFirst().priceKes()).isEqualByComparingTo("2600.00");
    }
}
