package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class BlacklistUserResponse {
    private Long userId;
    private String username;
    private String avatarUrl;
    private Long reportCount;
}
