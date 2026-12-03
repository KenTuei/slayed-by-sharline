package com.slayedbysharline.backend.auth.api;

public record CsrfTokenResponse(String token, String headerName) {
}
