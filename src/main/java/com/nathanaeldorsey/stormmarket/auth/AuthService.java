package com.nathanaeldorsey.stormmarket.auth;

import com.nathanaeldorsey.stormmarket.user.User;
import com.nathanaeldorsey.stormmarket.user.UserMapper;
import com.nathanaeldorsey.stormmarket.user.UserRepository;
import com.nathanaeldorsey.stormmarket.user.UserResponse;
import jakarta.transaction.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
/**
 * Handles user authentication: login validation, JWT token generation, and token refresh.
 * Validates credentials against stored user records, checks account activation status,
 * and issues signed JWT access/refresh tokens upon successful login.
 * Implements refresh token rotation with server-side storage, unique token IDs (jti),
 * and optimistic locking to prevent race conditions.
 */
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final JwtService jwtService;

    @Qualifier("refreshTokenDecoder")
    private final JwtDecoder refreshTokenDecoder;

    private final RefreshTokenRepository refreshTokenRepository;

    /**
     * Authenticates a user and issues JWT access and refresh tokens.
     * Stores the refresh token hash with its unique token ID (jti) for rotation tracking.
     *
     * @param request the login credentials (username and password)
     * @return the login response containing the JWT access token and user profile
     * @throws BadCredentialsException if the username or password is invalid
     * @throws DisabledException       if the user account is deactivated
     */
    public LoginResponse login(LoginRequest request) {
        User user = userRepository
                .findByUsername(request.getUsername())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadCredentialsException("Invalid username or password");
        }
        if (!user.isActive()) {
            throw new DisabledException("Account is deactivated");
        }

        String tokenId = RefreshToken.generateTokenId();
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user, tokenId);

        // Store refresh token with its unique ID
        storeRefreshToken(user.getId(), tokenId, refreshToken);

        LoginResponse response = new LoginResponse();
        response.setToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setUser(userMapper.toResponse(user));

        return response;
    }

    /**
     * Gets the refresh token decoder used for verifying refresh tokens.
     * Exposed for testing purposes.
     *
     * @return the refresh token JWT decoder
     */
    public JwtDecoder getRefreshTokenDecoder() {
        return refreshTokenDecoder;
    }

    /**
     * Gets the current user by username.
     *
     * @param username the authenticated username
     * @return the user response
     */
    public UserResponse getCurrentUser(String username) {
        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() -> new BadCredentialsException("User not found"));
        return userMapper.toResponse(user);
    }

    /**
     * Refreshes the access token using a valid refresh token.
     * Implements rotation with optimistic locking to prevent race conditions:
     * invalidates the old token, issues new pair with new token ID.
     *
     * @param refreshToken the refresh token from httpOnly cookie
     * @return new login response with access token and user profile
     * @throws BadCredentialsException if the refresh token is invalid or user is inactive
     */
    @Transactional
    public LoginResponse refreshToken(String refreshToken) {
        try {
            Jwt jwt = refreshTokenDecoder.decode(refreshToken);

            // Verify it's a refresh token
            if (!"refresh".equals(jwt.getClaim("type"))) {
                throw new BadCredentialsException("Invalid token type");
            }

            // Extract token ID (jti) from the token
            String tokenId = jwt.getClaimAsString("jti");
            if (tokenId == null || tokenId.isBlank()) {
                throw new BadCredentialsException("Invalid token: missing jti");
            }

            String username = jwt.getSubject();
            User user = userRepository
                    .findByUsername(username)
                    .orElseThrow(() -> new BadCredentialsException("User not found"));

            if (!user.isActive()) {
                throw new DisabledException("Account is deactivated");
            }

            // Verify refresh token exists and is valid in database using tokenId
            RefreshToken storedToken = refreshTokenRepository
                    .findByTokenId(tokenId)
                    .orElseThrow(() -> new BadCredentialsException("Refresh token not found"));

            // Verify the hash matches (protects against token substitution)
            String tokenHash = hashToken(refreshToken);
            if (!storedToken.getTokenHash().equals(tokenHash)) {
                // Token hash mismatch - potential token theft, revoke all user tokens
                revokeAllUserTokens(username);
                throw new BadCredentialsException("Invalid token hash");
            }

            if (!storedToken.isValid()) {
                throw new BadCredentialsException("Refresh token expired or revoked");
            }

            // Revoke the old token (rotation) - optimistic locking prevents race conditions
            storedToken.revoke("rotated");

            // Generate new token pair with new token ID
            String newTokenId = RefreshToken.generateTokenId();
            String newAccessToken = jwtService.generateAccessToken(user);
            String newRefreshToken = jwtService.generateRefreshToken(user, newTokenId);

            // Update the old token with the replacement hash
            storedToken.setReplacedByTokenHash(hashToken(newRefreshToken));

            try {
                refreshTokenRepository.saveAndFlush(storedToken);
            } catch (OptimisticLockingFailureException e) {
                // Another request already rotated this token - treat as used
                throw new BadCredentialsException("Token already used");
            }

            // Store new refresh token
            storeRefreshToken(user.getId(), newTokenId, newRefreshToken);

            LoginResponse response = new LoginResponse();
            response.setToken(newAccessToken);
            response.setRefreshToken(newRefreshToken);
            response.setUser(userMapper.toResponse(user));

            return response;

        } catch (BadCredentialsException | DisabledException e) {
            throw e;
        } catch (Exception e) {
            // Wrap any unexpected exceptions as BadCredentialsException
            throw new BadCredentialsException("Invalid or expired refresh token", e);
        }
    }

    /**
     * Revokes all refresh tokens for a user (e.g., on logout, password change).
     * Can be called with or without authentication context.
     *
     * @param username the username
     */
    @Transactional
    public void revokeAllUserTokens(String username) {
        userRepository.findByUsername(username).ifPresent(user -> {
            refreshTokenRepository.revokeAllForUser(user.getId(), Instant.now(), "user_logout");
        });
    }

    /**
     * Revokes all refresh tokens for a user by user ID.
     * Used when the username is not available (e.g., from cookie-only logout).
     *
     * @param userId the user ID
     */
    @Transactional
    public void revokeAllUserTokensById(Long userId) {
        refreshTokenRepository.revokeAllForUser(userId, Instant.now(), "user_logout");
    }

    /**
     * Stores a refresh token with its unique ID in the database.
     */
    private void storeRefreshToken(Long userId, String tokenId, String refreshToken) {
        RefreshToken token = new RefreshToken();
        token.setTokenId(tokenId);
        token.setTokenHash(hashToken(refreshToken));
        token.setUserId(userId);
        token.setExpiresAt(Instant.now().plusSeconds(jwtService.getRefreshTokenExpirySeconds()));
        refreshTokenRepository.save(token);
    }

    /**
     * Computes SHA-256 hash of a token for storage.
     */
    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hexString.append(String.format("%02x", b));
            }
            return hexString.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to hash token", e);
        }
    }
}
