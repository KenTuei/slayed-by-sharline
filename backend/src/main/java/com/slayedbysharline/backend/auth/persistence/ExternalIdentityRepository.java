package com.slayedbysharline.backend.auth.persistence;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import com.slayedbysharline.backend.auth.domain.ExternalIdentity;
public interface ExternalIdentityRepository extends JpaRepository<ExternalIdentity,UUID>{
 Optional<ExternalIdentity> findByProviderAndSubject(String provider,String subject);
 boolean existsByAccount_IdAndProvider(UUID accountId,String provider);
}
