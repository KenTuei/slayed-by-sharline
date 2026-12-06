package com.slayedbysharline.backend.catalogue.storage;

import java.io.IOException;
import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;

public interface ImageStorageService {

	/**
	 * Stores an uploaded image and returns the persistent location/URL that can be
	 * used to reference it in the catalogue.
	 *
	 * @param file     the uploaded image file
	 * @param productId the product the image belongs to
	 * @param altText   alt text for the image
	 * @return the stable image location/URL
	 * @throws IOException if the file cannot be stored
	 */
	String store(MultipartFile file, UUID productId, String altText) throws IOException;

	/**
	 * Deletes a previously stored image by its location/URL.
	 *
	 * @param imageLocation the image location returned by {@link #store}
	 * @throws IOException if the file cannot be deleted
	 */
	void delete(String imageLocation) throws IOException;

	/**
	 * Returns the public URL for a stored image location.
	 *
	 * @param imageLocation the image location
	 * @return the public URL
	 */
	String getUrl(String imageLocation);

	boolean isAvailable();
}