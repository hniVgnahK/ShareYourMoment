package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PinRequest {
    @NotBlank(message = "Đường dẫn không được để trống")
    private String imageUrl;
    private String title;
    private String description;
}
