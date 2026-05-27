package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Data;

import java.util.List;

@Data
public class PexelsResponse {
    private List<PexelsPhoto> photos;

    @Data
    public static class PexelsPhoto {
        private Long id;
        private String photographer;
        private String alt; // Pexels dùng trường này làm mô tả/tiêu đề ảnh
        private PexelsSrc src;
    }

    @Data
    public static class PexelsSrc {
        private String large2x; // Link ảnh chất lượng cao
        private String original;
    }
}
