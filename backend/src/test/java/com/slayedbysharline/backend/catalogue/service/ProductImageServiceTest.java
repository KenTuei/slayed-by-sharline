package com.slayedbysharline.backend.catalogue.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;

@ExtendWith(MockitoExtension.class)
class ProductImageServiceTest {

	@Mock
	private ProductRepository productRepository;

	@Mock
	private ProductImageRepository productImageRepository;

	@Mock
	private ImageStorageService imageStorage;

	@InjectMocks
	private ProductImageService productImageService;

	@Test
	void uploadImageSavesImageAndReturnsIt() throws Exception {
		UUID productId = UUID.randomUUID();
		Product product = new Product(null, "slug", "name", "description", ProductStatus.DRAFT);

		MockMultipartFile file = new MockMultipartFile("file", "photo.jpg",
				"image/jpeg", new byte[] { 1, 2, 3 });

		when(productRepository.findByIdForUpdate(productId)).thenReturn(java.util.Optional.of(product));
		when(productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId))
				.thenReturn(List.of());
		when(imageStorage.store(any(), any(), any())).thenReturn(
				"uploads/product-images/" + productId + "/abc.jpg");
		when(productImageRepository.save(any(ProductImage.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		var result = productImageService.uploadImage(productId, file, "Front view");

		assertThat(result.getImageLocation()).isEqualTo(
				"uploads/product-images/" + productId + "/abc.jpg");
		assertThat(result.getAltText()).isEqualTo("Front view");
		assertThat(result.getDisplayOrder()).isZero();
	}

	@Test
	void uploadImageRejectsWhenProductNotFound() {
		UUID productId = UUID.randomUUID();
		MockMultipartFile file = new MockMultipartFile("file", "photo.jpg",
				"image/jpeg", new byte[] { 1, 2, 3 });

		when(productRepository.findByIdForUpdate(productId)).thenReturn(java.util.Optional.empty());

		ResponseStatusException ex = catchThrowableOfType(() ->
				productImageService.uploadImage(productId, file, "Front view"), ResponseStatusException.class);

		assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
	}

	@Test
	void uploadImageRejectsWhenAtMaxImages() throws Exception {
		UUID productId = UUID.randomUUID();
		Product product = new Product(null, "slug", "name", "description", ProductStatus.DRAFT);

		var existing = List.of(
				newProductImage(product, "loc1", "alt1", 0),
				newProductImage(product, "loc2", "alt2", 1),
				newProductImage(product, "loc3", "alt3", 2),
				newProductImage(product, "loc4", "alt4", 3),
				newProductImage(product, "loc5", "alt5", 4));

		when(productRepository.findByIdForUpdate(productId)).thenReturn(java.util.Optional.of(product));
		when(productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId))
				.thenReturn(existing);

		MockMultipartFile file = new MockMultipartFile("file", "photo.jpg",
				"image/jpeg", new byte[] { 1, 2, 3 });

		ResponseStatusException ex = catchThrowableOfType(() ->
				productImageService.uploadImage(productId, file, "Extra"), ResponseStatusException.class);

		assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
		verify(imageStorage, never()).store(any(), any(), any());
	}

	@Test
	void deleteImageRemovesFromStorageAndDatabase() throws Exception {
		UUID productId = UUID.randomUUID();
		UUID imageId = UUID.randomUUID();
		Product product = new Product(null, "slug", "name", "description", ProductStatus.DRAFT);
		ReflectionTestUtils.setField(product, "id", productId);
		ProductImage image = newProductImage(product,
				"uploads/product-images/" + productId + "/abc.jpg", "alt", 0);
		image.setId(imageId);

		when(productImageRepository.findById(imageId)).thenReturn(java.util.Optional.of(image));
		when(productRepository.findByIdForUpdate(productId)).thenReturn(java.util.Optional.of(product));
		when(productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId))
				.thenReturn(List.of(image));

		productImageService.deleteImage(productId, imageId);

		verify(imageStorage).delete("uploads/product-images/" + productId + "/abc.jpg");
		verify(productImageRepository).delete(image);
	}

	@Test
	void deleteImageRejectsWhenImageBelongsToDifferentProduct() throws Exception {
		UUID productId = UUID.randomUUID();
		UUID otherProductId = UUID.randomUUID();
		UUID imageId = UUID.randomUUID();
		Product product = new Product(null, "slug", "name", "description", ProductStatus.DRAFT);
		Product otherProduct = new Product(null, "other-slug", "other", "description", ProductStatus.DRAFT);
		ReflectionTestUtils.setField(otherProduct, "id", otherProductId);
		ProductImage image = newProductImage(otherProduct, "loc", "alt", 0);
		image.setId(imageId);

		when(productRepository.findByIdForUpdate(productId)).thenReturn(java.util.Optional.of(product));
		when(productImageRepository.findById(imageId)).thenReturn(java.util.Optional.of(image));

		ResponseStatusException ex = catchThrowableOfType(() ->
				productImageService.deleteImage(productId, imageId), ResponseStatusException.class);

		assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
	}

	@Test
	void updateOrderAndPrimaryReordersImages() {
		UUID productId = UUID.randomUUID();
		UUID imageId1 = UUID.randomUUID();
		UUID imageId2 = UUID.randomUUID();
		Product product = new Product(null, "slug", "name", "description", ProductStatus.DRAFT);
		ProductImage image1 = newProductImage(product, "loc1", "alt1", 0);
		image1.setId(imageId1);
		ProductImage image2 = newProductImage(product, "loc2", "alt2", 1);
		image2.setId(imageId2);

		when(productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId))
				.thenReturn(List.of(image1, image2));
		when(productRepository.findByIdForUpdate(productId)).thenReturn(java.util.Optional.of(product));

		productImageService.updateOrderAndPrimary(productId, List.of(imageId2, imageId1));

		assertThat(image2.getDisplayOrder()).isZero();
		assertThat(image1.getDisplayOrder()).isOne();
		verify(productImageRepository).saveAllAndFlush(List.of(image1, image2));
		verify(productImageRepository).saveAll(List.of(image1, image2));
	}

	private ProductImage newProductImage(Product product, String location, String altText, int order) {
		return new ProductImage(product, location, altText, order);
	}
}
