package com.slayedbysharline.backend.catalogue.api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.catalogue.service.CatalogueQueryService;

@RestController
@RequestMapping("/api/curated-combinations")
public class CuratedCombinationController {

	private final CatalogueQueryService catalogueQueryService;

	public CuratedCombinationController(CatalogueQueryService catalogueQueryService) {
		this.catalogueQueryService = catalogueQueryService;
	}

	@GetMapping
	public List<CuratedCombinationResponse> listCuratedCombinations() {
		return catalogueQueryService.listCuratedCombinations();
	}
}
