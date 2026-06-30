package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AdminUserResponse {
    private Long id;
    private String username;
    private String email;
    private String avatarUrl;
    private String role;
    private String status;
    private LocalDateTime lockedUntil;
    private LocalDateTime createdAt;
}
