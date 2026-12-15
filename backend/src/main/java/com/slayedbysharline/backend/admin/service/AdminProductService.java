package com.slayedbysharline.backend.admin.service;

import java.util.List;
import java.util.Map;
import java.util.HashSet;
import java.util.Set;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import java.math.BigDecimal;
import java.util.Optional;
import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Autowired;

import com.slayedbysharline.backend.admin.api.AdminProductRequest;
import com.slayedbysharline.backend.admin.api.AdminProductResponse;
import com.slayedbysharline.backend.admin.api.AdminProductUpdateRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantResponse;
import com.slayedbysharline.backend.admin.api.AdminBulkProductCreateRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantBulkItemRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantBulkUpdateRequest;
import com.slayedbysharline.backend.catalogue.api.ProductDetailResponse;
import com.slayedbysharline.backend.catalogue.api.ProductImageResponse;
import com.slayedbysharline.backend.catalogue.api.ProductSummaryResponse;
import com.slayedbysharline.backend.catalogue.api.ProductVariantResponse;
import com.slayedbysharline.backend.catalogue.api.CategoryResponse;
import com.slayedbysharline.backend.catalogue.domain.InventoryAdjustment;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.InventoryAdjustmentRepository;
import com.slayedbysharline.backend.catalogue.persistence.CatalogueInventorySettingsRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.operations.domain.OperationsPriceChange;
import com.slayedbysharline.backend.operations.persistence.OperationsPriceChangeRepository;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminProductService {
	@Autowired(required = false)
	private com.slayedbysharline.backend.operations.service.OperationsOfferService offerService;

	private static final Set<String> EU_SHOE_SIZE_LABELS = Set.of(
		"36", "37", "38", "39", "40", "41", "42", "43", "44", "45");

	private final ProductCategoryRepository categoryRepository;
	private final ProductRepository productRepository;
	private final ProductVariantRepository variantRepository;
	private final ProductImageRepository imageRepository;
	private final ImageStorageService imageStorage;
	private final InventoryAdjustmentRepository inventoryAdjustmentRepository;
	private final UserAccountRepository userAccountRepository;
	private final CatalogueInventorySettingsRepository inventorySettingsRepository;
	private final OperationsPriceChangeRepository priceChangeRepository;

	public AdminProductService(
			ProductCategoryRepository categoryRepository,
			ProductRepository productRepository,
			ProductVariantRepository variantRepository,
			ProductImageRepository imageRepository,
			ImageStorageService imageStorage,
			InventoryAdjustmentRepository inventoryAdjustmentRepository,
			UserAccountRepository userAccountRepository,
			CatalogueInventorySettingsRepository inventorySettingsRepository,
			OperationsPriceChangeRepository priceChangeRepository) {
		this.categoryRepository = categoryRepository;
		this.productRepository = productRepository;
		this.variantRepository = variantRepository;
		this.imageRepository = imageRepository;
		this.imageStorage = imageStorage;
		this.inventoryAdjustmentRepository = inventoryAdjustmentRepository;
		this.userAccountRepository = userAccountRepository;
		this.inventorySettingsRepository = inventorySettingsRepository;
		this.priceChangeRepository = priceChangeRepository;
	}

	@Transactional(readOnly = true)
	public List<AdminProductResponse> listProducts() {
		List<Product> products = productRepository.findAllByOrderByUpdatedAtDesc();
		if (products.isEmpty()) {
			return List.of();
		}
		List<UUID> productIds = products.stream().map(Product::getId).toList();
		Map<UUID, List<ProductVariant>> variantsByProduct = variantRepository
			.findAllByProduct_IdInOrderByProduct_IdAscSkuAsc(productIds)
			.stream()
			.collect(Collectors.groupingBy(variant -> variant.getProduct().getId()));
		Map<UUID, List<ProductImage>> imagesByProduct = imageRepository
			.findAllByProduct_IdInOrderByProduct_IdAscDisplayOrderAsc(productIds)
			.stream()
			.collect(Collectors.groupingBy(image -> image.getProduct().getId()));
		return products.stream()
			.map(product -> toResponse(
				product,
				variantsByProduct.getOrDefault(product.getId(), List.of()),
				imagesByProduct.getOrDefault(product.getId(), List.of())))
			.toList();
	}

	@Transactional
	public AdminProductResponse createProduct(AdminProductRequest request) {
		String slug = request.slug().trim();
		if (productRepository.existsBySlug(slug)) {
			throw conflict("A product already uses this URL slug.");
		}
		Product product = productRepository.save(new Product(
			getCategory(request.categorySlug().trim()),
			slug,
			request.name().trim(),
			request.description().trim(),
			ProductStatus.DRAFT));
		product.updateContent(trimToNull(request.shortDescription()), trimToNull(request.material()),
			trimToNull(request.productColour()), trimToNull(request.design()), trimToNull(request.fit()),
			trimToNull(request.occasion()), trimToNull(request.careInstructions()), request.newArrival(),
			request.featured(), request.storefrontVisible());
		return toResponse(product, List.of(), List.of());
	}

	@Transactional
	public AdminProductResponse createProductWithVariants(
			AdminBulkProductCreateRequest request,
			UUID actorId) {
		AdminProductResponse created = createProduct(request.product());
		Product product = getProduct(created.id());
		return saveBulkVariants(product, request.variants().stream()
			.map(variant -> new AdminProductVariantBulkItemRequest(null, variant))
			.toList(), actorId);
	}

	@Transactional
	public AdminProductResponse updateVariantsInBulk(
			UUID productId,
			AdminProductVariantBulkUpdateRequest request,
			UUID actorId) {
		return saveBulkVariants(getProduct(productId), request.variants(), actorId);
	}

	private AdminProductResponse saveBulkVariants(
			Product product,
			List<AdminProductVariantBulkItemRequest> items,
			UUID actorId) {
		UUID productId = product.getId();
		List<ProductVariant> current = variantRepository.findAllByProductIdForUpdate(productId);
		Map<UUID, ProductVariant> currentById = current.stream().collect(Collectors.toMap(
			ProductVariant::getId, variant -> variant));

		Set<UUID> seenIds = new HashSet<>();
		Set<String> seenCombinations = new HashSet<>();
		Set<String> seenSkus = new HashSet<>();
		for (AdminProductVariantBulkItemRequest item : items) {
			AdminProductVariantRequest request = item.variant();
			String sizeLabel = trimToNull(request.sizeLabel());
			String colorName = trimToNull(request.colorName());
			String combination = combinationKey(sizeLabel, colorName);
			if (!seenCombinations.add(combination)) {
				throw conflict("Each size and colour combination can only appear once.");
			}

			ProductVariant variant = null;
			if (item.id() != null) {
				if (!seenIds.add(item.id())) {
					throw conflict("A product option was included more than once.");
				}
				variant = currentById.get(item.id());
				if (variant == null) {
					throw new ResponseStatusException(HttpStatus.NOT_FOUND,
						"A product option could not be found for this product.");
				}
			}
			if (isFootwear(product.getCategory().getSlug())
					&& !EU_SHOE_SIZE_LABELS.contains(sizeLabel)
					&& (variant == null || !Objects.equals(sizeLabel, variant.getSizeLabel()))) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Choose an EU shoe size from 36 to 45 for each new footwear option.");
			}

			String sku = request.sku() == null ? "" : request.sku().trim();
			if (sku.isEmpty()) {
				sku = variant == null
					? generateVariantSku(product, sizeLabel, colorName, seenSkus)
					: variant.getSku();
			}
			if (!seenSkus.add(sku)) {
				throw conflict("Each product option must have a unique SKU.");
			}
			if (variant == null ? variantRepository.existsBySku(sku)
					: variantRepository.existsBySkuAndIdNot(sku, variant.getId())) {
				throw conflict("A product option already uses this SKU.");
			}

			if (variant == null) {
				variant = new ProductVariant(product, sku, sizeLabel, colorName,
					request.priceKes(), request.stockOnHand(), request.preorderEnabled());
				variant.updateUnitCostKes(request.unitCostKes());
				variant.updateDetails(sku, sizeLabel, colorName, request.priceKes(),
					request.stockOnHand(), request.preorderEnabled(), request.active());
				variantRepository.saveAndFlush(variant);
				if (request.stockOnHand() > 0) {
					saveStockAdjustment(variant, 0, request.stockOnHand(),
						request.stockAdjustmentReason(), actorId);
				}
				continue;
			}

			int previousStock = variant.getStockOnHand();
			recordPriceChange(variant, request.priceKes(), actorId);
			if (previousStock != request.stockOnHand()) {
				if (request.stockAdjustmentReason() == null || request.stockAdjustmentReason().isBlank()) {
					throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Enter a reason for every stock quantity change.");
				}
				variant.adjustStockTo(request.stockOnHand());
				saveStockAdjustment(variant, previousStock, request.stockOnHand(),
					request.stockAdjustmentReason(), actorId);
			}
			variant.updateDetails(sku, sizeLabel, colorName, request.priceKes(),
				variant.getStockOnHand(), request.preorderEnabled(), request.active());
			variant.updateUnitCostKes(request.unitCostKes());
		}

		for (ProductVariant variant : current) {
			if (!seenIds.contains(variant.getId()) && variant.isActive()) {
				variant.updateDetails(variant.getSku(), variant.getSizeLabel(), variant.getColorName(),
					variant.getPriceKes(), variant.getStockOnHand(), variant.isPreorderEnabled(), false);
			}
		}

		if (product.getStatus() == ProductStatus.ACTIVE
				&& variantRepository.findAllByProduct_IdOrderBySkuAsc(productId).stream()
					.filter(ProductVariant::isActive).count() == 0) {
			throw conflict("An active product must have at least one active option.");
		}
		variantRepository.flush();
		return loadResponse(product, productId);
	}

	private static String combinationKey(String sizeLabel, String colorName) {
		return (sizeLabel == null ? "" : sizeLabel.trim().toLowerCase()) + "|"
			+ (colorName == null ? "" : colorName.trim().toLowerCase());
	}

	private String generateVariantSku(Product product, String sizeLabel, String colorName,
			Set<String> reservedSkus) {
		String base = "SBS-" + skuToken(product.getSlug()) + "-"
			+ skuToken(colorName == null ? "STD" : colorName) + "-"
			+ skuToken(sizeLabel == null ? "ONE" : sizeLabel);
		if (base.length() > 90) base = base.substring(0, 90);
		String candidate = base;
		int suffix = 2;
		while (variantRepository.existsBySku(candidate) || reservedSkus.contains(candidate)) {
			String ending = "-" + suffix++;
			candidate = base.substring(0, Math.min(base.length(), 100 - ending.length())) + ending;
		}
		return candidate;
	}

	private static String skuToken(String value) {
		String token = value.toUpperCase().replaceAll("[^A-Z0-9]+", "-")
			.replaceAll("^-|-$", "");
		return token.isBlank() ? "OPTION" : token;
	}

	private static boolean isFootwear(String categorySlug) {
		return "womens-shoes".equals(categorySlug)
			|| "mens-shoes".equals(categorySlug)
			|| "sporty-footwear".equals(categorySlug);
	}

	@Transactional
	public AdminProductResponse updateProduct(
			UUID productId,
			AdminProductUpdateRequest request) {
		Product product = getProduct(productId);
		AdminProductRequest details = request.product();
		String slug = details.slug().trim();
		if (productRepository.existsBySlugAndIdNot(slug, productId)) {
			throw conflict("A product already uses this URL slug.");
		}
		ProductCategory category = getCategory(details.categorySlug().trim());
		if (request.status() == ProductStatus.ACTIVE
				&& variantRepository.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(productId).isEmpty()) {
			throw conflict("Add at least one active product option before publishing this product.");
		}
		product.updateDetails(
			category,
			slug,
			details.name().trim(),
			details.description().trim(),
			request.status());
		product.updateContent(
			trimToNull(details.shortDescription()), trimToNull(details.material()),
			trimToNull(details.productColour()), trimToNull(details.design()),
			trimToNull(details.fit()), trimToNull(details.occasion()),
			trimToNull(details.careInstructions()), details.newArrival(), details.featured(),
			details.storefrontVisible());
		return loadResponse(product, productId);
	}

	@Transactional
	public AdminProductResponse addVariant(
			UUID productId,
			AdminProductVariantRequest request,
			UUID actorId) {
		Product product = getProduct(productId);
		if (isFootwear(product.getCategory().getSlug())
				&& !EU_SHOE_SIZE_LABELS.contains(trimToNull(request.sizeLabel()))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
				"Choose an EU shoe size from 36 to 45 for each footwear option.");
		}
		String sku = request.sku() == null ? "" : request.sku().trim();
		if (sku.isEmpty()) sku = generateVariantSku(product,
			trimToNull(request.sizeLabel()), trimToNull(request.colorName()), Set.of());
		if (variantRepository.existsBySku(sku)) {
			throw conflict("A product option already uses this SKU.");
		}
		ProductVariant variant = new ProductVariant(
			product,
			sku,
			trimToNull(request.sizeLabel()),
			trimToNull(request.colorName()),
			request.priceKes(),
			request.stockOnHand(),
			request.preorderEnabled());
		variant.updateUnitCostKes(request.unitCostKes());
		if (!request.active()) {
			variant.updateDetails(
				sku,
				trimToNull(request.sizeLabel()),
				trimToNull(request.colorName()),
				request.priceKes(),
				request.stockOnHand(),
				request.preorderEnabled(),
				false);
		}
		variantRepository.saveAndFlush(variant);
		if (request.stockOnHand() > 0) {
			saveStockAdjustment(variant, 0, request.stockOnHand(), request.stockAdjustmentReason(), actorId);
		}
		return loadResponse(product, productId);
	}

	@Transactional
	public AdminProductResponse updateVariant(
			UUID productId,
			UUID variantId,
			AdminProductVariantRequest request,
			UUID actorId) {
		Product product = getProduct(productId);
		ProductVariant variant = variantRepository.findAllByIdInForUpdate(List.of(variantId))
			.stream()
			.findFirst()
			.filter(candidate -> candidate.getProduct().getId().equals(productId))
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Product option not found"));
		String requestedSize = trimToNull(request.sizeLabel());
		if (isFootwear(product.getCategory().getSlug())
				&& !EU_SHOE_SIZE_LABELS.contains(requestedSize)
				&& !Objects.equals(requestedSize, variant.getSizeLabel())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
				"Choose an EU shoe size from 36 to 45 for each new footwear option.");
		}
		String sku = request.sku() == null || request.sku().isBlank()
			? variant.getSku() : request.sku().trim();
		if (variantRepository.existsBySkuAndIdNot(sku, variantId)) {
			throw conflict("A product option already uses this SKU.");
		}
		if (product.getStatus() == ProductStatus.ACTIVE
				&& variant.isActive()
				&& !request.active()
				&& variantRepository.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(productId).size() == 1) {
			throw conflict("An active product must have at least one active option.");
		}
		int previousStock = variant.getStockOnHand();
		recordPriceChange(variant, request.priceKes(), actorId);
		if (previousStock != request.stockOnHand()) {
			if (request.stockAdjustmentReason() == null || request.stockAdjustmentReason().isBlank()) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Enter a reason for this stock adjustment.");
			}
			variant.adjustStockTo(request.stockOnHand());
			saveStockAdjustment(variant, previousStock, request.stockOnHand(),
				request.stockAdjustmentReason(), actorId);
		}
		variant.updateDetails(
			sku,
			trimToNull(request.sizeLabel()),
			trimToNull(request.colorName()),
			request.priceKes(),
			variant.getStockOnHand(),
			request.preorderEnabled(),
			request.active());
		variant.updateUnitCostKes(request.unitCostKes());
		return loadResponse(product, productId);
	}

	@Transactional(readOnly = true)
	public ProductDetailResponse storefrontPreview(String slug) {
		Product product = productRepository.findBySlug(slug)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
		List<ProductVariant> variants = variantRepository.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(product.getId());
		List<ProductImage> images = imageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(product.getId())
			.stream().filter(image -> !image.getAltText().startsWith(ProductImage.LEGACY_PLACEHOLDER_ALT_PREFIX)).toList();
		var quotes = previewPriceQuotes(variants);
		var productQuotes = variants.stream().map(variant -> quotes.get(variant.getId())).toList();
		var startingQuote = productQuotes.stream()
			.min(java.util.Comparator.comparing(
				com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::sellingPriceKes))
			.orElse(new com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote(
				BigDecimal.ZERO, BigDecimal.ZERO, false, null));
		var promotionalQuote = productQuotes.stream()
			.filter(com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::onOffer)
			.min(java.util.Comparator.comparing(
				com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::sellingPriceKes))
			.orElse(null);
		ProductSummaryResponse summary = new ProductSummaryResponse(
			product.getId(), product.getSlug(), product.getName(), product.getShortDescription(),
			toCategory(product.getCategory()), startingQuote.sellingPriceKes(),
			images.stream().findFirst().map(this::toImageResponse).orElse(null),
			variants.stream().anyMatch(v -> v.getStockOnHand() > 0),
			variants.stream().anyMatch(ProductVariant::isPreorderEnabled),
			product.isNewArrival(), product.isFeatured(), startingQuote.originalPriceKes(),
			startingQuote.onOffer(), productQuotes.stream()
				.anyMatch(com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::onOffer),
			productQuotes.stream()
				.map(com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote::revalidateAfterMs)
				.filter(Objects::nonNull).min(Long::compareTo).orElse(null),
			promotionalQuote == null ? null : promotionalQuote.sellingPriceKes(),
			promotionalQuote == null ? null : promotionalQuote.originalPriceKes());
		return new ProductDetailResponse(summary, product.getDescription(), product.getMaterial(),
			product.getProductColour(), product.getDesign(), product.getFit(), product.getOccasion(),
			product.getCareInstructions(), images.stream().map(this::toImageResponse).toList(),
			variants.stream().map(variant -> toPublicVariantResponse(variant, quotes)).toList());
	}

	private Map<UUID, com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote>
			previewPriceQuotes(List<ProductVariant> variants) {
		Instant now = Instant.now();
		if (offerService != null) return offerService.priceQuotes(variants, now);
		return variants.stream().collect(Collectors.toMap(ProductVariant::getId,
			variant -> new com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote(
				variant.getPriceKes(), variant.getPriceKes(), false, null)));
	}

	@Transactional(readOnly = true)
	public int lowStockThreshold() {
		return inventorySettingsRepository.findById((short) 1)
			.orElseThrow(() -> new IllegalStateException("Catalogue inventory settings are missing."))
			.getLowStockThreshold();
	}

	@Transactional
	public int updateLowStockThreshold(int threshold) {
		if (threshold < 0 || threshold > 100000) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a stock threshold from 0 to 100,000.");
		}
		var settings = inventorySettingsRepository.findById((short) 1)
			.orElseThrow(() -> new IllegalStateException("Catalogue inventory settings are missing."));
		settings.updateLowStockThreshold(threshold);
		return threshold;
	}

	private AdminProductResponse loadResponse(Product product, UUID productId) {
		return toResponse(product, variantRepository.findAllByProduct_IdOrderBySkuAsc(productId),
			imageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId));
	}

	private void saveStockAdjustment(ProductVariant variant, int previousStock, int newStock,
			String reason, UUID actorId) {
		if (reason == null || reason.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
				"Enter a reason for the initial stock quantity.");
		}
		UserAccount actor = userAccountRepository.findById(actorId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
				"The signed-in administrator could not be found."));
		inventoryAdjustmentRepository.save(new InventoryAdjustment(variant, previousStock, newStock,
			reason.trim(), actor));
	}

	private void recordPriceChange(ProductVariant variant, BigDecimal newPrice, UUID actorId) {
		BigDecimal previousPrice = variant.getPriceKes();
		if (previousPrice.compareTo(newPrice) == 0) return;
		UserAccount actor = userAccountRepository.findById(actorId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
				"The signed-in administrator could not be found."));
		priceChangeRepository.save(new OperationsPriceChange(variant, previousPrice, newPrice, actor));
	}

	private Product getProduct(UUID productId) {
		return productRepository.findById(productId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Product not found"));
	}

	private ProductCategory getCategory(String categorySlug) {
		return categoryRepository.findBySlugAndActiveTrue(categorySlug)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Active product category not found"));
	}

	private AdminProductResponse toResponse(Product product, List<ProductVariant> variants,
			List<ProductImage> images) {
		ProductCategory category = product.getCategory();
		List<ProductVariant> activeVariants = variants.stream().filter(ProductVariant::isActive).toList();
		BigDecimal priceFrom = activeVariants.stream().map(ProductVariant::getPriceKes)
			.min(BigDecimal::compareTo).orElse(null);
		int totalStock = activeVariants.stream().mapToInt(ProductVariant::getStockOnHand).sum();
		return new AdminProductResponse(
			product.getId(),
			product.getSlug(),
			product.getName(),
			product.getDescription(),
			product.getShortDescription(), product.getMaterial(), product.getProductColour(),
			product.getDesign(), product.getFit(), product.getOccasion(), product.getCareInstructions(),
			product.getStatus(),
			product.isNewArrival(), product.isFeatured(), product.isStorefrontVisible(),
			new CategoryResponse(
				category.getId(),
				category.getSlug(),
				category.getName(),
				category.getDisplayOrder()),
			variants.stream().map(this::toVariantResponse).toList(),
			images.stream().filter(image -> !image.getAltText().startsWith(ProductImage.LEGACY_PLACEHOLDER_ALT_PREFIX))
				.map(this::toImageResponse).toList(),
			priceFrom, totalStock);
	}

	private CategoryResponse toCategory(ProductCategory category) {
		return new CategoryResponse(category.getId(), category.getSlug(), category.getName(), category.getDisplayOrder());
	}

	private ProductImageResponse toImageResponse(ProductImage image) {
		return new ProductImageResponse(imageStorage.getUrl(image.getImageLocation()), image.getAltText(),
			image.getDisplayOrder(), image.getId());
	}

	private ProductVariantResponse toPublicVariantResponse(ProductVariant variant,
			Map<UUID, com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote> quotes) {
		var quote = quotes.get(variant.getId());
		return new ProductVariantResponse(variant.getId(), variant.getSku(), variant.getSizeLabel(),
			variant.getColorName(), quote.sellingPriceKes(), variant.getStockOnHand(), variant.isActive(),
			variant.getStockOnHand() > 0, variant.isPreorderEnabled(), quote.originalPriceKes(),
			quote.onOffer(), quote.revalidateAfterMs());
	}

	private AdminProductVariantResponse toVariantResponse(ProductVariant variant) {
		return new AdminProductVariantResponse(
			variant.getId(),
			variant.getSku(),
			variant.getSizeLabel(),
			variant.getColorName(),
			variant.getPriceKes(),
			variant.getUnitCostKes(),
			variant.getStockOnHand(),
			variant.isPreorderEnabled(),
			variant.isActive());
	}

	private String trimToNull(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}

	private ResponseStatusException conflict(String message) {
		return new ResponseStatusException(HttpStatus.CONFLICT, message);
	}
}
