package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.ReportRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.ResolveReportRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.ReportResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.ReportStatsResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportReason;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import org.springframework.data.domain.PageRequest;

public interface ReportService {
    void createReport(ReportRequest request);
    PageResponse<ReportResponse> getPendingReports(int page, int size);
    void resolveReport(Long reportId, ResolveReportRequest request);
    // Hàm lấy số liệu thống kê cho Mod
    ReportStatsResponse getReportStats();
    PageResponse<ReportResponse> getResolvedReports(int page, int size);
    // Hàm Phạt trực tiếp không thông qua hàng đợi (Proactive Moderation)
    void directPunish(ReportTargetType targetType, Long targetId, ReportReason reason, String modNote);
    PageResponse<ReportResponse> getAllResolvedReports(int page, int size);
}
