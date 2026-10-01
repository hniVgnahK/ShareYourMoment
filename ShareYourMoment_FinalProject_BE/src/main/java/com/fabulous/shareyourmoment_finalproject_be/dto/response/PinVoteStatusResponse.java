package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PinVoteStatusResponse {
    private long totalUpVotes;
    private long totalDownVotes;
    // Sẽ chứa "UP", "DOWN" nếu user đã vote, hoặc null nếu chưa vote/chưa đăng nhập
    private String currentUserVoteType;
}
