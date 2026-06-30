package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class CommentVoteRequest {
    @NotNull(message = "ID bình luận không được để trống!")
    private Long commentId;

    @Pattern(regexp = "^(UP|DOWN)$", message = "Vote chỉ được có nội dung là UP hoặc DOWN")
    private String voteType;
}
