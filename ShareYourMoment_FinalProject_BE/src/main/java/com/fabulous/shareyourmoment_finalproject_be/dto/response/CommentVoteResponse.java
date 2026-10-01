package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CommentVoteResponse {
    private String message;
    private long totalUpVotes;
    private long totalDownVotes;
}
