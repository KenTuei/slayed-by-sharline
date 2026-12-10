package com.slayedbysharline.backend.customer.api;

import java.util.List;
import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.AddressRequest;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.AddressResponse;
import com.slayedbysharline.backend.customer.service.CustomerPortalService;

@RestController
@RequestMapping("/api/customer/addresses")
public class CustomerAddressController {
	private final CustomerPortalService service;
	public CustomerAddressController(CustomerPortalService service) { this.service=service; }
	@GetMapping public List<AddressResponse> list(@AuthenticationPrincipal Jwt jwt) { return service.addresses(customerId(jwt)); }
	@PostMapping @ResponseStatus(HttpStatus.CREATED) public AddressResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AddressRequest request) { return service.createAddress(customerId(jwt), request); }
	@PutMapping("/{addressId}") public AddressResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID addressId, @Valid @RequestBody AddressRequest request) { return service.updateAddress(customerId(jwt), addressId, request); }
	@DeleteMapping("/{addressId}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID addressId) { service.deleteAddress(customerId(jwt), addressId); }
	private UUID customerId(Jwt jwt) { if (jwt == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED); return UUID.fromString(jwt.getSubject()); }
}
