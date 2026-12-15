package com.slayedbysharline.backend.catalogue.persistence;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import jakarta.persistence.LockModeType;

public interface ProductRepository extends JpaRepository<Product, UUID> {

	long countByStatus(ProductStatus status);
	boolean existsBySlug(String slug);
	Optional<Product> findBySlug(String slug);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select product from Product product where product.id = :id")
	Optional<Product> findByIdForUpdate(@Param("id") UUID id);

	boolean existsBySlugAndIdNot(String slug, UUID id);

	@EntityGraph(attributePaths = "category")
	List<Product> findAllByOrderByUpdatedAtDesc();

	@Query("""
		select count(product)
		from Product product
		where product.status = :status
			and product.storefrontVisible = true
			and product.category.active = true
			and exists (
				select variant.id
				from ProductVariant variant
				where variant.product = product
					and variant.active = true
			)
		""")
	long countPublicProducts(@Param("status") ProductStatus status);

	@EntityGraph(attributePaths = "category")
	@Query(
		value = """
			SELECT product
			FROM Product product
			WHERE product.status = :status
				AND product.storefrontVisible = TRUE
				AND product.category.active = TRUE
				AND (:featured IS NULL OR product.featured = :featured)
				AND (:newArrival IS NULL OR product.newArrival = :newArrival)
				AND (:categorySlug IS NULL OR product.category.slug = :categorySlug)
				AND (
					:search = ''
					OR LOWER(product.name) LIKE LOWER(CONCAT('%', :search, '%'))
					OR LOWER(product.description) LIKE LOWER(CONCAT('%', :search, '%'))
					OR LOWER(product.category.name) LIKE LOWER(CONCAT('%', :search, '%'))
				)
				AND EXISTS (
					SELECT variant.id
					FROM ProductVariant variant
					WHERE variant.product = product
						AND variant.active = TRUE
						AND (:size = '' OR LOWER(variant.sizeLabel) LIKE LOWER(CONCAT('%', :size, '%')))
						AND (:color = '' OR LOWER(variant.colorName) LIKE LOWER(CONCAT('%', :color, '%')))
						AND (:minPrice IS NULL OR variant.priceKes >= :minPrice)
						AND (:maxPrice IS NULL OR variant.priceKes <= :maxPrice)
						AND (
							:availability IS NULL
							OR (:availability = 'ready-stock' AND variant.stockOnHand > 0)
							OR (:availability = 'preorder' AND variant.preorderEnabled = TRUE)
							OR (:availability = 'unavailable'
								AND variant.stockOnHand = 0
								AND variant.preorderEnabled = FALSE
								AND NOT EXISTS (
									SELECT availableVariant.id
									FROM ProductVariant availableVariant
									WHERE availableVariant.product = product
										AND availableVariant.active = TRUE
										AND (
											availableVariant.stockOnHand > 0
											OR availableVariant.preorderEnabled = TRUE
										)
								))
						)
				)
			ORDER BY
				CASE WHEN :sortKey = 'price-asc' THEN (
					SELECT MIN(lowVariant.priceKes)
					FROM ProductVariant lowVariant
					WHERE lowVariant.product = product AND lowVariant.active = TRUE
				) END ASC,
				CASE WHEN :sortKey = 'price-desc' THEN (
					SELECT MIN(highVariant.priceKes)
					FROM ProductVariant highVariant
					WHERE highVariant.product = product AND highVariant.active = TRUE
				) END DESC,
				CASE WHEN :sortKey = 'name-asc' THEN LOWER(product.name) END ASC,
				CASE WHEN :sortKey = 'newest' THEN product.createdAt END DESC,
				product.name ASC
			""",
		countQuery = """
			SELECT COUNT(product)
			FROM Product product
			WHERE product.status = :status
				AND product.storefrontVisible = TRUE
				AND product.category.active = TRUE
				AND (:featured IS NULL OR product.featured = :featured)
				AND (:newArrival IS NULL OR product.newArrival = :newArrival)
				AND (:categorySlug IS NULL OR product.category.slug = :categorySlug)
				AND (
					:search = ''
					OR LOWER(product.name) LIKE LOWER(CONCAT('%', :search, '%'))
					OR LOWER(product.description) LIKE LOWER(CONCAT('%', :search, '%'))
					OR LOWER(product.category.name) LIKE LOWER(CONCAT('%', :search, '%'))
				)
				AND EXISTS (
					SELECT variant.id
					FROM ProductVariant variant
					WHERE variant.product = product
						AND variant.active = TRUE
						AND (:size = '' OR LOWER(variant.sizeLabel) LIKE LOWER(CONCAT('%', :size, '%')))
						AND (:color = '' OR LOWER(variant.colorName) LIKE LOWER(CONCAT('%', :color, '%')))
						AND (:minPrice IS NULL OR variant.priceKes >= :minPrice)
						AND (:maxPrice IS NULL OR variant.priceKes <= :maxPrice)
						AND (
							:availability IS NULL
							OR (:availability = 'ready-stock' AND variant.stockOnHand > 0)
							OR (:availability = 'preorder' AND variant.preorderEnabled = TRUE)
							OR (:availability = 'unavailable'
								AND variant.stockOnHand = 0
								AND variant.preorderEnabled = FALSE
								AND NOT EXISTS (
									SELECT availableVariant.id
									FROM ProductVariant availableVariant
									WHERE availableVariant.product = product
										AND availableVariant.active = TRUE
										AND (
											availableVariant.stockOnHand > 0
											OR availableVariant.preorderEnabled = TRUE
										)
								))
						)
				)
			""")
	Page<Product> findPublicProducts(
			@Param("status") ProductStatus status,
			@Param("featured") Boolean featured,
			@Param("newArrival") Boolean newArrival,
			@Param("categorySlug") String categorySlug,
			@Param("search") String search,
			@Param("size") String size,
			@Param("color") String color,
			@Param("minPrice") BigDecimal minPrice,
			@Param("maxPrice") BigDecimal maxPrice,
			@Param("availability") String availability,
			@Param("sortKey") String sortKey,
			Pageable pageable);

	@EntityGraph(attributePaths = "category")
	@Query("""
		SELECT product
		FROM Product product
		WHERE product.slug = :slug
			AND product.status = :status
			AND product.storefrontVisible = TRUE
			AND product.category.active = TRUE
			AND EXISTS (
				SELECT variant.id
				FROM ProductVariant variant
				WHERE variant.product = product
					AND variant.active = TRUE
			)
		""")
	Optional<Product> findPublicProductBySlug(
			@Param("slug") String slug,
			@Param("status") ProductStatus status);
}
