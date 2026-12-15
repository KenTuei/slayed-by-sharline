package com.slayedbysharline.backend.auth.service;

import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.auth.domain.*;
import com.slayedbysharline.backend.auth.persistence.*;

@Service
public class GoogleIdentityService {
 private static final String PROVIDER="GOOGLE";
 private final JwtDecoder decoder; private final String clientId; private final UserAccountRepository accounts; private final ExternalIdentityRepository identities; private final PasswordEncoder passwords;
 @org.springframework.beans.factory.annotation.Autowired
 public GoogleIdentityService(@Value("${app.auth.google.client-id:}") String clientId, UserAccountRepository accounts, ExternalIdentityRepository identities, PasswordEncoder passwords) { this(clientId,accounts,identities,passwords,null); }
 GoogleIdentityService(String clientId,UserAccountRepository accounts,ExternalIdentityRepository identities,PasswordEncoder passwords,JwtDecoder testDecoder) {
  this.clientId=clientId; this.accounts=accounts; this.identities=identities; this.passwords=passwords;
  if(testDecoder!=null){this.decoder=testDecoder;return;}
  NimbusJwtDecoder nimbus=NimbusJwtDecoder.withJwkSetUri("https://www.googleapis.com/oauth2/v3/certs").build();
  OAuth2TokenValidator<Jwt> timestamps=JwtValidators.createDefault();
  OAuth2TokenValidator<Jwt> issuer=jwt->isAllowedGoogleIssuer(jwt.getIssuer()==null?null:jwt.getIssuer().toString())?OAuth2TokenValidatorResult.success():OAuth2TokenValidatorResult.failure(new org.springframework.security.oauth2.core.OAuth2Error("invalid_token","Google token issuer is invalid",null));
  OAuth2TokenValidator<Jwt> audience=jwt->jwt.getAudience()!=null&&jwt.getAudience().contains(clientId)?OAuth2TokenValidatorResult.success():OAuth2TokenValidatorResult.failure(new org.springframework.security.oauth2.core.OAuth2Error("invalid_token","Google token audience is invalid",null));
  nimbus.setJwtValidator(new DelegatingOAuth2TokenValidator<>(timestamps,issuer,audience)); this.decoder=nimbus;
 }
 static boolean isAllowedGoogleIssuer(String issuer) { return "https://accounts.google.com".equals(issuer)||"accounts.google.com".equals(issuer); }
 public GoogleClaims validate(String credential) {
  if(clientId==null||clientId.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Google Sign-In is not configured.");
  try { Jwt jwt=decoder.decode(credential); String subject=jwt.getSubject(), email=jwt.getClaimAsString("email"); Object verified=jwt.getClaims().get("email_verified");
   if(subject==null||subject.isBlank()||email==null||email.isBlank()||!(verified instanceof Boolean)||jwt.getExpiresAt()==null||!jwt.getExpiresAt().isAfter(java.time.Instant.now())||!isAllowedGoogleIssuer(jwt.getIssuer()==null?null:jwt.getIssuer().toString())||jwt.getAudience()==null||!jwt.getAudience().contains(clientId)) throw new IllegalArgumentException();
   return new GoogleClaims(subject,email.trim().toLowerCase(Locale.ROOT),Boolean.TRUE.equals(verified),jwt.getClaimAsString("name"));
  } catch(RuntimeException ex){throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Google sign-in could not be verified.");}
 }
 @Transactional public AuthResult authenticate(String credential) {
  GoogleClaims claims=validate(credential); if(!claims.emailVerified()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Google sign-in could not be verified.");
  var linked=identities.findByProviderAndSubject(PROVIDER,claims.subject());
  if(linked.isPresent()) { UserAccount existing=linked.get().getAccount(); if(!existing.getRoles().contains(UserRole.CUSTOMER)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Google sign-in could not be completed."); return new AuthResult(existing,false); }
  if(accounts.findByEmail(claims.email()).isPresent()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Google sign-in could not be completed. Sign in to your SBS account, then link Google from your profile.");
  UserAccount account=new UserAccount(cleanName(claims.name()),claims.email(),passwords.encode(UUID.randomUUID().toString()),UserRole.CUSTOMER); account.verifyEmail();
  account=accounts.saveAndFlush(account);
  try { identities.saveAndFlush(new ExternalIdentity(account,PROVIDER,claims.subject())); }
  catch(DataIntegrityViolationException ex){throw new ResponseStatusException(HttpStatus.CONFLICT,"Google sign-in could not be linked. Sign in to your SBS account and link it securely.");}
  return new AuthResult(account,true);
 }
 @Transactional public void link(UUID accountId,String credential) {
  GoogleClaims claims=validate(credential); if(!claims.emailVerified()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Use a Google account with a verified email address.");
  UserAccount account=accounts.findByIdForUpdate(accountId).orElseThrow();
  if(!account.getRoles().contains(UserRole.CUSTOMER)||!account.getEmail().equalsIgnoreCase(claims.email())) throw new ResponseStatusException(HttpStatus.CONFLICT,"This Google account cannot be linked to the signed-in SBS account.");
  if(identities.existsByAccount_IdAndProvider(accountId,PROVIDER)) throw new ResponseStatusException(HttpStatus.CONFLICT,"A Google account is already linked to this SBS account.");
  account.verifyEmail();
  try { identities.saveAndFlush(new ExternalIdentity(account,PROVIDER,claims.subject())); }
  catch(DataIntegrityViolationException ex){throw new ResponseStatusException(HttpStatus.CONFLICT,"This Google account is already linked to another SBS account.");}
 }
 @Transactional public UserAccount completePhone(UUID accountId,String submitted) {
  UserAccount account=accounts.findByIdForUpdate(accountId).orElseThrow(); if(!account.getRoles().contains(UserRole.CUSTOMER)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  String phone=normalizePhone(submitted);
  if(accounts.findByPhoneNumber(phone).filter(existing->!existing.getId().equals(accountId)).isPresent()) throw new PhoneNumberException(HttpStatus.CONFLICT,"This phone number is already registered.");
  account.setPhoneNumber(phone); return account;
 }
 private String normalizePhone(String v){if(v==null)throw new PhoneNumberException(HttpStatus.BAD_REQUEST,"Enter a valid Kenyan phone number.");String d=v.trim().replaceAll("[\\s()-]","");if(d.matches("07[0-9]{8}"))return "+254"+d.substring(1);if(d.matches("01[0-9]{8}"))return "+254"+d.substring(1);if(d.matches("254[17][0-9]{8}"))return "+"+d;if(d.matches("\\+254[17][0-9]{8}"))return d;throw new PhoneNumberException(HttpStatus.BAD_REQUEST,"Enter a valid Kenyan phone number.");}
 private String cleanName(String n){return n==null||n.isBlank()?"Slayed By Sharline Customer":n.substring(0,Math.min(150,n.length())).trim();}
 public record GoogleClaims(String subject,String email,boolean emailVerified,String name){}
 public record AuthResult(UserAccount account,boolean created){}
}
