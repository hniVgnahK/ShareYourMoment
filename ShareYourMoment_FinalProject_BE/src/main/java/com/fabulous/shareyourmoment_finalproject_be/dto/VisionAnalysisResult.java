package com.fabulous.shareyourmoment_finalproject_be.dto;

import lombok.Builder;
import lombok.Data;

import java.util.Map;

@Data
@Builder
public class VisionAnalysisResult {
    private boolean isSafe;
    private Map<String, Float> tags;
}
