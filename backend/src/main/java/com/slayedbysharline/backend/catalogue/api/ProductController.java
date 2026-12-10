package com.slayedbysharline.backend.catalogue.api;

import java.math.BigDecimal;

import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.catalogue.service.CatalogueQueryService;

@RestController
@RequestMapping("/api/products")
public class ProductController {

	private final CatalogueQueryService catalogueQueryService;

	public ProductController(CatalogueQueryService catalogueQueryService) {
		this.catalogueQueryService = catalogueQueryService;
	}

	@GetMapping
	public PageResponse<ProductSummaryResponse> listProducts(
			@RequestParam(required = false) String category,
			@RequestParam(required = false) String search,
			@RequestParam(name = "variantSize", required = false) String size,
			@RequestParam(required = false) String color,
			@RequestParam(required = false) BigDecimal minPrice,
			@RequestParam(required = false) BigDecimal maxPrice,
			@RequestParam(required = false) String availability,
			@RequestParam(required = false) Boolean featured,
			@RequestParam(required = false) Boolean newArrival,
			@RequestParam(defaultValue = "newest") String sort,
			@PageableDefault(size = 20) Pageable pageable) {
		if (featured == null && newArrival == null) {
			return catalogueQueryService.listProducts(category, search, size, color, minPrice,
				maxPrice, availability, sort, pageable);
		}
		return catalogueQueryService.listProducts(category, search, size, color, minPrice,
			maxPrice, availability, sort, featured, newArrival, pageable);
	}

	@GetMapping("/{slug}")
	public ProductDetailResponse getProduct(@PathVariable String slug) {
		return catalogueQueryService.getProduct(slug);
	}
}
