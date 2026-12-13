package com.slayedbysharline.backend.auth.persistence;

import java.util.Optional;
import java.util.UUID;
import java.time.Instant;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.auth.domain.AuthSession;

public interface AuthSessionRepository extends JpaRepository<AuthSession, UUID> {
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select s from AuthSession s join fetch s.account where s.refreshTokenHash = :tokenHash")
	Optional<AuthSession> findByRefreshTokenHashForUpdate(@Param("tokenHash") String tokenHash);

	Optional<AuthSession> findByRefreshTokenHash(String tokenHash);

	@Query("select s from AuthSession s where s.id = :sessionId and s.account.id = :accountId")
	Optional<AuthSession> findByIdAndAccountId(@Param("sessionId") UUID sessionId,
			@Param("accountId") UUID accountId);
	long deleteByAbsoluteExpiresAtBefore(Instant now);
}
