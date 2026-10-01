package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CollaboratorResponse {
    private Long userId;
    private String username;
    private String avatarUrl;
    private String role;
}
