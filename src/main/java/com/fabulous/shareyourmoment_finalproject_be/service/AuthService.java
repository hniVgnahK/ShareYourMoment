package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.LoginRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.RegisterRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.AuthResponse;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
}
