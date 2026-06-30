package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import lombok.Data;

import java.util.List;

@Data
public class PublishCollageRequest {
    private Long collageId; // Để cập nhật trạng thái của bản nháp thành PUBLISHED
    private String canvasData;
    private String imageBase64;

    // Các thông tin y hệt như đăng Pin bình thường
    private String title;
    private String description;
    private Long boardId;
    private List<String> userTags;
}
