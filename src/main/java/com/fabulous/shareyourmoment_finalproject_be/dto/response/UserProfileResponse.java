package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;

@Data
@Builder
public class UserProfileResponse {
    private Long id;
    private String username;
    private String email;
    private String avatarUrl;
    private String coverUrl;
    private String bio;
    private String phoneNumber;
    private LocalDate dateOfBirth;
    private String gender;
    private String role;
    private long followerCount;
    private long followingCount;
    private long postCount;
    // Cờ xác định tài khoản có mật khẩu hợp lệ (Tài khoản tạo tay) hay không
    private boolean hasPassword;
    private boolean isPhonePublic;
    private boolean isDobPublic;
    private boolean isGenderPublic;
}
