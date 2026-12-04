package com.nathanaeldorsey.stormmarket.auth;

import com.nathanaeldorsey.stormmarket.user.User;
import com.nathanaeldorsey.stormmarket.user.UserMapper;
import com.nathanaeldorsey.stormmarket.user.UserRepository;
import com.nathanaeldorsey.stormmarket.user.UserResponse;
import jakarta.transaction.Transactional;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
/**
 * Handles user authentication: login validation, JWT token generation, and token refresh.
 * Validates credentials against stored user records, checks account activation status,
 * and issues signed JWT access/refresh tokens upon successful login.
 * Implements refresh token rotation with server-side storage and invalidation.
 */
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final JwtService jwtService;
    private final RSAPublicKey rsaPublicKey;
    private final RefreshTokenRepository refreshTokenRepository;

    /**
     * Authenticates a user and issues JWT access and refresh tokens.
     * Stores the refresh token hash for rotation tracking.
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

        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        // Store refresh token hash
        storeRefreshToken(user.getId(), refreshToken);

        LoginResponse response = new LoginResponse();
        response.setToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setUser(userMapper.toResponse(user));

        return response;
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
     * Implements rotation: invalidates the old token, issues new pair.
     *
     * @param refreshToken the refresh token from httpOnly cookie
     * @return new login response with access token and user profile
     * @throws BadCredentialsException if the refresh token is invalid or user is inactive
     */
    @Transactional
    public LoginResponse refreshToken(String refreshToken) {
        try {
            JwtDecoder decoder = NimbusJwtDecoder.withPublicKey(rsaPublicKey).build();
            Jwt jwt = decoder.decode(refreshToken);

            // Verify it's a refresh token
            if (!"refresh".equals(jwt.getClaim("type"))) {
                throw new BadCredentialsException("Invalid token type");
            }

            String username = jwt.getSubject();
            User user = userRepository
                    .findByUsername(username)
                    .orElseThrow(() -> new BadCredentialsException("User not found"));

            if (!user.isActive()) {
                throw new DisabledException("Account is deactivated");
            }

            // Verify refresh token exists and is valid in database
            String tokenHash = hashToken(refreshToken);
            RefreshToken storedToken = refreshTokenRepository
                    .findByTokenHash(tokenHash)
                    .orElseThrow(() -> new BadCredentialsException("Refresh token not found"));

            if (!storedToken.isValid()) {
                throw new BadCredentialsException("Refresh token expired or revoked");
            }

            // Revoke the old token (rotation)
            storedToken.revoke("rotated");
            storedToken.setReplacedByTokenHash(hashToken(jwtService.generateRefreshToken(user)));
            refreshTokenRepository.save(storedToken);

            // Generate new token pair
            String newAccessToken = jwtService.generateAccessToken(user);
            String newRefreshToken = jwtService.generateRefreshToken(user);

            // Store new refresh token
            storeRefreshToken(user.getId(), newRefreshToken);

            LoginResponse response = new LoginResponse();
            response.setToken(newAccessToken);
            response.setRefreshToken(newRefreshToken);
            response.setUser(userMapper.toResponse(user));

            return response;

        } catch (BadCredentialsException | DisabledException e) {
            throw e;
        } catch (Exception e) {
            throw new BadCredentialsException("Invalid or expired refresh token");
        }
    }

    /**
     * Revokes all refresh tokens for a user (e.g., on logout, password change).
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
     * Stores a refresh token hash in the database.
     */
    private void storeRefreshToken(Long userId, String refreshToken) {
        RefreshToken token = new RefreshToken();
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
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to hash token", e);
        }
    }
}