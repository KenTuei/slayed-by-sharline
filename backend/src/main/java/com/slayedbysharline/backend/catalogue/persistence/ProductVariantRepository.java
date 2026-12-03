package com.slayedbysharline.backend.catalogue.persistence;

import java.util.List;
import java.util.Collection;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.catalogue.domain.ProductVariant;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

	List<ProductVariant> findAllByProduct_IdAndActiveTrueOrderBySkuAsc(UUID productId);

	List<ProductVariant> findAllByProduct_IdInAndActiveTrueOrderByProduct_IdAscSkuAsc(
			Collection<UUID> productIds);
}
