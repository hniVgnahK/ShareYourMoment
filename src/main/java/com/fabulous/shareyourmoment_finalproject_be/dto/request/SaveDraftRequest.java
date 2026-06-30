package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import lombok.Data;

@Data
public class SaveDraftRequest {
    private Long collageId; // Truyền null nếu là nháp mới
    private String canvasData;
    private String imageBase64;
}
