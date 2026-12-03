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

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

	List<ProductVariant> findAllByProduct_IdAndActiveTrueOrderBySkuAsc(UUID productId);

	List<ProductVariant> findAllByProduct_IdInAndActiveTrueOrderByProduct_IdAscSkuAsc(
			Collection<UUID> productIds);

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
