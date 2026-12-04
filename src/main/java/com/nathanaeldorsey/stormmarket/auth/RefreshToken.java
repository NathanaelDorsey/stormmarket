package com.nathanaeldorsey.stormmarket.auth;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

/**
 * Represents a stored refresh token for rotation and revocation.
 * Each login creates a new refresh token record; refresh rotates and invalidates the old one.
 */
@Entity
@Table(name = "refresh_tokens")
@Getter
@Setter
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 36)
    private String tokenId; // Unique token identifier (jti claim)

    @Column(nullable = false, unique = true, length = 512)
    private String tokenHash; // SHA-256 hash of the refresh token

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private boolean revoked = false;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    @Column
    private Instant revokedAt;

    @Column
    private String revokedReason;

    @Column
    private String replacedByTokenHash; // Hash of the new token that replaced this one

    @Version
    @Column(nullable = false)
    private Long version = 0L; // Optimistic locking for concurrent refresh protection

    /**
     * Checks if the refresh token is valid (not expired, not revoked).
     */
    public boolean isValid() {
        return !revoked && Instant.now().isBefore(expiresAt);
    }

    /**
     * Revokes this refresh token with a reason.
     */
    public void revoke(String reason) {
        this.revoked = true;
        this.revokedAt = Instant.now();
        this.revokedReason = reason;
    }

    /**
     * Generates a new unique token ID.
     */
    public static String generateTokenId() {
        return UUID.randomUUID().toString();
    }
}
