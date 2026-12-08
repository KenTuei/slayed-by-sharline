package com.slayedbysharline.backend.catalogue.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

class LocalImageStorageServiceTest {

	@TempDir
	Path temporaryDirectory;

	@Test
	void storesAndDeletesImageUsingGeneratedSafePath() throws Exception {
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		ImageIO.write(new BufferedImage(1, 1, BufferedImage.TYPE_INT_ARGB), "png", output);
		MockMultipartFile file = new MockMultipartFile(
				"file", "front.png", "image/png", output.toByteArray());
		UUID productId = UUID.randomUUID();
		LocalImageStorageService storage = new LocalImageStorageService(temporaryDirectory.toString());

		String location = storage.store(file, productId, "Front view");
		Path storedFile = temporaryDirectory.resolve(location).normalize();

		assertThat(location).startsWith(productId + "/").endsWith(".png");
		assertThat(storedFile.startsWith(temporaryDirectory)).isTrue();
		assertThat(Files.readAllBytes(storedFile)).containsExactly(output.toByteArray());
		assertThat(storage.getUrl(location)).isEqualTo("/api/uploads/" + location);

		storage.delete(location);

		assertThat(Files.exists(storedFile)).isFalse();
	}

	@Test
	void refusesPathTraversalOnDelete() {
		LocalImageStorageService storage = new LocalImageStorageService(temporaryDirectory.toString());

		assertThatThrownBy(() -> storage.delete("../../outside.png"))
				.isInstanceOf(java.io.IOException.class)
				.hasMessageContaining("path traversal");
	}
}
