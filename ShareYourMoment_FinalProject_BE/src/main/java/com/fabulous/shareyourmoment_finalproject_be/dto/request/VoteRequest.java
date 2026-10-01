package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class VoteRequest {
    @NotNull(message = "ID ảnh không được để trống!")
    private Long pinId;

    @Pattern(regexp = "^(UP|DOWN)$", message = "vote chỉ được có nội dung là UP hoặc DOWN")
    private String voteType;
}
