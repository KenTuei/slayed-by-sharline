package com.slayedbysharline.backend.catalogue.persistence;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;

public interface ProductRepository extends JpaRepository<Product, UUID> {

	@EntityGraph(attributePaths = "category")
	@Query(
		value = """
			SELECT product
			FROM Product product
			WHERE product.status = :status
				AND product.category.active = TRUE
				AND EXISTS (
					SELECT variant.id
					FROM ProductVariant variant
					WHERE variant.product = product
						AND variant.active = TRUE
				)
			""",
		countQuery = """
			SELECT COUNT(product)
			FROM Product product
			WHERE product.status = :status
				AND product.category.active = TRUE
				AND EXISTS (
					SELECT variant.id
					FROM ProductVariant variant
					WHERE variant.product = product
						AND variant.active = TRUE
				)
			""")
	Page<Product> findPublicProducts(
			@Param("status") ProductStatus status,
			Pageable pageable);

	@EntityGraph(attributePaths = "category")
	@Query(
		value = """
			SELECT product
			FROM Product product
			WHERE product.category.slug = :categorySlug
				AND product.status = :status
				AND product.category.active = TRUE
				AND EXISTS (
					SELECT variant.id
					FROM ProductVariant variant
					WHERE variant.product = product
						AND variant.active = TRUE
				)
			""",
		countQuery = """
			SELECT COUNT(product)
			FROM Product product
			WHERE product.category.slug = :categorySlug
				AND product.status = :status
				AND product.category.active = TRUE
				AND EXISTS (
					SELECT variant.id
					FROM ProductVariant variant
					WHERE variant.product = product
						AND variant.active = TRUE
				)
			""")
	Page<Product> findPublicProductsByCategory(
			@Param("categorySlug") String categorySlug,
			@Param("status") ProductStatus status,
			Pageable pageable);

	@EntityGraph(attributePaths = "category")
	@Query("""
		SELECT product
		FROM Product product
		WHERE product.slug = :slug
			AND product.status = :status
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
