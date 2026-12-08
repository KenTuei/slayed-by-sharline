package com.slayedbysharline.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Prevents accidental use of container-local files in production deployments. */
@Component
@Profile("prod")
@ConditionalOnProperty(name = "app.storage.backend", havingValue = "local", matchIfMissing = true)
public class ProductionImageStorageConfiguration {
	public ProductionImageStorageConfiguration(
			@Value("${IMAGE_STORAGE_LOCAL_PATH:}") String durablePath) {
		if (durablePath.isBlank()) {
			throw new IllegalStateException(
					"Production local image storage requires IMAGE_STORAGE_LOCAL_PATH to point to a persistent mounted directory; configure Cloudinary for ephemeral hosts.");
		}
	}
}
