package com.slayedbysharline.backend.catalogue.api;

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
			@PageableDefault(size = 20) Pageable pageable) {
		return catalogueQueryService.listProducts(category, pageable);
	}

	@GetMapping("/{slug}")
	public ProductDetailResponse getProduct(@PathVariable String slug) {
		return catalogueQueryService.getProduct(slug);
	}
}
