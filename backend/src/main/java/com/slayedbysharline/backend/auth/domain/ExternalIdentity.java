package com.slayedbysharline.backend.auth.domain;

import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.*;

@Entity
@Table(name="user_external_identities", uniqueConstraints={@UniqueConstraint(name="user_external_identities_provider_subject_unique",columnNames={"provider","subject"}),@UniqueConstraint(name="user_external_identities_user_provider_unique",columnNames={"user_account_id","provider"})})
public class ExternalIdentity {
 @Id @Column(nullable=false,updatable=false) private UUID id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_account_id",nullable=false) private UserAccount account;
 @Column(nullable=false,length=30) private String provider;
 @Column(nullable=false,length=255) private String subject;
 @Column(name="created_at",nullable=false) private Instant createdAt;
 protected ExternalIdentity() {}
 public ExternalIdentity(UserAccount account,String provider,String subject){this.id=UUID.randomUUID();this.account=account;this.provider=provider;this.subject=subject;this.createdAt=Instant.now();}
 public UserAccount getAccount(){return account;} public String getProvider(){return provider;} public String getSubject(){return subject;}
}
