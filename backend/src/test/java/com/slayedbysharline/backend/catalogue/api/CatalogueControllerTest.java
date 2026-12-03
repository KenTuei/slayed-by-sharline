package com.slayedbysharline.backend.catalogue.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;
import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.catalogue.service.CatalogueQueryService;
import com.slayedbysharline.backend.config.SecurityConfiguration;

@WebMvcTest(controllers = {
	CategoryController.class,
	ProductController.class,
	CuratedCombinationController.class
})
@Import(SecurityConfiguration.class)
class CatalogueControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private CatalogueQueryService catalogueQueryService;

	@MockitoBean
	private JwtDecoder jwtDecoder;

	@Test
	void listsPublicCategories() throws Exception {
		when(catalogueQueryService.listCategories()).thenReturn(List.of(
			new CategoryResponse(
				UUID.fromString("10000000-0000-4000-8000-000000000001"),
				"womens-shoes",
				"Women's Shoes",
				1)));

		mockMvc.perform(get("/api/categories"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[0].slug").value("womens-shoes"))
			.andExpect(jsonPath("$[0].name").value("Women's Shoes"));

		verify(catalogueQueryService).listCategories();
	}

	@Test
	void listsProductsWithCategoryAndDefaultPagination() throws Exception {
		when(catalogueQueryService.listProducts(
				eq("handbags"),
				isNull(),
				isNull(),
				isNull(),
				isNull(),
				isNull(),
				isNull(),
				eq("newest"),
				any(Pageable.class)))
			.thenReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));

		mockMvc.perform(get("/api/products")
				.param("category", "handbags")
				.param("sort", "newest"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.content").isArray())
			.andExpect(jsonPath("$.page").value(0))
			.andExpect(jsonPath("$.size").value(20));

		verify(catalogueQueryService).listProducts(
			eq("handbags"),
			isNull(),
			isNull(),
			isNull(),
			isNull(),
			isNull(),
			isNull(),
			eq("newest"),
			any(Pageable.class));
	}

	@Test
	void passesSearchAndProductFiltersToCatalogueService() throws Exception {
		when(catalogueQueryService.listProducts(
				eq("womens-shoes"),
				eq("leather"),
				eq("40"),
				eq("mocha"),
				eq(new BigDecimal("100")),
				eq(new BigDecimal("5000")),
				eq("ready-stock"),
				eq("price-asc"),
				any(Pageable.class)))
			.thenReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));

		mockMvc.perform(get("/api/products")
				.param("category", "womens-shoes")
				.param("search", "leather")
				.param("variantSize", "40")
				.param("color", "mocha")
				.param("minPrice", "100")
				.param("maxPrice", "5000")
				.param("availability", "ready-stock")
				.param("sort", "price-asc"))
			.andExpect(status().isOk());

		verify(catalogueQueryService).listProducts(
			eq("womens-shoes"),
			eq("leather"),
			eq("40"),
			eq("mocha"),
			eq(new BigDecimal("100")),
			eq(new BigDecimal("5000")),
			eq("ready-stock"),
			eq("price-asc"),
			any(Pageable.class));
	}

	@Test
	void returnsNotFoundForUnavailableProduct() throws Exception {
		when(catalogueQueryService.getProduct("missing-product"))
			.thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

		mockMvc.perform(get("/api/products/missing-product"))
			.andExpect(status().isNotFound());
	}

	@Test
	void deniesWritesToPublicCatalogueRoutes() throws Exception {
		mockMvc.perform(post("/api/products"))
			.andExpect(status().isForbidden());
	}
}
