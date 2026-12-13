package com.slayedbysharline.backend.cart.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.cart.api.CartItemRequest;
import com.slayedbysharline.backend.cart.domain.CustomerCart;
import com.slayedbysharline.backend.cart.persistence.CustomerCartMergeRepository;
import com.slayedbysharline.backend.cart.persistence.CustomerCartRepository;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;

@ExtendWith(MockitoExtension.class)
class CustomerCartAvailabilityTest {

	@Mock private CustomerCartRepository cartRepository;
	@Mock private CustomerCartMergeRepository mergeRepository;
	@Mock private UserAccountRepository userAccountRepository;
	@Mock private ProductVariantRepository variantRepository;
	@Mock private ProductImageRepository imageRepository;
	@Mock private ImageStorageService imageStorageService;
	@InjectMocks private CustomerCartService cartService;

	@Test
	void rejectsOutOfStockVariantAndLeavesCartUnchanged() {
		UUID customerId = UUID.randomUUID();
		UUID variantId = UUID.randomUUID();
		var customer = new UserAccount("Cart Customer", "cart-customer@example.test",
			"test-password-hash", UserRole.CUSTOMER);
		var cart = new CustomerCart(customer);
		var product = new Product(null, "out-of-stock-shoe", "Out of stock shoe",
			"Test product", ProductStatus.ACTIVE);
		ReflectionTestUtils.setField(product, "id", UUID.randomUUID());
		var variant = new ProductVariant(product, "CART-OUT-OF-STOCK", "38", "Black",
			new BigDecimal("1800.00"), 0, false);
		ReflectionTestUtils.setField(variant, "id", variantId);
		when(cartRepository.findByCustomerIdForUpdate(customerId)).thenReturn(Optional.of(cart));
		when(variantRepository.findById(variantId)).thenReturn(Optional.of(variant));

		assertThatThrownBy(() -> cartService.addItem(customerId, new CartItemRequest(variantId, 1)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> org.assertj.core.api.Assertions.assertThat(
				((ResponseStatusException) error).getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
		org.assertj.core.api.Assertions.assertThat(cart.getItems()).isEmpty();
		verify(cartRepository, never()).save(any());
	}

	@Test
	void rejectsQuantityAboveStockWhenPreorderIsDisabled() {
		UUID customerId = UUID.randomUUID();
		UUID variantId = UUID.randomUUID();
		var cart = new CustomerCart(new UserAccount("Cart Customer", "cart-customer-2@example.test",
			"test-password-hash", UserRole.CUSTOMER));
		var product = new Product(null, "limited-stock-shoe", "Limited stock shoe",
			"Test product", ProductStatus.ACTIVE);
		ReflectionTestUtils.setField(product, "id", UUID.randomUUID());
		var variant = new ProductVariant(product, "CART-LIMITED-STOCK", "39", "Brown",
			new BigDecimal("2200.00"), 2, false);
		ReflectionTestUtils.setField(variant, "id", variantId);
		when(cartRepository.findByCustomerIdForUpdate(customerId)).thenReturn(Optional.of(cart));
		when(variantRepository.findById(variantId)).thenReturn(Optional.of(variant));

		assertThatThrownBy(() -> cartService.addItem(customerId, new CartItemRequest(variantId, 3)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> org.assertj.core.api.Assertions.assertThat(
				((ResponseStatusException) error).getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
		org.assertj.core.api.Assertions.assertThat(cart.getItems()).isEmpty();
		verify(cartRepository, never()).save(any());
	}
}
