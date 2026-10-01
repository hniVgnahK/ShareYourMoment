package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class PinResponse {
    private Long id;
    private String imageUrl;
    private String title;
    private String description;
    private Long authorId;
    private String authorName;
    private String authorAvatar;
    private List<String> tags;
}
