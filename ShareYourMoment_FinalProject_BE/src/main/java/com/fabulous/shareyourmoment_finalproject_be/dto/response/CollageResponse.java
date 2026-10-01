package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CollageResponse {
    private Long id;
    private String canvasData;
    private String previewImageUrl;
    private String status;
    private Long publishedPinId;
}
