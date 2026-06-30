package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class CommentResponse {
    private Long id;
    private String content;
    private Long authorId;
    private String authorName;
    private String authorAvatar;
    private LocalDateTime createdAt;
    private List<CommentResponse> replies;
    private boolean isDeleted;
    private long totalUpVotes;
    private long totalDownVotes;
    private String currentUserVoteType;
}
