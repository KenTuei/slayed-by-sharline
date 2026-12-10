package com.slayedbysharline.backend.customer.api;

import java.util.List;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.WishlistItemResponse;
import com.slayedbysharline.backend.customer.service.CustomerPortalService;

@RestController
@RequestMapping("/api/customer/wishlist")
public class CustomerWishlistController {
	private final CustomerPortalService service;
	public CustomerWishlistController(CustomerPortalService service) { this.service=service; }
	@GetMapping public List<WishlistItemResponse> list(@AuthenticationPrincipal Jwt jwt) { return service.wishlist(customerId(jwt)); }
	@PutMapping("/{productId}") public List<WishlistItemResponse> add(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID productId) { return service.addWishlistItem(customerId(jwt), productId); }
	@DeleteMapping("/{productId}") public List<WishlistItemResponse> remove(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID productId) { return service.removeWishlistItem(customerId(jwt), productId); }
	private UUID customerId(Jwt jwt) { return UUID.fromString(jwt.getSubject()); }
}
