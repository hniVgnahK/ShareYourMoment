package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ReportStatsResponse {
    private long pendingCount;    // Số báo cáo đang chờ xử lý
    private long resolvedCount;   // Số báo cáo đã xử lý (Gắn tạm vào thẻ "Auto-Moderated" hoặc đổi tên thẻ sau)
    private long activeBansCount; // Số tài khoản đang bị khóa
}
