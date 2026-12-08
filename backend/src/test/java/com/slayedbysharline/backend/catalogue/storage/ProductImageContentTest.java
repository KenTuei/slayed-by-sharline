package com.slayedbysharline.backend.catalogue.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class ProductImageContentTest {

	@Test
	void acceptsDecodedPngEvenWhenBrowserMimeTypeIsWrong() throws Exception {
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		ImageIO.write(new BufferedImage(1, 1, BufferedImage.TYPE_INT_ARGB), "png", output);
		MockMultipartFile file = new MockMultipartFile(
				"file", "photo.bin", "application/octet-stream", output.toByteArray());

		ProductImageContent content = ProductImageContent.read(file);

		assertThat(content.contentType()).isEqualTo("image/png");
		assertThat(content.extension()).isEqualTo(".png");
	}

	@Test
	void rejectsNonImageBytesEvenWhenBrowserClaimsPng() {
		MockMultipartFile file = new MockMultipartFile(
				"file", "photo.png", "image/png", "not an image".getBytes());

		assertThatThrownBy(() -> ProductImageContent.read(file))
				.isInstanceOf(InvalidProductImageException.class);
	}

	@Test
	void rejectsFilesAboveTheUploadLimit() {
		MockMultipartFile file = new MockMultipartFile(
				"file", "photo.jpg", "image/jpeg",
				new byte[(int) ProductImageContent.MAX_FILE_SIZE + 1]);

		assertThatThrownBy(() -> ProductImageContent.read(file))
				.isInstanceOf(InvalidProductImageException.class)
				.hasMessageContaining("5 MB");
	}
}
