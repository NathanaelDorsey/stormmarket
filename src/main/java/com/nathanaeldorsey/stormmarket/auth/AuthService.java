package com.nathanaeldorsey.stormmarket.auth;

import com.nathanaeldorsey.stormmarket.user.User;
import com.nathanaeldorsey.stormmarket.user.UserMapper;
import com.nathanaeldorsey.stormmarket.user.UserRepository;
import com.nathanaeldorsey.stormmarket.user.UserResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.security.interfaces.RSAPublicKey;

@Service
@RequiredArgsConstructor
/**
 * Handles user authentication: login validation, JWT token generation, and token refresh.
 * Validates credentials against stored user records, checks account activation status,
 * and issues signed JWT access/refresh tokens upon successful login.
 */
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final JwtService jwtService;
    private final RSAPublicKey rsaPublicKey;

    /**
     * Authenticates a user and issues JWT access and refresh tokens.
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
     *
     * @param refreshToken the refresh token from httpOnly cookie
     * @return new login response with access token and user profile
     * @throws BadCredentialsException if the refresh token is invalid or user is inactive
     */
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

            // Generate new access token (and optionally rotate refresh token)
            String newAccessToken = jwtService.generateAccessToken(user);
            String newRefreshToken = jwtService.generateRefreshToken(user);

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
}