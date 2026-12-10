package com.slayedbysharline.backend.catalogue.persistence;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.catalogue.domain.InventoryAdjustment;

public interface InventoryAdjustmentRepository extends JpaRepository<InventoryAdjustment, UUID> {
	List<InventoryAdjustment> findTop100ByOrderByAdjustedAtDesc();
	List<InventoryAdjustment> findTop50ByVariant_IdOrderByAdjustedAtDesc(UUID variantId);
}
