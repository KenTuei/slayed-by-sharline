package com.slayedbysharline.backend.catalogue.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.catalogue.api.CategoryResponse;
import com.slayedbysharline.backend.catalogue.api.CuratedCombinationResponse;
import com.slayedbysharline.backend.catalogue.api.PageResponse;
import com.slayedbysharline.backend.catalogue.api.ProductDetailResponse;
import com.slayedbysharline.backend.catalogue.api.ProductImageResponse;
import com.slayedbysharline.backend.catalogue.api.ProductSummaryResponse;
import com.slayedbysharline.backend.catalogue.api.ProductVariantResponse;
import com.slayedbysharline.backend.catalogue.domain.CuratedCombination;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.CuratedCombinationRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;

@Service
public class CatalogueQueryService {
	@Autowired(required = false)
	private com.slayedbysharline.backend.operations.service.OperationsOfferService offerService;

	private static final int MAX_PAGE_SIZE = 100;
	private static final int MAX_FILTER_LENGTH = 100;
	private static final Set<String> ALLOWED_SORTS =
		Set.of("newest", "price-asc", "price-desc", "name-asc");
	private static final Set<String> ALLOWED_AVAILABILITY =
		Set.of("ready-stock", "preorder", "unavailable");

	private final ProductCategoryRepository productCategoryRepository;
	private final ProductRepository productRepository;
	private final ProductVariantRepository productVariantRepository;
	private final ProductImageRepository productImageRepository;
	private final CuratedCombinationRepository curatedCombinationRepository;
	private final ImageStorageService imageStorage;

	public CatalogueQueryService(
			ProductCategoryRepository productCategoryRepository,
			ProductRepository productRepository,
			ProductVariantRepository productVariantRepository,
			ProductImageRepository productImageRepository,
			CuratedCombinationRepository curatedCombinationRepository,
			ImageStorageService imageStorage) {
		this.productCategoryRepository = productCategoryRepository;
		this.productRepository = productRepository;
		this.productVariantRepository = productVariantRepository;
		this.productImageRepository = productImageRepository;
		this.curatedCombinationRepository = curatedCombinationRepository;
		this.imageStorage = imageStorage;
	}

	@Transactional(readOnly = true)
	public List<CategoryResponse> listCategories() {
		return productCategoryRepository.findAllByActiveTrueOrderByDisplayOrderAsc()
			.stream()
			.map(this::toCategoryResponse)
			.toList();
	}

	@Transactional(readOnly = true)
	public PageResponse<ProductSummaryResponse> listProducts(
			String categorySlug,
			String search,
			String size,
			String color,
			BigDecimal minPrice,
			BigDecimal maxPrice,
			String availability,
			String sort,
			Pageable pageable) {
		return listProducts(categorySlug, search, size, color, minPrice, maxPrice,
			availability, sort, null, null, pageable);
	}

	@Transactional(readOnly = true)
	public PageResponse<ProductSummaryResponse> listProducts(
			String categorySlug, String search, String size, String color,
			BigDecimal minPrice, BigDecimal maxPrice, String availability,
			String sort, Boolean featured, Boolean newArrival, Pageable pageable) {
		String normalizedCategorySlug = normalize(categorySlug);
		if (normalizedCategorySlug != null) {
			productCategoryRepository.findBySlugAndActiveTrue(normalizedCategorySlug)
				.orElseThrow(() -> new ResponseStatusException(
					HttpStatus.NOT_FOUND,
					"Product category not found"));
		}
		String normalizedSearch = normalizeFilter(search, "Search");
		String normalizedSize = normalizeFilter(size, "Size");
		String normalizedColor = normalizeFilter(color, "Colour");
		String normalizedAvailability = normalize(availability);
		String normalizedSort = normalize(sort);
		if (normalizedSort == null) {
			normalizedSort = "newest";
		}
		if (!ALLOWED_SORTS.contains(normalizedSort)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported sort option");
		}
		if (normalizedAvailability != null
				&& !ALLOWED_AVAILABILITY.contains(normalizedAvailability)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported availability filter");
		}
		if (minPrice != null && minPrice.signum() < 0
				|| maxPrice != null && maxPrice.signum() < 0
				|| minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid price range");
		}
		if (pageable.getPageSize() < 1) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page size must be positive");
		}

		Pageable boundedPageable = PageRequest.of(
			pageable.getPageNumber(),
			Math.min(pageable.getPageSize(), MAX_PAGE_SIZE));
		Page<Product> products = productRepository.findPublicProducts(
			ProductStatus.ACTIVE,
			featured,
			newArrival,
			normalizedCategorySlug,
			normalizedSearch,
			normalizedSize,
			normalizedColor,
			minPrice,
			maxPrice,
			normalizedAvailability,
			normalizedSort,
			boundedPageable);

		List<Product> productList = products.getContent();
		Map<UUID, List<ProductVariant>> variantsByProduct = loadVariants(productList);
		Map<UUID, List<ProductImage>> imagesByProduct = loadImages(productList);
		var quotes = priceQuotes(variantsByProduct.values().stream().flatMap(Collection::stream).toList());
		List<ProductSummaryResponse> content = productList.stream()
			.map(product -> toProductSummary(
				product,
				variantsByProduct.getOrDefault(product.getId(), List.of()),
				imagesByProduct.getOrDefault(product.getId(), List.of()), quotes))
			.toList();

		return new PageResponse<>(
			content,
			products.getNumber(),
			products.getSize(),
			products.getTotalElements(),
			products.getTotalPages());
	}

	private String normalizeFilter(String value, String label) {
		String normalizedValue = normalize(value);
		if (normalizedValue != null && normalizedValue.length() > MAX_FILTER_LENGTH) {
			throw new ResponseStatusException(
				HttpStatus.BAD_REQUEST,
				label + " filter is too long");
		}
		return normalizedValue == null ? "" : normalizedValue;
	}

	private String normalize(String value) {
		return value == null || value.isBlank()
			? null
			: value.trim().toLowerCase(Locale.ROOT);
	}

	@Transactional(readOnly = true)
	public ProductDetailResponse getProduct(String slug) {
		Product product = productRepository.findPublicProductBySlug(slug, ProductStatus.ACTIVE)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Product not found"));
		List<ProductVariant> variants = productVariantRepository
			.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(product.getId());
		List<ProductImage> images = productImageRepository
			.findAllByProduct_IdOrderByDisplayOrderAsc(product.getId());
		images = storefrontImages(images);
		var quotes = priceQuotes(variants);

		return new ProductDetailResponse(
			toProductSummary(product, variants, images, quotes),
			product.getDescription(),
			product.getMaterial(),
			product.getProductColour(),
			product.getDesign(),
			product.getFit(),
			product.getOccasion(),
			product.getCareInstructions(),
			images.stream().map(this::toImageResponse).toList(),
			variants.stream().map(variant -> toVariantResponse(variant, quotes)).toList());
	}

	@Transactional(readOnly = true)
	public List<CuratedCombinationResponse> listCuratedCombinations() {
		List<CuratedCombination> combinations =
			curatedCombinationRepository.findPublicCombinations(ProductStatus.ACTIVE);
		Map<UUID, Product> productsById = new LinkedHashMap<>();
		for (CuratedCombination combination : combinations) {
			productsById.putIfAbsent(
				combination.getShoeProduct().getId(),
				combination.getShoeProduct());
			productsById.putIfAbsent(
				combination.getHandbagProduct().getId(),
				combination.getHandbagProduct());
		}

		List<Product> products = new ArrayList<>(productsById.values());
		Map<UUID, List<ProductVariant>> variantsByProduct = loadVariants(products);
		Map<UUID, List<ProductImage>> imagesByProduct = loadImages(products);
		var quotes = priceQuotes(variantsByProduct.values().stream().flatMap(Collection::stream).toList());

		return combinations.stream()
			.map(combination -> new CuratedCombinationResponse(
				combination.getId(),
				combination.getTitle(),
				combination.getDescription(),
				combination.getDisplayOrder(),
				toProductSummary(
					combination.getShoeProduct(),
					variantsByProduct.getOrDefault(
						combination.getShoeProduct().getId(),
						List.of()),
					imagesByProduct.getOrDefault(
						combination.getShoeProduct().getId(),
						List.of()), quotes),
				toProductSummary(
					combination.getHandbagProduct(),
					variantsByProduct.getOrDefault(
						combination.getHandbagProduct().getId(),
						List.of()),
					imagesByProduct.getOrDefault(
						combination.getHandbagProduct().getId(),
						List.of()), quotes)))
			.toList();
	}

	private Map<UUID, List<ProductVariant>> loadVariants(Collection<Product> products) {
		if (products.isEmpty()) {
			return Map.of();
		}
		List<UUID> productIds = products.stream().map(Product::getId).toList();
		return productVariantRepository
			.findAllByProduct_IdInAndActiveTrueOrderByProduct_IdAscSkuAsc(productIds)
			.stream()
			.collect(Collectors.groupingBy(variant -> variant.getProduct().getId()));
	}

	private Map<UUID, List<ProductImage>> loadImages(Collection<Product> products) {
		if (products.isEmpty()) {
			return Map.of();
		}
		List<UUID> productIds = products.stream().map(Product::getId).toList();
		return productImageRepository
			.findAllByProduct_IdInOrderByProduct_IdAscDisplayOrderAsc(productIds)
			.stream()
			.collect(Collectors.groupingBy(image -> image.getProduct().getId()));
	}

	private ProductSummaryResponse toProductSummary(
			Product product,
			List<ProductVariant> variants,
			List<ProductImage> images,
			Map<UUID, com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote> quotes) {
		var productQuotes = variants.stream()
			.map(variant -> quotes.get(variant.getId()))
			.toList();
		var startingQuote = productQuotes.stream()
			.min(java.util.Comparator.comparing(
				com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::sellingPriceKes))
			.orElseThrow(() -> new IllegalStateException(
				"Public products must have at least one active variant"));
		var promotionalQuote = productQuotes.stream()
			.filter(com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::onOffer)
			.min(java.util.Comparator.comparing(
				com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::sellingPriceKes))
			.orElse(null);
		BigDecimal priceFromKes = startingQuote.sellingPriceKes();
		boolean readyStockAvailable = variants.stream()
			.anyMatch(variant -> variant.getStockOnHand() > 0);
		boolean preorderAvailable = variants.stream()
			.anyMatch(ProductVariant::isPreorderEnabled);
		ProductImageResponse primaryImage = storefrontImages(images).stream()
			.findFirst()
			.map(this::toImageResponse)
			.orElse(null);

		return new ProductSummaryResponse(
			product.getId(),
			product.getSlug(),
			product.getName(),
			product.getShortDescription(),
			toCategoryResponse(product.getCategory()),
			priceFromKes,
			primaryImage,
			readyStockAvailable,
			preorderAvailable,
			product.isNewArrival(),
			product.isFeatured(),
			startingQuote.originalPriceKes(),
			startingQuote.onOffer(),
			productQuotes.stream().anyMatch(com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::onOffer),
			productQuotes.stream().map(com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::revalidateAfterMs).filter(java.util.Objects::nonNull).min(Long::compareTo).orElse(null),
			promotionalQuote == null ? null : promotionalQuote.sellingPriceKes(),
			promotionalQuote == null ? null : promotionalQuote.originalPriceKes());
	}

	private List<ProductImage> storefrontImages(List<ProductImage> images) {
		return images.stream()
			.filter(image -> !image.getAltText()
				.startsWith(ProductImage.LEGACY_PLACEHOLDER_ALT_PREFIX))
			.toList();
	}

	private CategoryResponse toCategoryResponse(ProductCategory category) {
		return new CategoryResponse(
			category.getId(),
			category.getSlug(),
			category.getName(),
			category.getDisplayOrder());
	}

	private ProductImageResponse toImageResponse(ProductImage image) {
		return new ProductImageResponse(
			imageStorage.getUrl(image.getImageLocation()),
			image.getAltText(),
			image.getDisplayOrder(),
			image.getId());
	}

	private ProductVariantResponse toVariantResponse(ProductVariant variant, Map<UUID, com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote> quotes) {
		var quote = quotes.get(variant.getId());
		return new ProductVariantResponse(
			variant.getId(),
			variant.getSku(),
			variant.getSizeLabel(),
			variant.getColorName(),
			quote.sellingPriceKes(),
			variant.getStockOnHand(),
			variant.isActive(),
			variant.getStockOnHand() > 0,
			variant.isPreorderEnabled(),
			quote.originalPriceKes(),
			quote.onOffer(),
			quote.revalidateAfterMs());
	}

	private Map<UUID, com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote> priceQuotes(List<ProductVariant> variants) {
		java.time.Instant now = java.time.Instant.now();
		if (offerService != null) return offerService.priceQuotes(variants, now);
		return variants.stream().collect(Collectors.toMap(ProductVariant::getId,
			variant -> new com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote(variant.getPriceKes(), variant.getPriceKes(), false, null)));
	}
}
