package com.slayedbysharline.backend.catalogue.persistence;

import java.util.List;
import java.util.Collection;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.catalogue.domain.ProductImage;

public interface ProductImageRepository extends JpaRepository<ProductImage, UUID> {

	List<ProductImage> findAllByProduct_IdOrderByDisplayOrderAsc(UUID productId);

	List<ProductImage> findAllByProduct_IdInOrderByProduct_IdAscDisplayOrderAsc(
			Collection<UUID> productIds);
}
