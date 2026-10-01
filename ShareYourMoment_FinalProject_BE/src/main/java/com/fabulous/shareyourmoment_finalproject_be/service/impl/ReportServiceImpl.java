package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.ReportRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.ResolveReportRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.*;
import com.fabulous.shareyourmoment_finalproject_be.entity.Comment;
import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import com.fabulous.shareyourmoment_finalproject_be.entity.Report;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportReason;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import com.fabulous.shareyourmoment_finalproject_be.repository.CommentRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.ReportRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.NotificationService;
import com.fabulous.shareyourmoment_finalproject_be.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {
    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final PinRepository pinRepository;
    private final CommentRepository commentRepository;
    private final NotificationService notificationService;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public void createReport(ReportRequest request) {
        User currentUser = getCurrentUser();

        // 1. CHỐNG SPAM: Kiểm tra xem User này đã report đối tượng này chưa?
        boolean alreadyReported = reportRepository.existsByReporterIdAndTargetTypeAndTargetIdAndStatus(
                currentUser.getId(),
                request.getTargetType(),
                request.getTargetId(),
                ReportStatus.PENDING // Chỉ tìm các báo cáo đang PENDING
        );

        if (alreadyReported) {
            throw new RuntimeException("Bạn đã gửi báo cáo cho đối tượng này rồi. Vui lòng chờ quản trị viên xử lý.");
        }

        // 2. CHỐNG DỮ LIỆU ẢO: Xác minh đối tượng bị báo cáo có tồn tại không
        switch (request.getTargetType()) {
            case PIN:
                pinRepository.findByIdAndIsDeletedFalse(request.getTargetId())
                        .orElseThrow(() -> new RuntimeException("Bức ảnh này không tồn tại hoặc đã bị xóa."));
                break;
            case USER:
                userRepository.findById(request.getTargetId())
                        .orElseThrow(() -> new RuntimeException("Người dùng này không tồn tại."));
                // Không cho phép tự report chính mình
                if (request.getTargetId().equals(currentUser.getId())) {
                    throw new RuntimeException("Bạn không thể tự báo cáo chính mình.");
                }
                break;
            case COMMENT:
                 commentRepository.findById(request.getTargetId())
                         .orElseThrow(() -> new RuntimeException("Bình luận không tồn tại."));
                break;
        }

        // 3. TẠO VÀ LƯU BÁO CÁO
        Report report = Report.builder()
                .reporter(currentUser)
                .targetType(request.getTargetType())
                .targetId(request.getTargetId())
                .reason(request.getReason())
                .description(request.getDescription())
                .status(ReportStatus.PENDING) // Luôn bắt đầu với trạng thái chờ xử lý
                .build();

        reportRepository.save(report);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getPendingReports(int page, int size) {
        // Khởi tạo đối tượng phân trang
        Pageable pageable = PageRequest.of(page, size);

        // Lấy danh sách các báo cáo đang PENDING từ Repository (Cũ nhất xếp trước)
        Page<Report> reportPage = reportRepository.findByStatusOrderByCreatedAtAsc(ReportStatus.PENDING, pageable);

        // Chuyển đổi danh sách Entity sang DTO an toàn
        List<ReportResponse> content = reportPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return PageResponse.<ReportResponse>builder()
                .content(content)
                .pageNumber(reportPage.getNumber())
                .pageSize(reportPage.getSize())
                .totalElements(reportPage.getTotalElements())
                .totalPages(reportPage.getTotalPages())
                .isLast(reportPage.isLast())
                .build();
    }

    @Override
    @Transactional
    public void resolveReport(Long reportId, ResolveReportRequest request) {
        User currentMod = getCurrentUser();

        // Lấy báo cáo ra kiểm tra
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy báo cáo"));

        if (report.getStatus() != ReportStatus.PENDING) {
            throw new RuntimeException("Báo cáo này đã được xử lý từ trước.");
        }

        // Cập nhật thông tin người xử lý
        report.setResolvedBy(currentMod);
        report.setModNote(request.getModNote());

        // Phân nhánh theo quyết định của Mod
        if (request.getAction() == ResolveReportRequest.ResolveAction.DISMISS) {
            // Mod thấy không vi phạm -> Bác bỏ báo cáo
            report.setStatus(ReportStatus.DISMISSED);

            // Báo cho người tố cáo biết báo cáo bị từ chối
            // Để sender = null vì đây là thông báo từ Hệ thống
            notificationService.sendNotification(null, report.getReporter(), NotificationType.REPORT_DISMISSED, report.getId());
        }
        else if (request.getAction() == ResolveReportRequest.ResolveAction.APPROVE) {
            // Mod đồng ý vi phạm -> Xử phạt đối tượng và Đổi trạng thái thành RESOLVED
            report.setStatus(ReportStatus.RESOLVED);
            notificationService.sendNotification(null, report.getReporter(), NotificationType.REPORT_APPROVED, report.getId());

            switch (report.getTargetType()) {
                case PIN:
                    // Đổi thành orElse(null) để tránh Exception làm sập giao dịch
                    Pin pin = pinRepository.findByIdAndIsDeletedFalse(report.getTargetId()).orElse(null);
                    if (pin != null) {
                        pin.setDeleted(true);
                        pinRepository.save(pin);
                        notificationService.sendNotification(null, pin.getUser(), NotificationType.SYSTEM_WARNING, pin.getId());
                    }
                    break;

                case COMMENT:
                    Comment comment = commentRepository.findByIdAndIsDeletedFalse(report.getTargetId()).orElse(null);
                    if (comment != null) {
                        comment.setDeleted(true);
                        commentRepository.save(comment);
                        notificationService.sendNotification(null, comment.getUser(), NotificationType.SYSTEM_WARNING, comment.getId());
                    }
                    break;

                case USER:
                    User user = userRepository.findById(report.getTargetId()).orElse(null);
                    if (user != null) {
                        user.setLockedUntil(LocalDateTime.now().plusDays(7));
                        userRepository.save(user);
                        notificationService.sendNotification(null, user, NotificationType.SYSTEM_WARNING, user.getId());
                    }
                    break;
            }

            // ==========================================
            // MỚI: TỰ ĐỘNG DỌN DẸP HÀNG ĐỢI (AUTO-RESOLVE)
            // ==========================================
            java.util.List<Report> duplicateReports = reportRepository.findByTargetTypeAndTargetIdAndStatus(
                    report.getTargetType(), report.getTargetId(), ReportStatus.PENDING
            );

            for (Report dup : duplicateReports) {
                // Loại trừ báo cáo gốc vừa xử lý ở trên
                if (!dup.getId().equals(report.getId())) {
                    dup.setStatus(ReportStatus.RESOLVED);
                    dup.setResolvedBy(currentMod);
                    dup.setModNote("Đã được xử lý tự động thông qua báo cáo #" + report.getId());

                    // Gửi thông báo cảm ơn cho những người tố cáo khác
                    notificationService.sendNotification(null, dup.getReporter(), NotificationType.REPORT_APPROVED, dup.getId());
                }
            }

            // Lưu toàn bộ danh sách đã cập nhật vào DB
            reportRepository.saveAll(duplicateReports);
        }

        // Lưu lại cập nhật báo cáo
        reportRepository.save(report);
    }

    @Override
    @Transactional(readOnly = true)
    public ReportStatsResponse getReportStats() {
        // Lấy thông tin người dùng (Mod) đang đăng nhập hiện tại
        User currentMod = getCurrentUser();

        // Đếm số báo cáo PENDING (Cái này vẫn đếm tổng hệ thống để Mod nào cũng thấy việc cần làm)
        long pending = reportRepository.countByStatus(ReportStatus.PENDING);

        // Đếm số báo cáo RESOLVED CHỈ CỦA MOD NÀY ĐÃ XỬ LÝ
        long resolved = reportRepository.countByStatusAndResolvedById(ReportStatus.RESOLVED, currentMod.getId());

        // Đếm số User đang bị khóa (lockedUntil > Now)
        long activeBans = userRepository.countByLockedUntilAfter(LocalDateTime.now());

        return ReportStatsResponse.builder()
                .pendingCount(pending)
                .resolvedCount(resolved)
                .activeBansCount(activeBans)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getResolvedReports(int page, int size) {
        // MỚI: Lấy thông tin Mod đang thực hiện request
        User currentMod = getCurrentUser();

        Pageable pageable = PageRequest.of(page, size);

        // MỚI: Lọc lịch sử dựa trên ID của Mod
        Page<Report> reportPage = reportRepository.findByStatusNotAndResolvedByIdOrderByUpdatedAtDesc(
                ReportStatus.PENDING, currentMod.getId(), pageable);

        List<ReportResponse> content = reportPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return PageResponse.<ReportResponse>builder()
                .content(content)
                .pageNumber(reportPage.getNumber())
                .pageSize(reportPage.getSize())
                .totalElements(reportPage.getTotalElements())
                .totalPages(reportPage.getTotalPages())
                .isLast(reportPage.isLast())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getAllResolvedReports(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);

        // Gọi hàm truy vấn lấy toàn bộ lịch sử không phân biệt người xử lý
        Page<Report> reportPage = reportRepository.findByStatusNotOrderByUpdatedAtDesc(ReportStatus.PENDING, pageable);

        List<ReportResponse> content = reportPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return PageResponse.<ReportResponse>builder()
                .content(content)
                .pageNumber(reportPage.getNumber())
                .pageSize(reportPage.getSize())
                .totalElements(reportPage.getTotalElements())
                .totalPages(reportPage.getTotalPages())
                .isLast(reportPage.isLast())
                .build();
    }

    @Override
    @Transactional
    public void directPunish(ReportTargetType targetType, Long targetId, ReportReason reason, String modNote) {
        User currentMod = getCurrentUser();

        // 1. THỰC THI ÁN PHẠT NGAY LẬP TỨC
        switch (targetType) {
            case PIN:
                Pin pin = pinRepository.findByIdAndIsDeletedFalse(targetId)
                        .orElseThrow(() -> new RuntimeException("Ảnh không tồn tại hoặc đã bị xóa"));
                pin.setDeleted(true);
                pinRepository.save(pin);
                notificationService.sendNotification(null, pin.getUser(), NotificationType.SYSTEM_WARNING, pin.getId());
                break;
            case COMMENT:
                Comment comment = commentRepository.findByIdAndIsDeletedFalse(targetId)
                        .orElseThrow(() -> new RuntimeException("Bình luận không tồn tại"));
                comment.setDeleted(true);
                commentRepository.save(comment);
                notificationService.sendNotification(null, comment.getUser(), NotificationType.SYSTEM_WARNING, comment.getId());
                break;
            case USER:
                User user = userRepository.findById(targetId)
                        .orElseThrow(() -> new RuntimeException("User không tồn tại"));
                user.setLockedUntil(LocalDateTime.now().plusDays(7));
                userRepository.save(user);
                notificationService.sendNotification(null, user, NotificationType.SYSTEM_WARNING, user.getId());
                break;
        }

        // 2. GHI LẠI DẤU VẾT (AUDIT LOG) ĐỂ ADMIN KIỂM TRA
        Report auditLog = Report.builder()
                .reporter(currentMod) // Mod tự đóng vai trò người tố cáo
                .targetType(targetType)
                .targetId(targetId)
                .reason(reason)
                .description("Xử phạt trực tiếp (Proactive Moderation)")
                .status(ReportStatus.RESOLVED)
                .resolvedBy(currentMod)
                .modNote(modNote)
                .build();
        reportRepository.save(auditLog);

        // 3. AUTO-RESOLVE: Dọn dẹp luôn các báo cáo đang chờ nhắm vào đối tượng này (Nếu có)
        java.util.List<Report> duplicateReports = reportRepository.findByTargetTypeAndTargetIdAndStatus(
                targetType, targetId, ReportStatus.PENDING);
        for (Report dup : duplicateReports) {
            dup.setStatus(ReportStatus.RESOLVED);
            dup.setResolvedBy(currentMod);
            dup.setModNote("Đã được xử lý thông qua lệnh phạt trực tiếp");
            notificationService.sendNotification(null, dup.getReporter(), NotificationType.REPORT_APPROVED, dup.getId());
        }
        reportRepository.saveAll(duplicateReports);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReasonStatResponse> getReasonStats() {
        return reportRepository.countReportsByReason();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<BlacklistUserResponse> getBlacklistedUsers(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<BlacklistUserResponse> blacklistPage = reportRepository.findBlacklistedUsers(pageable);

        return PageResponse.<BlacklistUserResponse>builder()
                .content(blacklistPage.getContent())
                .pageNumber(blacklistPage.getNumber())
                .pageSize(blacklistPage.getSize())
                .totalElements(blacklistPage.getTotalElements())
                .totalPages(blacklistPage.getTotalPages())
                .isLast(blacklistPage.isLast())
                .build();
    }

    private ReportResponse mapToResponse(Report report) {
        // MỚI: Tìm ID của bức ảnh liên quan nếu là Comment
        Long refPinId = null;
        if (report.getTargetType() == com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType.PIN) {
            refPinId = report.getTargetId();
        } else if (report.getTargetType() == com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType.COMMENT) {
            // Lấy bình luận từ DB để truy ra ID bức ảnh
            refPinId = commentRepository.findById(report.getTargetId())
                    .map(comment -> comment.getPin().getId())
                    .orElse(null);
        }

        return ReportResponse.builder()
                .id(report.getId())
                .reporterId(report.getReporter().getId())
                .reporterName(report.getReporter().getUsername()) // Giữ an toàn dữ liệu
                .targetType(report.getTargetType())
                .targetId(report.getTargetId())
                .reason(report.getReason())
                .description(report.getDescription())
                .status(report.getStatus())
                .createdAt(report.getCreatedAt()) // Kế thừa từ BaseEntity
                .referencePinId(refPinId)
                .resolvedBy(report.getResolvedBy() != null ? report.getResolvedBy().getUsername() : "Hệ thống")
                .build();
    }
}
