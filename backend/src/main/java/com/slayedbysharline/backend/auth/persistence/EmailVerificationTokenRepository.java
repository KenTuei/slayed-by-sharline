package com.slayedbysharline.backend.auth.persistence;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import com.slayedbysharline.backend.auth.domain.EmailVerificationToken;
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, UUID> {
 Optional<EmailVerificationToken> findByTokenHash(String tokenHash);
 void deleteAllByAccount_Id(UUID accountId);
 Optional<EmailVerificationToken> findTopByAccount_IdOrderByCreatedAtDesc(UUID accountId);
}
