package com.slayedbysharline.backend.catalogue.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.catalogue.domain.ProductCategory;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, UUID> {

	List<ProductCategory> findAllByActiveTrueOrderByDisplayOrderAsc();

	Optional<ProductCategory> findBySlugAndActiveTrue(String slug);
}
