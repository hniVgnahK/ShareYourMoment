package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PendingInviteResponse {
    private Long boardId;
    private String boardName;
    private String inviterName;
    private String role;
}
