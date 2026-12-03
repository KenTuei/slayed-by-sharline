package com.slayedbysharline.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class SlayedBySharlineBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(SlayedBySharlineBackendApplication.class, args);
	}

}
