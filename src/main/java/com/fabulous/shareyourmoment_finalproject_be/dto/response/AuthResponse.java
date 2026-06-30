package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AuthResponse {
    private Long id;
    private String token;
    private String email; // Trả về tên để ReactJS hiển thị lên góc màn hình
    private String role; // Trả về Role để ReactJS biết có nên hiện nút "Admin Dashboard" không
    private String avatarUrl;
}
