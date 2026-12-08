package com.slayedbysharline.backend.catalogue.storage;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;

@Service
@ConditionalOnProperty(name = "app.storage.backend", havingValue = "local", matchIfMissing = true)
public class LocalImageStorageService implements ImageStorageService {

	private final Path uploadRoot;

	public LocalImageStorageService(
			@Value("${app.storage.local.path:uploads/product-images}") String uploadPath) {
		this.uploadRoot = Paths.get(uploadPath).toAbsolutePath().normalize();
		try {
			Files.createDirectories(this.uploadRoot);
		} catch (IOException ex) {
			throw new IllegalStateException("Could not create upload directory", ex);
		}
	}

	@Override
	public String store(MultipartFile file, UUID productId, String altText) throws IOException {
		ProductImageContent content = ProductImageContent.read(file);

		Path productDir = uploadRoot.resolve(productId.toString());
		Files.createDirectories(productDir);

		String safeName = UUID.randomUUID() + content.extension();
		Path target = productDir.resolve(safeName);

		try {
			Files.write(target, content.bytes());
		} catch (IOException ex) {
			Files.deleteIfExists(target);
			throw new IOException("Could not store image file", ex);
		}

		return productId.toString() + "/" + safeName;
	}

	@Override
	public void delete(String imageLocation) throws IOException {
		if (imageLocation == null || imageLocation.isBlank()) {
			return;
		}
		if (imageLocation.startsWith("https://") || imageLocation.startsWith("http://")) {
			return;
		}
		Path target = uploadRoot.resolve(imageLocation).normalize();
		if (!target.startsWith(uploadRoot)) {
			throw new IOException("Invalid image location: path traversal detected");
		}
		Files.deleteIfExists(target);
	}

	@Override
	public String getUrl(String imageLocation) {
		if (imageLocation.startsWith("https://") || imageLocation.startsWith("http://")) {
			return imageLocation;
		}
		return "/api/uploads/" + imageLocation;
	}

	@Override
	public boolean isAvailable() {
		return true;
	}

}
