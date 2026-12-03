package com.slayedbysharline.backend.catalogue.api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.catalogue.service.CatalogueQueryService;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

	private final CatalogueQueryService catalogueQueryService;

	public CategoryController(CatalogueQueryService catalogueQueryService) {
		this.catalogueQueryService = catalogueQueryService;
	}

	@GetMapping
	public List<CategoryResponse> listCategories() {
		return catalogueQueryService.listCategories();
	}
}
