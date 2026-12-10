package com.slayedbysharline.backend.catalogue.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.catalogue.domain.CatalogueInventorySettings;

public interface CatalogueInventorySettingsRepository extends JpaRepository<CatalogueInventorySettings, Short> {}
