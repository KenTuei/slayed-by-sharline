package com.slayedbysharline.backend.catalogue.persistence;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.catalogue.domain.CuratedCombination;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;

public interface CuratedCombinationRepository extends JpaRepository<CuratedCombination, UUID> {

	@Query("""
		SELECT combination
		FROM CuratedCombination combination
		JOIN FETCH combination.shoeProduct shoe
		JOIN FETCH shoe.category shoeCategory
		JOIN FETCH combination.handbagProduct handbag
		JOIN FETCH handbag.category handbagCategory
		WHERE combination.active = TRUE
			AND shoe.status = :status
			AND handbag.status = :status
			AND shoe.storefrontVisible = TRUE
			AND handbag.storefrontVisible = TRUE
			AND shoeCategory.active = TRUE
			AND handbagCategory.active = TRUE
			AND shoeCategory.slug IN ('womens-shoes', 'mens-shoes', 'sporty-footwear')
			AND handbagCategory.slug = 'handbags'
			AND EXISTS (
				SELECT shoeVariant.id
				FROM ProductVariant shoeVariant
				WHERE shoeVariant.product = shoe
					AND shoeVariant.active = TRUE
			)
			AND EXISTS (
				SELECT handbagVariant.id
				FROM ProductVariant handbagVariant
				WHERE handbagVariant.product = handbag
					AND handbagVariant.active = TRUE
			)
		ORDER BY combination.displayOrder ASC
		""")
	List<CuratedCombination> findPublicCombinations(
			@Param("status") ProductStatus status);
}
