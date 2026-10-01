package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.ReportRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.ResolveReportRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.ReportResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.ReportStatsResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import com.fabulous.shareyourmoment_finalproject_be.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {
    private final ReportService reportService;

    @PostMapping
    public ResponseEntity<String> createReport(@Valid @RequestBody ReportRequest request) {
        reportService.createReport(request);
        return ResponseEntity.ok("Cảm ơn bạn. Báo cáo của bạn đã được ghi nhận và đang chờ xử lý.");
    }

    // Lấy danh sách báo cáo chưa xử lý
    @GetMapping("/pending")
    public ResponseEntity<PageResponse<ReportResponse>> getPendingReports(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(reportService.getPendingReports(page, size));
    }

    // Kiểm duyệt viên (Mod) đưa ra phán quyết
    @PutMapping("/{id}/resolve")
    public ResponseEntity<String> resolveReport(
            @PathVariable("id") Long reportId,
            @Valid @RequestBody ResolveReportRequest request) {

        reportService.resolveReport(reportId, request);
        return ResponseEntity.ok("Xử lý báo cáo thành công.");
    }

    // API Lấy số liệu thống kê cho Mod Dashboard
    @GetMapping("/stats")
    public ResponseEntity<ReportStatsResponse> getReportStats() {
        return ResponseEntity.ok(reportService.getReportStats());
    }

    // API Lấy danh sách lịch sử đã xử lý
    @GetMapping("/resolved")
    public ResponseEntity<PageResponse<ReportResponse>> getResolvedReports(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(reportService.getResolvedReports(page, size));
    }

    // Cập nhật API Phạt trực tiếp (Thêm tham số reason)
    @PostMapping("/direct-punish")
    public ResponseEntity<String> directPunish(
            @RequestParam("targetType") ReportTargetType targetType,
            @RequestParam("targetId") Long targetId,
            @RequestParam(value = "reason", defaultValue = "OTHER") com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportReason reason,
            @RequestParam(value = "modNote", defaultValue = "") String modNote) {

        reportService.directPunish(targetType, targetId, reason, modNote);
        return ResponseEntity.ok("Đã thực thi lệnh phạt trực tiếp thành công.");
    }

    // Lấy toàn bộ nhật ký hệ thống (Chỉ dành cho Admin)
    @GetMapping("/all-resolved")
    public ResponseEntity<PageResponse<ReportResponse>> getAllResolvedReports(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(reportService.getAllResolvedReports(page, size));
    }

    @GetMapping("/stats/reasons")
    public ResponseEntity<java.util.List<com.fabulous.shareyourmoment_finalproject_be.dto.response.ReasonStatResponse>> getReasonStats() {
        return ResponseEntity.ok(reportService.getReasonStats());
    }

    @GetMapping("/stats/blacklist")
    public ResponseEntity<PageResponse<com.fabulous.shareyourmoment_finalproject_be.dto.response.BlacklistUserResponse>> getBlacklistedUsers(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(reportService.getBlacklistedUsers(page, size));
    }
}
