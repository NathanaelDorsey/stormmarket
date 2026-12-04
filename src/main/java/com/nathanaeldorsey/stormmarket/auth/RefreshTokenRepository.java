package com.nathanaeldorsey.stormmarket.auth;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * Repository for refresh token persistence and lookup.
 * Supports finding by token hash, revoking tokens, and cleanup of expired tokens.
 */
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    /**
     * Finds a refresh token by its unique token ID (jti).
     *
     * @param tokenId the unique token identifier (jti claim)
     * @return the refresh token if found
     */
    Optional<RefreshToken> findByTokenId(String tokenId);

    /**
     * Finds a refresh token by its SHA-256 hash.
     *
     * @param tokenHash the SHA-256 hash of the refresh token
     * @return the refresh token if found
     */
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    /**
     * Finds all valid (non-revoked, non-expired) refresh tokens for a user.
     *
     * @param userId the user ID
     * @param now the current time
     * @return list of valid refresh tokens
     */
    @Query("SELECT rt FROM RefreshToken rt WHERE rt.userId = :userId AND rt.revoked = false AND rt.expiresAt > :now")
    List<RefreshToken> findValidByUserId(@Param("userId") Long userId, @Param("now") Instant now);

    /**
     * Revokes all refresh tokens for a user (e.g., on password change, security event).
     *
     * @param userId the user ID
     * @param reason the revocation reason
     * @return number of tokens revoked
     */
    @Modifying
    @Transactional
    @Query(
            "UPDATE RefreshToken rt SET rt.revoked = true, rt.revokedAt = :now, rt.revokedReason = :reason WHERE rt.userId = :userId AND rt.revoked = false")
    int revokeAllForUser(@Param("userId") Long userId, @Param("now") Instant now, @Param("reason") String reason);

    /**
     * Deletes expired and revoked tokens older than the given cutoff.
     *
     * @param cutoff the cutoff time
     * @return number of tokens deleted
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM RefreshToken rt WHERE rt.expiresAt < :cutoff OR (rt.revoked = true AND rt.revokedAt < :cutoff)")
    int deleteOldTokens(@Param("cutoff") Instant cutoff);
}
