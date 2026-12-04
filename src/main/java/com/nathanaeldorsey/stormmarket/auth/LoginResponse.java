package com.nathanaeldorsey.stormmarket.auth;

import com.nathanaeldorsey.stormmarket.user.UserResponse;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
/**
 * Response to a successful login or token refresh: contains the JWT access token,
 * optional refresh token (for cookie setting), and the user profile.
 */
public class LoginResponse {
    private String token;
    private String refreshToken;
    private UserResponse user;
}
