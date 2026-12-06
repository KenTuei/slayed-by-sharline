package com.slayedbysharline.backend.catalogue.storage;

import java.io.IOException;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;

@Service
@ConditionalOnProperty(name = "app.storage.backend", havingValue = "cloudinary")
public class CloudinaryImageStorageService implements ImageStorageService {
	private static final Logger logger = LoggerFactory.getLogger(CloudinaryImageStorageService.class);

	private final Cloudinary cloudinary;

	public CloudinaryImageStorageService(Cloudinary cloudinary) {
		this.cloudinary = cloudinary;
	}

	@Override
	public String store(MultipartFile file, UUID productId, String altText) throws IOException {
		ProductImageContent content = ProductImageContent.read(file);

		String folder = "slayed-by-sharline/products/" + productId;
		String publicId = UUID.randomUUID().toString();

		try {
			@SuppressWarnings("unchecked")
			java.util.Map<String, Object> result = cloudinary.uploader()
					.upload(content.bytes(), ObjectUtils.asMap(
							"folder", folder,
							"public_id", publicId,
							"resource_type", "image",
							"overwrite", false));
			String secureUrl = (String) result.get("secure_url");
			if (secureUrl == null) throw new IOException("Cloudinary did not return a secure URL");
			return secureUrl;
		} catch (Exception ex) {
			try {
				cloudinary.uploader().destroy(folder + "/" + publicId, ObjectUtils.emptyMap());
			} catch (Exception cleanupError) {
				logger.warn("Could not clean up incomplete Cloudinary image upload {}", publicId, cleanupError);
			}
			if (ex instanceof IOException io) throw io;
			throw new IOException("Cloudinary image upload failed", ex);
		}
	}

	@Override
	public void delete(String imageLocation) throws IOException {
		if (imageLocation == null || imageLocation.isBlank()) {
			return;
		}
		String publicId = extractPublicId(imageLocation);
		if (publicId != null) {
			cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
		}
	}

	@Override
	public String getUrl(String imageLocation) {
		return imageLocation;
	}

	@Override
	public boolean isAvailable() {
		return true;
	}

	private String extractPublicId(String secureUrl) {
		int uploadIndex = secureUrl.indexOf("/upload/");
		if (uploadIndex >= 0) {
			String after = secureUrl.substring(uploadIndex + "/upload/".length());
			String[] segments = after.split("/", 2);
			if (segments.length == 2 && segments[0].matches("v\\d+")) after = segments[1];
			int query = after.indexOf('?');
			if (query >= 0) after = after.substring(0, query);
			int dot = after.lastIndexOf('.');
			return dot > after.lastIndexOf('/') ? after.substring(0, dot) : after;
		}
		return null;
	}
}
