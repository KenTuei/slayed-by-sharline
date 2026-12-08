package com.slayedbysharline.backend.catalogue.storage;

import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.util.Iterator;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.springframework.web.multipart.MultipartFile;

/** Validates image bytes independently from the filename and browser MIME type. */
public record ProductImageContent(byte[] bytes, String contentType, String extension) {
	public static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

	public static ProductImageContent read(MultipartFile file) throws IOException {
		if (file == null || file.isEmpty()) {
			throw new InvalidProductImageException("Choose an image to upload.");
		}
		if (file.getSize() > MAX_FILE_SIZE) {
			throw new InvalidProductImageException("Image files must be 5 MB or smaller.");
		}

		byte[] bytes = file.getBytes();
		if (isJpeg(bytes)) {
			validateRaster(bytes, "JPEG");
			return new ProductImageContent(bytes, "image/jpeg", ".jpg");
		}
		if (isPng(bytes)) {
			validateRaster(bytes, "PNG");
			return new ProductImageContent(bytes, "image/png", ".png");
		}
		if (isWebp(bytes)) {
			validateWebpContainer(bytes);
			return new ProductImageContent(bytes, "image/webp", ".webp");
		}
		throw new InvalidProductImageException("Only valid JPEG, PNG and WebP image files are allowed.");
	}

	private static boolean isJpeg(byte[] bytes) {
		return bytes.length >= 3
				&& (bytes[0] & 0xff) == 0xff
				&& (bytes[1] & 0xff) == 0xd8
				&& (bytes[2] & 0xff) == 0xff;
	}

	private static boolean isPng(byte[] bytes) {
		byte[] signature = {(byte) 0x89, 'P', 'N', 'G', 0x0d, 0x0a, 0x1a, 0x0a};
		if (bytes.length < signature.length) return false;
		for (int i = 0; i < signature.length; i++) {
			if (bytes[i] != signature[i]) return false;
		}
		return true;
	}

	private static boolean isWebp(byte[] bytes) {
		return bytes.length >= 12
				&& bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
				&& bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
	}

	private static void validateRaster(byte[] bytes, String format) throws IOException {
		try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
			if (input == null) throw new InvalidProductImageException("The uploaded image is invalid.");
			Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
			if (!readers.hasNext()) throw new InvalidProductImageException("The uploaded image is not a valid " + format + " file.");
			ImageReader reader = readers.next();
			try {
				reader.setInput(input, true, true);
				int width = reader.getWidth(0);
				int height = reader.getHeight(0);
				if (width < 1 || height < 1 || width > 12000 || height > 12000
						|| (long) width * height > 50_000_000L) {
					throw new InvalidProductImageException("Image dimensions are too large.");
				}
				reader.read(0);
			} finally {
				reader.dispose();
			}
		} catch (InvalidProductImageException ex) {
			throw ex;
		} catch (IOException ex) {
			throw new InvalidProductImageException("The uploaded image is invalid.");
		} catch (RuntimeException ex) {
			throw new InvalidProductImageException("The uploaded image is invalid.");
		}
	}

	private static void validateWebpContainer(byte[] bytes) throws IOException {
		long declaredLength = Integer.toUnsignedLong(
				(bytes[4] & 0xff) | ((bytes[5] & 0xff) << 8) | ((bytes[6] & 0xff) << 16) | (bytes[7] << 24));
		if (declaredLength + 8 != bytes.length) {
			throw new InvalidProductImageException("The uploaded WebP file is incomplete or invalid.");
		}
		int position = 12;
		boolean hasImageData = false;
		while (position + 8 <= bytes.length) {
			String chunk = new String(bytes, position, 4, java.nio.charset.StandardCharsets.US_ASCII);
			long chunkLength = Integer.toUnsignedLong(
					(bytes[position + 4] & 0xff) | ((bytes[position + 5] & 0xff) << 8)
					| ((bytes[position + 6] & 0xff) << 16) | (bytes[position + 7] << 24));
			long next = position + 8L + chunkLength + (chunkLength & 1);
			if (next > bytes.length) throw new InvalidProductImageException("The uploaded WebP file is invalid.");
			if (chunk.equals("VP8 ")) {
				if (chunkLength < 10 || bytes[position + 11] != (byte) 0x9d
						|| bytes[position + 12] != 0x01 || bytes[position + 13] != 0x2a) {
					throw new InvalidProductImageException("The uploaded WebP image data is invalid.");
				}
				hasImageData = true;
			} else if (chunk.equals("VP8L")) {
				if (chunkLength < 5 || bytes[position + 8] != 0x2f) {
					throw new InvalidProductImageException("The uploaded WebP image data is invalid.");
				}
				hasImageData = true;
			}
			position = (int) next;
		}
		if (!hasImageData || position != bytes.length) {
			throw new InvalidProductImageException("The uploaded WebP file is invalid.");
		}
	}
}
