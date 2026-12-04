package com.slayedbysharline.backend.personalorders.service;

import jakarta.annotation.PostConstruct;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.util.StringUtils;

@Component
@ConditionalOnProperty(
	name = "app.notifications.personal-orders.email-enabled",
	havingValue = "true")
public class PersonalOrderEmailNotificationListener {

	private static final Logger logger =
		LoggerFactory.getLogger(PersonalOrderEmailNotificationListener.class);

	private final JavaMailSender mailSender;
	private final String host;
	private final String recipient;
	private final String sender;

	public PersonalOrderEmailNotificationListener(
			JavaMailSender mailSender,
			@Value("${spring.mail.host:}") String host,
			@Value("${app.notifications.personal-orders.email-to:}") String recipient,
			@Value("${app.notifications.personal-orders.email-from:}") String sender) {
		this.mailSender = mailSender;
		this.host = host;
		this.recipient = recipient;
		this.sender = sender;
	}

	@PostConstruct
	void validateConfiguration() {
		if (!StringUtils.hasText(host)
				|| !StringUtils.hasText(recipient)
				|| !StringUtils.hasText(sender)) {
			throw new IllegalStateException(
				"Personal Orders email requires MAIL_HOST, PERSONAL_ORDERS_NOTIFICATION_EMAIL, and MAIL_FROM.");
		}
	}

	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void sendNotification(PersonalOrderRequestSubmittedEvent event) {
		var request = event.request();
		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(sender);
		message.setTo(recipient);
		message.setSubject("New Personal Orders enquiry");
		message.setText("""
			A customer submitted a Personal Orders enquiry.

			Name: %s
			Phone: %s
			Email: %s

			Request:
			%s

			Reference: %s

			Review this enquiry in the Slayed By Sharline admin dashboard.
			This enquiry is not a confirmed order.
			""".formatted(
				request.getFullName(),
				request.getPhoneNumber(),
				request.getEmail() == null ? "Not provided" : request.getEmail(),
				request.getDescription(),
				request.getReferenceUrl() == null ? "Not provided" : request.getReferenceUrl()));
		try {
			mailSender.send(message);
		}
		catch (MailException exception) {
			logger.error(
				"Could not send business notification for Personal Orders enquiry {}",
				request.getId(),
				exception);
		}
	}
}
