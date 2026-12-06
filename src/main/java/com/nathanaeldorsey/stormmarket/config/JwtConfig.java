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
import org.springframework.context.annotation.ConditionContext;
import org.springframework.context.annotation.Conditional;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.core.io.DefaultResourceLoader;
import org.springframework.core.io.Resource;
import org.springframework.core.type.AnnotatedTypeMetadata;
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
     * Condition that matches when JWT algorithm is RS256 (or not explicitly HS256).
     * Used to conditionally load RSA keys only when needed.
     */
    public static class Rs256Condition implements org.springframework.context.annotation.Condition {
        @Override
        public boolean matches(ConditionContext context, AnnotatedTypeMetadata metadata) {
            String algorithm = context.getEnvironment().getProperty("stormmarket.jwt.algorithm", "RS256");
            return !"HS256".equalsIgnoreCase(algorithm.trim());
        }
    }

    /**
     * Validates that RSA key locations are provided when RS256 algorithm is selected.
     * Throws IllegalStateException with clear message if keys are missing.
     */
    private static void validateRsaKeyLocations(String publicKeyLocation, String privateKeyLocation) {
        if (publicKeyLocation == null || publicKeyLocation.isBlank()) {
            throw new IllegalStateException(
                    "RS256 algorithm selected but stormmarket.jwt.public-key-location is not configured. "
                            + "Set STORMMARKET_JWT_PUBLIC_KEY_LOCATION or stormmarket.jwt.public-key-location.");
        }
        if (privateKeyLocation == null || privateKeyLocation.isBlank()) {
            throw new IllegalStateException(
                    "RS256 algorithm selected but stormmarket.jwt.private-key-location is not configured. "
                            + "Set STORMMARKET_JWT_PRIVATE_KEY_LOCATION or stormmarket.jwt.private-key-location.");
        }
    }

    /**
     * Condition that matches when JWT algorithm is HS256.
     * Used for HS256-specific beans.
     */
    public static class Hs256Condition implements org.springframework.context.annotation.Condition {
        @Override
        public boolean matches(ConditionContext context, AnnotatedTypeMetadata metadata) {
            String algorithm = context.getEnvironment().getProperty("stormmarket.jwt.algorithm", "RS256");
            return "HS256".equalsIgnoreCase(algorithm.trim());
        }
    }

    /**
     * Loads the RSA public key from a PEM file.
     * Only loaded when algorithm is RS256 (default).
     * In HS256 mode, this bean is not created, allowing startup without RSA keys.
     * Requires explicit configuration of stormmarket.jwt.public-key-location.
     *
     * @param publicKeyLocation the public key file location
     * @param privateKeyLocation the private key file location (for validation)
     * @return the RSA public key
     * @throws IOException if the key file cannot be read
     */
    @Bean
    @Conditional(Rs256Condition.class)
    public RSAPublicKey rsaPublicKey(
            @Value("${STORMMARKET_JWT_PUBLIC_KEY_LOCATION:${stormmarket.jwt.public-key-location:}}")
                    String publicKeyLocation,
            @Value("${STORMMARKET_JWT_PRIVATE_KEY_LOCATION:${stormmarket.jwt.private-key-location:}}")
                    String privateKeyLocation)
            throws IOException {

        validateRsaKeyLocations(publicKeyLocation, privateKeyLocation);

        Resource resource = resolveResource(publicKeyLocation);

        try (InputStream input = resource.getInputStream()) {
            return RsaKeyConverters.x509().convert(input);
        }
    }

    /**
     * Loads the RSA private key from a PEM file.
     * Only loaded when algorithm is RS256 (default).
     * In HS256 mode, this bean is not created, allowing startup without RSA keys.
     * Requires explicit configuration of stormmarket.jwt.private-key-location.
     *
     * @param publicKeyLocation the public key file location (for validation)
     * @param privateKeyLocation the private key file location
     * @return the RSA private key
     * @throws IOException if the key file cannot be read
     */
    @Bean
    @Conditional(Rs256Condition.class)
    public RSAPrivateKey rsaPrivateKey(
            @Value("${STORMMARKET_JWT_PUBLIC_KEY_LOCATION:${stormmarket.jwt.public-key-location:}}")
                    String publicKeyLocation,
            @Value("${STORMMARKET_JWT_PRIVATE_KEY_LOCATION:${stormmarket.jwt.private-key-location:}}")
                    String privateKeyLocation)
            throws IOException {

        validateRsaKeyLocations(publicKeyLocation, privateKeyLocation);

        Resource resource = resolveResource(privateKeyLocation);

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
     * Validates that the configured algorithm is supported.
     * Throws IllegalStateException with clear message if unsupported.
     */
    private static void validateAlgorithm(String algorithm) {
        if (algorithm == null || algorithm.isBlank()) {
            return; // Default will be applied
        }
        String upper = algorithm.trim().toUpperCase();
        if (!"RS256".equals(upper) && !"HS256".equals(upper)) {
            throw new IllegalStateException(
                    "Unsupported JWT algorithm: '" + algorithm + "'. Supported algorithms: RS256, HS256");
        }
    }

    /**
     * Creates a JWT encoder using the configured algorithm (RS256 or HS256).
     *
     * @param publicKey          the RSA public key (used for RS256, optional in HS256 mode)
     * @param privateKey         the RSA private key (used for RS256, optional in HS256 mode)
     * @param hs256Secret        the HS256 secret key (used for HS256)
     * @param algorithm          the JWT algorithm: RS256 or HS256
     * @return the JWT encoder
     */
    @Bean
    public JwtEncoder jwtEncoder(
            @org.springframework.beans.factory.annotation.Autowired(required = false) RSAPublicKey publicKey,
            @org.springframework.beans.factory.annotation.Autowired(required = false) RSAPrivateKey privateKey,
            @Value("${stormmarket.jwt.hs256-secret:}") String hs256Secret,
            @Value("${stormmarket.jwt.algorithm:RS256}") String algorithm) {

        validateAlgorithm(algorithm);
        String upper = algorithm.trim().toUpperCase();

        if ("HS256".equals(upper)) {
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
        // RS256 (default)
        if (publicKey == null || privateKey == null) {
            throw new IllegalStateException("RS256 algorithm selected but RSA keys are not available");
        }
        return NimbusJwtEncoder.withKeyPair(publicKey, privateKey).build();
    }

    /**
     * Creates a JWT decoder that validates tokens and checks user accounts are active.
     * Only accepts access tokens (type=access) for protected resources.
     * Supports both RS256 and HS256 based on configured algorithm.
     *
     * @param publicKey          the RSA public key (used for RS256, optional in HS256 mode)
     * @param hs256Secret        the HS256 secret key (used for HS256)
     * @param algorithm          the JWT algorithm: RS256 or HS256
     * @param activeUserJwtValidator validates that the token's user is active
     * @return the JWT decoder
     */
    @Bean
    @Primary
    public JwtDecoder jwtDecoder(
            @org.springframework.beans.factory.annotation.Autowired(required = false) RSAPublicKey publicKey,
            @Value("${stormmarket.jwt.hs256-secret:}") String hs256Secret,
            @Value("${stormmarket.jwt.algorithm:RS256}") String algorithm,
            ActiveUserJwtValidator activeUserJwtValidator) {

        validateAlgorithm(algorithm);
        String upper = algorithm.trim().toUpperCase();

        NimbusJwtDecoder decoder;
        if ("HS256".equals(upper)) {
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
            // RS256 (default)
            if (publicKey == null) {
                throw new IllegalStateException("RS256 algorithm selected but RSA public key is not available");
            }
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

    /**
     * Creates a JWT decoder for refresh tokens.
     * Unlike the access token decoder, this accepts type=refresh tokens
     * and does NOT enforce the active user check (that's done separately in AuthService).
     * This decoder is shared between AuthService.refreshToken and AuthController.logout fallback.
     *
     * @param publicKey   the RSA public key (used for RS256, optional in HS256 mode)
     * @param hs256Secret the HS256 secret key (used for HS256)
     * @param algorithm   the JWT algorithm: RS256 or HS256
     * @return the refresh token JWT decoder
     */
    @Bean
    public JwtDecoder refreshTokenDecoder(
            @org.springframework.beans.factory.annotation.Autowired(required = false) RSAPublicKey publicKey,
            @Value("${stormmarket.jwt.hs256-secret:}") String hs256Secret,
            @Value("${stormmarket.jwt.algorithm:RS256}") String algorithm) {

        validateAlgorithm(algorithm);
        String upper = algorithm.trim().toUpperCase();

        NimbusJwtDecoder decoder;
        if ("HS256".equals(upper)) {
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
            // RS256 (default)
            if (publicKey == null) {
                throw new IllegalStateException("RS256 algorithm selected but RSA public key is not available");
            }
            decoder = NimbusJwtDecoder.withPublicKey(publicKey).build();
        }

        // Refresh token decoder only validates signature and standard claims
        // Does NOT enforce token type (accepts both access and refresh)
        // Does NOT check active user (done in AuthService)
        decoder.setJwtValidator(JwtValidators.createDefault());

        return decoder;
    }
}
