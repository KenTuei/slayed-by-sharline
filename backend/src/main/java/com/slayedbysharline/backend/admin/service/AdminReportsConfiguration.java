package com.slayedbysharline.backend.admin.service;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AdminReportsConfiguration {

	@Bean
	Clock applicationClock() {
		return Clock.systemUTC();
	}
}
