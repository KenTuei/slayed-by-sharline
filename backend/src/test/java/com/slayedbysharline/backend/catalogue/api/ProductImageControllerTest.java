package com.slayedbysharline.backend.catalogue.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.service.ProductImageService;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;
import com.slayedbysharline.backend.config.SecurityConfiguration;

@WebMvcTest(ProductImageController.class)
@Import(SecurityConfiguration.class)
class ProductImageControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private ProductImageService productImageService;

	@MockitoBean
	private ProductRepository productRepository;

	@MockitoBean
	private ProductImageRepository productImageRepository;

	@MockitoBean
	private JwtDecoder jwtDecoder;

	@MockitoBean
	private ImageStorageService imageStorage;

	@Test
	void uploadImageRequiresAdminRole() throws Exception {
		UUID productId = UUID.randomUUID();
		MockMultipartFile file = new MockMultipartFile("file", "photo.jpg",
				"image/jpeg", new byte[] { 1, 2, 3 });

		mockMvc.perform(multipart("/api/admin/products/{productId}/images", productId)
				.file(file)
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CUSTOMER"))))
				.andExpect(status().isForbidden());
	}

	@Test
	void uploadImageSucceedsForAdmin() throws Exception {
		UUID productId = UUID.randomUUID();
		MockMultipartFile file = new MockMultipartFile("file", "photo.jpg",
				"image/jpeg", new byte[] { 1, 2, 3 });

		when(productRepository.existsById(productId)).thenReturn(true);
		when(productImageService.uploadImage(eq(productId), any(), any()))
				.thenReturn(new com.slayedbysharline.backend.catalogue.domain.ProductImage(
						null, "uploads/product-images/" + productId + "/abc.jpg", "Front view", 0));

		mockMvc.perform(multipart("/api/admin/products/{productId}/images", productId)
				.file(file)
				.param("altText", "Front view")
				.with(csrf())
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.altText").value("Front view"))
				.andExpect(jsonPath("$.displayOrder").value(0));
	}

	@Test
	void listImagesReturnsProductImages() throws Exception {
		UUID productId = UUID.randomUUID();

		when(productRepository.existsById(productId)).thenReturn(true);
		when(productImageService.getProductImages(productId)).thenReturn(List.of(
				new com.slayedbysharline.backend.catalogue.domain.ProductImage(
						null, "uploads/product-images/" + productId + "/img1.jpg", "Front view", 0),
				new com.slayedbysharline.backend.catalogue.domain.ProductImage(
						null, "uploads/product-images/" + productId + "/img2.jpg", "Side view", 1)));

		mockMvc.perform(get("/api/admin/products/{productId}/images", productId)
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$").isArray())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].altText").value("Front view"))
				.andExpect(jsonPath("$[1].altText").value("Side view"));
	}

	@Test
	void deleteImageRequiresAdminRole() throws Exception {
		UUID productId = UUID.randomUUID();
		UUID imageId = UUID.randomUUID();

		mockMvc.perform(delete("/api/admin/products/{productId}/images/{imageId}", productId, imageId)
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CUSTOMER"))))
				.andExpect(status().isForbidden());
	}

	@Test
	void reorderImagesRequiresAdminRole() throws Exception {
		UUID productId = UUID.randomUUID();

		mockMvc.perform(put("/api/admin/products/{productId}/images/order", productId)
				.param("imageIds", UUID.randomUUID().toString())
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_OPERATIONS"))))
				.andExpect(status().isForbidden());
	}
}
