package com.nathanaeldorsey.stormmarket.config;

import com.nathanaeldorsey.stormmarket.auth.ActiveUserJwtValidator;
import java.io.IOException;
import java.io.InputStream;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.util.Base64;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.DefaultResourceLoader;
import org.springframework.core.io.Resource;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.security.converter.RsaKeyConverters;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

@Configuration
@EnableScheduling
/**
 * Configures JWT signing and verification keys plus the JWT encoder/decoder beans.
 *
 * Loads RSA public and private keys from PEM files (configurable via properties or
 * environment variables), builds a Nimbus JwtEncoder/decoder pair, and installs a custom
 * JWT validator that rejects tokens for inactive or non-existent users.
 * Enforces token type validation: only access tokens (type=access) can access protected resources.
 * Enables @Scheduled annotation support for order expiration job.
 *
 * <p><b>Quantum Readiness Note:</b> RSA-2048 (RS256) is vulnerable to quantum attacks.
 * This configuration supports HS256 as a symmetric alternative when a single service
 * both issues and verifies tokens (which is the case here). HS256 with a 256-bit secret
 * provides 128-bit post-quantum security (Grover's algorithm). Set
 * {@code stormmarket.jwt.algorithm=HS256} and provide a base64-encoded 256-bit secret
 * via {@code stormmarket.jwt.hs256-secret} to enable. When post-quantum JOSE algorithms
 * (e.g., ML-DSA, SLH-DSA) become available in Nimbus/Jose4j, migrate to those instead.</p>
 */
public class JwtConfig {

    /**
     * Loads the RSA public key from a PEM file.
     *
     * @param location the key file location
     * @return the RSA public key
     * @throws IOException if the key file cannot be read
     */
    @Bean
    public RSAPublicKey rsaPublicKey(
            @Value(
                            "${STORMMARKET_JWT_PUBLIC_KEY_LOCATION:${stormmarket.jwt.public-key-location:classpath:jwt/public-key.pem}}")
                    String location)
            throws IOException {

        Resource resource = resolveResource(location);

        try (InputStream input = resource.getInputStream()) {
            return RsaKeyConverters.x509().convert(input);
        }
    }

    /**
     * Loads the RSA private key from a PEM file.
     *
     * @param location the key file location
     * @return the RSA private key
     * @throws IOException if the key file cannot be read
     */
    @Bean
    public RSAPrivateKey rsaPrivateKey(
            @Value(
                            "${STORMMARKET_JWT_PRIVATE_KEY_LOCATION:${stormmarket.jwt.private-key-location:classpath:jwt/private-key.pem}}")
                    String location)
            throws IOException {

        Resource resource = resolveResource(location);

        try (InputStream input = resource.getInputStream()) {
            return RsaKeyConverters.pkcs8().convert(input);
        }
    }

    private Resource resolveResource(String location) {
        String resourceLocation = location;

        if (location.startsWith("/")) {
            resourceLocation = "file:" + location;
        }

        return new DefaultResourceLoader().getResource(resourceLocation);
    }

    /**
     * Creates a JWT encoder using the configured algorithm (RS256 or HS256).
     *
     * @param publicKey          the RSA public key (used for RS256)
     * @param privateKey         the RSA private key (used for RS256)
     * @param hs256Secret        the HS256 secret key (used for HS256)
     * @param algorithm          the JWT algorithm: RS256 or HS256
     * @return the JWT encoder
     */
    @Bean
    public JwtEncoder jwtEncoder(
            RSAPublicKey publicKey,
            RSAPrivateKey privateKey,
            @Value("${stormmarket.jwt.hs256-secret:}") String hs256Secret,
            @Value("${stormmarket.jwt.algorithm:RS256}") String algorithm) {

        if ("HS256".equalsIgnoreCase(algorithm)) {
            if (hs256Secret == null || hs256Secret.isBlank()) {
                throw new IllegalStateException(
                        "HS256 algorithm selected but stormmarket.jwt.hs256-secret is not configured");
            }
            byte[] decoded = Base64.getDecoder().decode(hs256Secret.trim());
            if (decoded.length < 32) {
                throw new IllegalStateException(
                        "HS256 secret must be at least 256 bits (32 bytes), got " + (decoded.length * 8) + " bits");
            }
            SecretKey secretKey = new SecretKeySpec(decoded, "HmacSHA256");
            return NimbusJwtEncoder.withSecretKey(secretKey).build();
        }
        // Default: RS256
        return NimbusJwtEncoder.withKeyPair(publicKey, privateKey).build();
    }

    /**
     * Creates a JWT decoder that validates tokens and checks user accounts are active.
     * Only accepts access tokens (type=access) for protected resources.
     * Supports both RS256 and HS256 based on configured algorithm.
     *
     * @param publicKey          the RSA public key (used for RS256)
     * @param hs256Secret        the HS256 secret key (used for HS256)
     * @param algorithm          the JWT algorithm: RS256 or HS256
     * @param activeUserJwtValidator validates that the token's user is active
     * @return the JWT decoder
     */
    @Bean
    public JwtDecoder jwtDecoder(
            RSAPublicKey publicKey,
            @Value("${stormmarket.jwt.hs256-secret:}") String hs256Secret,
            @Value("${stormmarket.jwt.algorithm:RS256}") String algorithm,
            ActiveUserJwtValidator activeUserJwtValidator) {

        NimbusJwtDecoder decoder;
        if ("HS256".equalsIgnoreCase(algorithm)) {
            if (hs256Secret == null || hs256Secret.isBlank()) {
                throw new IllegalStateException(
                        "HS256 algorithm selected but stormmarket.jwt.hs256-secret is not configured");
            }
            byte[] decoded = Base64.getDecoder().decode(hs256Secret.trim());
            if (decoded.length < 32) {
                throw new IllegalStateException(
                        "HS256 secret must be at least 256 bits (32 bytes), got " + (decoded.length * 8) + " bits");
            }
            SecretKey secretKey = new SecretKeySpec(decoded, "HmacSHA256");
            decoder = NimbusJwtDecoder.withSecretKey(secretKey).build();
        } else {
            // Default: RS256
            decoder = NimbusJwtDecoder.withPublicKey(publicKey).build();
        }

        decoder.setJwtValidator(jwt -> {
            OAuth2TokenValidatorResult result = JwtValidators.createDefault().validate(jwt);

            if (result.hasErrors()) {
                return result;
            }

            // Require token type to be "access" for protected resource access
            String tokenType = jwt.getClaimAsString("type");
            if (!"access".equals(tokenType)) {
                return OAuth2TokenValidatorResult.failure(
                        new OAuth2Error("invalid_token", "Token type must be access", null));
            }

            if (!activeUserJwtValidator.test(jwt)) {
                return OAuth2TokenValidatorResult.failure(
                        new OAuth2Error("invalid_token", "User account is inactive or does not exist", null));
            }

            return OAuth2TokenValidatorResult.success();
        });

        return decoder;
    }
}
