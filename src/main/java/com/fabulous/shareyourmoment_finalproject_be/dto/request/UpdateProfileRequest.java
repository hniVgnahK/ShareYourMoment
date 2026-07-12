package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.Gender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import lombok.Data;

import java.time.LocalDate;

@Data
public class UpdateProfileRequest {
    @NotBlank(message = "Username không được để trống")
    private String username;
    private String avatarUrl;
    private String coverUrl;
    private String bio;
    private String phoneNumber;
    @Past(message = "Ngày sinh phải là một ngày trong quá khứ")
    private LocalDate dateOfBirth;
    private Gender gender;
    private boolean isPhonePublic;
    private boolean isDobPublic;
    private boolean isGenderPublic;
}
