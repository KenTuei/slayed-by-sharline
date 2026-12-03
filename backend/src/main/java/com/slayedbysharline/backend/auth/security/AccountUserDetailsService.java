package com.slayedbysharline.backend.auth.security;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@Service
public class AccountUserDetailsService implements UserDetailsService {

	private final UserAccountRepository userAccountRepository;

	public AccountUserDetailsService(UserAccountRepository userAccountRepository) {
		this.userAccountRepository = userAccountRepository;
	}

	@Override
	public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
		UserAccount account = userAccountRepository.findByEmail(email)
			.orElseThrow(() -> new UsernameNotFoundException("Account not found."));
		return User.withUsername(account.getEmail())
			.password(account.getPasswordHash())
			.authorities(account.getRoles().stream().map(Enum::name).toArray(String[]::new))
			.disabled(!account.isEnabled())
			.build();
	}
}
