package com.nathanaeldorsey.stormmarket.config;

import java.util.Arrays;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
/**
 * Configures Spring Security for the application.
 *
 * Sets up Argon2 password hashing, JWT authentication (converting the "role" claim to
 * ROLE_* authorities), and a stateless session filter chain. Public access is granted
 * to /v1/auth/** and GET /v1/products/** and GET /v1/categories/**; all other endpoints require
 * authentication, with product/admin and category mutating endpoints restricted to ADMIN.
 * Includes CORS configuration for frontend integration with cookie support.
 */
public class SecurityConfig {
    private static final String AUTH_PATH = "/v1/auth/**";
    private static final String PRODUCTS_PATH = "/v1/products/**";
    private static final String CATEGORIES_PATH = "/v1/categories/**";
    private static final String ADMIN_ROLE = "ADMIN";

    @Bean
    public PasswordEncoder passwordEncoder() {
        return Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authoritiesConverter = new JwtGrantedAuthoritiesConverter();
        authoritiesConverter.setAuthoritiesClaimName("role");
        authoritiesConverter.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);
        return converter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        // Allow frontend origins - configure via environment in production
        configuration.setAllowedOrigins(Arrays.asList(
                "http://localhost:5173", // Vite dev server
                "http://localhost:3000", // Alternative dev port
                "http://127.0.0.1:5173",
                "http://127.0.0.1:3000"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true); // Critical for httpOnly cookies
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http, JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {
        http.cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth.requestMatchers(AUTH_PATH)
                        .permitAll()
                        .requestMatchers("/actuator/**")
                        .permitAll()
                        .requestMatchers("/v1/products/admin/**")
                        .hasRole(ADMIN_ROLE)
                        .requestMatchers(HttpMethod.GET, CATEGORIES_PATH)
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, PRODUCTS_PATH)
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, "/v1/orders")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, PRODUCTS_PATH, CATEGORIES_PATH)
                        .hasRole(ADMIN_ROLE)
                        .requestMatchers(HttpMethod.PUT, PRODUCTS_PATH, CATEGORIES_PATH)
                        .hasRole(ADMIN_ROLE)
                        .requestMatchers(HttpMethod.DELETE, PRODUCTS_PATH, CATEGORIES_PATH)
                        .hasRole(ADMIN_ROLE)
                        .requestMatchers(HttpMethod.GET, "/v1/files/**")
                        .permitAll()
                        .anyRequest()
                        .authenticated())
                .oauth2ResourceServer(
                        oauth2 -> oauth2.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));
        return http.build();
    }
}
