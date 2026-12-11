package com.slayedbysharline.backend.auth.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {

	Optional<UserAccount> findByEmail(String email);

	boolean existsByEmail(String email);
	boolean existsByPhoneNumber(String phoneNumber);
	Optional<UserAccount> findByPhoneNumber(String phoneNumber);

	List<UserAccount> findAllByRolesContainingOrderByCreatedAtDesc(UserRole role);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select account from UserAccount account where account.id = :id")
	Optional<UserAccount> findByIdForUpdate(@Param("id") UUID id);
}
