package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ModKpiResponse {
    private KpiMetrics sevenDays;
    private KpiMetrics thirtyDays;
    private KpiMetrics allTime;
    // Lớp nội bộ để gom nhóm 3 chỉ số
    @Data
    @Builder
    public static class KpiMetrics {
        private long total;
        private long approved; // Đã phạt (RESOLVED)
        private long dismissed; // Đã bỏ qua (DISMISSED)
    }
}
