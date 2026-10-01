package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CommentRequest {
    @NotNull(message = "ID bức ảnh không được trống!")
    private Long pinId;
    private Long parentId;
    @NotBlank(message = "Nội dung bình luận không được để trống!")
    private String content;
}
