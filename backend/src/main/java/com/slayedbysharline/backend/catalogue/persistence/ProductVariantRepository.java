package com.slayedbysharline.backend.catalogue.persistence;

import java.util.List;
import java.util.Collection;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

	@Query("""
		select coalesce(sum(variant.stockOnHand), 0)
		from ProductVariant variant
		where variant.active = true
			and variant.product.status = :productStatus
			and variant.product.category.active = true
		""")
	long sumReadyStockForActiveProducts(
			@Param("productStatus") ProductStatus productStatus);

	List<ProductVariant> findAllByProduct_IdAndActiveTrueOrderBySkuAsc(UUID productId);

	List<ProductVariant> findAllByProduct_IdOrderBySkuAsc(UUID productId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
		select variant
		from ProductVariant variant
		join fetch variant.product product
		where product.id = :productId
		order by variant.id
		""")
	List<ProductVariant> findAllByProductIdForUpdate(@Param("productId") UUID productId);

	List<ProductVariant> findAllByProduct_IdInOrderByProduct_IdAscSkuAsc(
			Collection<UUID> productIds);

	List<ProductVariant> findAllByProduct_IdInAndActiveTrueOrderByProduct_IdAscSkuAsc(
			Collection<UUID> productIds);

	boolean existsBySku(String sku);

	boolean existsBySkuAndIdNot(String sku, UUID id);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
		select variant
		from ProductVariant variant
		join fetch variant.product product
		where variant.id in :variantIds
		order by variant.id
		""")
	List<ProductVariant> findAllByIdInForUpdate(@Param("variantIds") Collection<UUID> variantIds);

	List<ProductVariant> findAllByIdIn(Collection<UUID> variantIds);
}
