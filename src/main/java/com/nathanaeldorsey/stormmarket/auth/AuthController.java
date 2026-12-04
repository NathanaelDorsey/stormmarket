package com.nathanaeldorsey.stormmarket.auth;

import com.nathanaeldorsey.stormmarket.config.ObservabilityConfig;
import com.nathanaeldorsey.stormmarket.user.UserRequest;
import com.nathanaeldorsey.stormmarket.user.UserResponse;
import com.nathanaeldorsey.stormmarket.user.UserService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.web.bind.annotation.*;

import java.security.interfaces.RSAPublicKey;

import java.time.Duration;

@RestController
@RequestMapping("/v1/auth")
/**
 * HTTP entry point for user registration, login, token refresh, and user profile.
 * Registration creates a new user with a hashed password; login validates credentials
 * and returns a signed JWT access token plus the user profile.
 * These endpoints are publicly accessible (no authentication required).
 */
@RequiredArgsConstructor
public class AuthController {
    private final UserService userService;
    private final AuthService authService;
    private final RSAPublicKey rsaPublicKey;
    private final ObservabilityConfig.StormMarketMetrics metrics;

    /**
     * Registers a new user with the given details.
     *
     * @param request the user registration details (username, email, password, etc.)
     * @return the created user response
     * @throws ResourceAlreadyExistsException if the username or email is already taken
     */
    @PostMapping("/register")
    public UserResponse register(@Valid @RequestBody UserRequest request) {
        UserResponse response = userService.registerUser(request);
        metrics.incrementUsersRegistered();
        return response;
    }

    /**
     * Authenticates a user with username and password.
     * Sets refresh token in httpOnly cookie for token rotation.
     *
     * @param request the login credentials (username and password)
     * @return the login response containing the JWT access token and user profile
     * @throws BadCredentialsException if the username or password is invalid
     * @throws DisabledException       if the user account is deactivated
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request,
                                                HttpServletResponse response) {
        try {
            LoginResponse loginResponse = authService.login(request);

            // Set refresh token in httpOnly cookie
            setRefreshTokenCookie(response, loginResponse.getRefreshToken());

            // Don't send refresh token in response body (security)
            loginResponse.setRefreshToken(null);

            return ResponseEntity.ok(loginResponse);
        } catch (org.springframework.security.authentication.BadCredentialsException |
                 org.springframework.security.authentication.DisabledException e) {
            metrics.incrementAuthFailures();
            throw e;
        }
    }

    /**
     * Returns the current authenticated user's profile.
     *
     * @param authentication the current authenticated user's security context
     * @return the user profile
     */
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UserResponse user = authService.getCurrentUser(authentication.getName());
        return ResponseEntity.ok(user);
    }

    /**
     * Refreshes the access token using the refresh token from httpOnly cookie.
     * Rotates the refresh token for security.
     *
     * @param refreshToken the refresh token from httpOnly cookie
     * @param response     the HTTP response to set new cookie
     * @return new login response with access token and user profile
     */
    @PostMapping("/refresh")
    public ResponseEntity<LoginResponse> refreshToken(
            @CookieValue(name = "refresh_token", required = false) String refreshToken,
            HttpServletResponse response) {

        if (refreshToken == null || refreshToken.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        try {
            LoginResponse loginResponse = authService.refreshToken(refreshToken);

            // Set new rotated refresh token in httpOnly cookie
            setRefreshTokenCookie(response, loginResponse.getRefreshToken());

            // Don't send refresh token in response body
            loginResponse.setRefreshToken(null);

            return ResponseEntity.ok(loginResponse);
        } catch (org.springframework.security.authentication.BadCredentialsException |
                 org.springframework.security.authentication.DisabledException e) {
            // Clear invalid cookie
            clearRefreshTokenCookie(response);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    /**
     * Logs out the user by clearing the refresh token cookie and revoking all tokens.
     * Works with either Authorization header or refresh token cookie.
     *
     * @param authentication the current authenticated user's security context (optional)
     * @param refreshToken   the refresh token from httpOnly cookie (optional)
     * @param response       the HTTP response to clear cookie
     * @return empty OK response
     */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            Authentication authentication,
            @CookieValue(name = "refresh_token", required = false) String refreshToken,
            HttpServletResponse response) {

        // Try to get username from authentication first
        if (authentication != null && authentication.isAuthenticated()) {
            authService.revokeAllUserTokens(authentication.getName());
        } else if (refreshToken != null && !refreshToken.isBlank()) {
            // Fallback: extract user from refresh token cookie
            try {
                JwtDecoder decoder = NimbusJwtDecoder.withPublicKey(rsaPublicKey).build();
                Jwt jwt = decoder.decode(refreshToken);
                if ("refresh".equals(jwt.getClaim("type"))) {
                    String username = jwt.getSubject();
                    authService.revokeAllUserTokens(username);
                }
            } catch (Exception e) {
                // Ignore - we'll still clear the cookie
            }
        }
        clearRefreshTokenCookie(response);
        return ResponseEntity.ok().build();
    }

    /**
     * Sets the refresh token in an httpOnly, Secure, SameSite=Lax cookie.
     */
    private void setRefreshTokenCookie(HttpServletResponse response, String refreshToken) {
        ResponseCookie cookie = ResponseCookie.from("refresh_token", refreshToken)
                .httpOnly(true)
                .secure(true) // Requires HTTPS in production
                .sameSite("Lax")
                .path("/v1/auth/refresh")
                .maxAge(Duration.ofDays(30))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    /**
     * Clears the refresh token cookie by setting max-age to 0.
     */
    private void clearRefreshTokenCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from("refresh_token", "")
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/v1/auth/refresh")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}