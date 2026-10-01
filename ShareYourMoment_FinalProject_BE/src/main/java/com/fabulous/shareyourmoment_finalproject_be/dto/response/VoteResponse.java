package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VoteResponse {
    private String message;
    private long totalUpVotes;
    private long totalDownVotes;
}
