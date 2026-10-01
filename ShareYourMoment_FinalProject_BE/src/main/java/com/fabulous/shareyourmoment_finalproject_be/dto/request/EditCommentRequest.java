package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class EditCommentRequest {
    @NotBlank(message = "Nội dung chỉnh sửa không được để trống!")
    private String content;
}
