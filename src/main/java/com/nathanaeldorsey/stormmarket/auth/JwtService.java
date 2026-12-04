package com.nathanaeldorsey.stormmarket.auth;

import com.nathanaeldorsey.stormmarket.user.User;
import java.time.Instant;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
/**
 * Issues signed JWT access tokens and refresh tokens for authenticated users.
 *
 * Access token: 1 hour expiry, contains role claim for authorization
 * Refresh token: 30 days expiry, type=refresh claim for token rotation
 */
public class JwtService {
    private final JwtEncoder jwtEncoder;

    private static final long ACCESS_TOKEN_EXPIRY_SECONDS = 3600; // 1 hour
    private static final long REFRESH_TOKEN_EXPIRY_SECONDS = 30 * 24 * 3600; // 30 days

    /**
     * Generates a signed JWT access token for the given user.
     *
     * @param user the authenticated user
     * @return the signed JWT access token value string
     */
    public String generateAccessToken(User user) {
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getUsername())
                .claim("role", user.getRole().name())
                .claim("type", "access")
                .issuedAt(now)
                .expiresAt(now.plusSeconds(ACCESS_TOKEN_EXPIRY_SECONDS))
                .build();

        return jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    /**
     * Generates a signed JWT refresh token for the given user.
     *
     * @param user the authenticated user
     * @return the signed JWT refresh token value string
     */
    public String generateRefreshToken(User user) {
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getUsername())
                .claim("role", user.getRole().name())
                .claim("type", "refresh")
                .issuedAt(now)
                .expiresAt(now.plusSeconds(REFRESH_TOKEN_EXPIRY_SECONDS))
                .build();

        return jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    /**
     * Gets the access token expiry duration in seconds.
     *
     * @return expiry seconds (3600)
     */
    public long getAccessTokenExpirySeconds() {
        return ACCESS_TOKEN_EXPIRY_SECONDS;
    }

    /**
     * Gets the refresh token expiry duration in seconds.
     *
     * @return expiry seconds (30 days)
     */
    public long getRefreshTokenExpirySeconds() {
        return REFRESH_TOKEN_EXPIRY_SECONDS;
    }
}