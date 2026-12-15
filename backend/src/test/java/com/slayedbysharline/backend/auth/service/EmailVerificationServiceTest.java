package com.slayedbysharline.backend.auth.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.Instant;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import com.slayedbysharline.backend.auth.domain.*;
import com.slayedbysharline.backend.auth.persistence.*;

class EmailVerificationServiceTest {
 private EmailVerificationTokenRepository tokens; private UserAccountRepository accounts; private JavaMailSender mail; private EmailVerificationService service; private UserAccount account;
 @BeforeEach void setup(){ tokens=mock(EmailVerificationTokenRepository.class); accounts=mock(UserAccountRepository.class); mail=mock(JavaMailSender.class); service=new EmailVerificationService(tokens,accounts,mail); ReflectionTestUtils.setField(service,"from","shop@example.com"); account=new UserAccount("Amina","amina@example.com","hash",UserRole.CUSTOMER); ReflectionTestUtils.setField(account,"id",UUID.randomUUID()); when(accounts.findByIdForUpdate(account.getId())).thenReturn(Optional.of(account)); }
 @Test void issueCreatesHashedExpiringTokenAndSendsMail(){ when(tokens.findTopByAccount_IdOrderByCreatedAtDesc(account.getId())).thenReturn(Optional.empty()); service.issue(account); verify(tokens).save(argThat(token->token.getTokenHash().length()==64&&token.getExpiresAt().isAfter(Instant.now()))); verify(mail).send(any(SimpleMailMessage.class)); }
 @Test void smtpFailureIsReportedAsEmailDeliveryFailure(){ when(tokens.findTopByAccount_IdOrderByCreatedAtDesc(account.getId())).thenReturn(Optional.empty()); doThrow(new MailSendException("SMTP unavailable")).when(mail).send(any(SimpleMailMessage.class)); assertThrows(EmailDeliveryException.class,()->service.issue(account)); }
 @Test void cooldownRejectsBeforeDeletingCurrentToken(){ EmailVerificationToken existing=new EmailVerificationToken(account,"saved-hash",Instant.now().plusSeconds(600)); when(tokens.findTopByAccount_IdOrderByCreatedAtDesc(account.getId())).thenReturn(Optional.of(existing)); assertThrows(VerificationCooldownException.class,()->service.issue(account)); verify(tokens,never()).deleteAllByAccount_Id(account.getId()); verify(tokens,never()).save(any()); }
 @Test void invalidTokenRejected(){ assertThrows(IllegalArgumentException.class,()->service.confirm("bad-token")); }
 @Test void validTokenVerifiesAccountAndBecomesSingleUse() throws Exception { String raw="valid-random-token"; String hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8))); EmailVerificationToken token=new EmailVerificationToken(account,hash,Instant.now().plusSeconds(600)); when(tokens.findByTokenHash(hash)).thenReturn(Optional.of(token)); service.confirm(raw); assertTrue(account.isEmailVerified()); assertNotNull(token.getUsedAt()); assertThrows(IllegalArgumentException.class,()->service.confirm(raw)); }
 @Test void expiredAndReusedTokensRejected(){ EmailVerificationToken expired=new EmailVerificationToken(account,"hash",Instant.now().minusSeconds(1)); when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(expired)); assertThrows(IllegalArgumentException.class,()->service.confirm("expired")); expired=new EmailVerificationToken(account,"hash",Instant.now().plusSeconds(600)); expired.markUsed(); when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(expired)); assertThrows(IllegalArgumentException.class,()->service.confirm("used")); }
}
