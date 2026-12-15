package com.slayedbysharline.backend.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.slayedbysharline.backend.auth.domain.*;
import com.slayedbysharline.backend.auth.persistence.EmailVerificationTokenRepository;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@Service
public class EmailVerificationService {
 private final EmailVerificationTokenRepository tokens; private final UserAccountRepository accounts; private final JavaMailSender mail;
 private final SecureRandom random = new SecureRandom();
 @Value("${app.auth.email-verification.base-url:http://localhost:5173/verify-email}") private String baseUrl;
 @Value("${app.notifications.email-from:${MAIL_FROM:}}") private String from;
 public EmailVerificationService(EmailVerificationTokenRepository tokens, UserAccountRepository accounts, JavaMailSender mail) { this.tokens=tokens; this.accounts=accounts; this.mail=mail; }
 @Transactional public void issue(UserAccount account) {
  UserAccount locked = accounts.findByIdForUpdate(account.getId()).orElseThrow();
  tokens.findTopByAccount_IdOrderByCreatedAtDesc(locked.getId()).filter(previous -> previous.getCreatedAt().isAfter(Instant.now().minus(60, ChronoUnit.SECONDS))).ifPresent(previous -> { throw new VerificationCooldownException(); });
  tokens.deleteAllByAccount_Id(locked.getId()); byte[] bytes=new byte[32]; random.nextBytes(bytes); String raw=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  tokens.save(new EmailVerificationToken(locked, hash(raw), Instant.now().plus(24, ChronoUnit.HOURS)));
  if (from == null || from.isBlank()) throw new EmailDeliveryException("Email delivery is not configured. Set MAIL_FROM and SMTP settings.");
  SimpleMailMessage message=new SimpleMailMessage(); message.setFrom(from); message.setTo(locked.getEmail()); message.setSubject("Verify your Slayed By Sharline email");
  message.setText("Hello "+locked.getFullName()+",\n\nPlease verify your email to complete your Slayed By Sharline account. You can browse and sign in now, but email verification is required before ordering.\n\nVerify here (expires in 24 hours):\n"+baseUrl+"?token="+raw+"\n\nIf you did not create this account, you can ignore this email.");
  try { mail.send(message); }
  catch (MailException exception) { throw new EmailDeliveryException("The verification email could not be sent.", exception); }
 }
 @Transactional public void confirm(String raw) {
  if(raw==null||raw.length()>200) throw new IllegalArgumentException("This verification link is invalid or expired. Request a new email.");
  EmailVerificationToken token=tokens.findByTokenHash(hash(raw)).orElseThrow(()->new IllegalArgumentException("This verification link is invalid or expired. Request a new email."));
  if(token.getUsedAt()!=null||token.getExpiresAt().isBefore(Instant.now())) throw new IllegalArgumentException("This verification link is invalid or expired. Request a new email.");
  token.getAccount().verifyEmail(); token.markUsed();
 }
 private String hash(String raw) { try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8))); } catch(Exception e) { throw new IllegalStateException(e); } }
}
