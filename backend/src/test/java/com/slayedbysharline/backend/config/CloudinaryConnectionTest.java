package com.slayedbysharline.backend.config;

import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.cloudinary.Cloudinary;
import com.cloudinary.api.ApiResponse;

@SpringBootTest
@EnabledIfSystemProperty(named = "cloudinary.integration-test", matches = "true")
class CloudinaryConnectionTest {

    @Autowired
    private Cloudinary cloudinary;

    @Test
    void shouldAuthenticateWithCloudinary() throws Exception {
        ApiResponse response = cloudinary.api().ping(Map.of());

        assertNotNull(response, "Cloudinary should return an API response");

        System.out.println("Cloudinary authentication successful.");
        System.out.println("Cloudinary response: " + response);
    }
}
