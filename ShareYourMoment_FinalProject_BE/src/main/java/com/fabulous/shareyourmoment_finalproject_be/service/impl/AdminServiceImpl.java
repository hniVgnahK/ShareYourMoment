package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BanUserRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateAccountRoleRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.*;
import com.fabulous.shareyourmoment_finalproject_be.entity.Notification;
import com.fabulous.shareyourmoment_finalproject_be.entity.Report;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus;
import com.fabulous.shareyourmoment_finalproject_be.repository.*;
import com.fabulous.shareyourmoment_finalproject_be.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {
    private final UserRepository userRepository;
    private final PinRepository pinRepository;
    private final CommentRepository commentRepository;
    private final ReportRepository reportRepository;
    private final PinTagRepository  pinTagRepository;
    private final StringRedisTemplate redisTemplate;
    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate simpMessagingTemplate;

    @Override
    @Transactional
    public void toggleUserBanStatus(Long userId, BanUserRequest request, User admin) {
        // Tìm người dùng bị xử lý
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản người dùng này."));

        // Xử lý theo hành động BAN hoặc UNBAN
        if (request.getAction() == BanUserRequest.BanAction.BAN) {

            if ("BANNED".equals(user.getStatus())) { //
                throw new RuntimeException("Tài khoản này đã bị khóa từ trước.");
            }
            if (request.getReason() == null || request.getReason().trim().isEmpty()) {
                throw new RuntimeException("Vui lòng cung cấp lý do khóa tài khoản.");
            }

            // Thực hiện Bản án
            user.setStatus("BANNED");
            user.setBanReason(request.getReason());
            user.setLockedUntil(null); // Xóa thời hạn Timeout cũ của Mod (vì giờ đã bị ban vĩnh viễn)
            user.setBannedBy(admin); // Lưu lại người đưa ra lệnh Ban

            // Nếu Admin chọn "Thanh trừng nội dung rác" -> Chạy lệnh Bulk Update dưới DB
            if (request.isHideAllContent()) {
                pinRepository.softDeleteAllByUserId(userId);
                commentRepository.softDeleteAllByUserId(userId);
            }

        } else if (request.getAction() == BanUserRequest.BanAction.UNBAN) {
            if (!"BANNED".equals(user.getStatus())) { //
                throw new RuntimeException("Tài khoản này hiện không trong trạng thái bị khóa vĩnh viễn.");
            }

            // Thực hiện Ân xá
            user.setStatus("ACTIVE");
            user.setBanReason(null); // Xóa bỏ lý do phạt cũ
            user.setBannedBy(null);
        }

        // Lưu lại thay đổi của User vào DB
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void updateUserRole(Long userId, UpdateAccountRoleRequest request) {
        // Tìm người dùng cần thay đổi quyền
        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng này trong hệ thống."));

        // Cấm can thiệp vào tài khoản đang là ADMIN
        if ("ADMIN".equals(targetUser.getRole())) {
            throw new RuntimeException("Lỗi bảo mật: Không thể giáng quyền hoặc thay đổi chức vụ của Quản trị viên (ADMIN).");
        }

        // Kiểm tra xem quyền hiện tại có giống với quyền sắp đổi không
        if (targetUser.getRole().equals(request.getNewRole().name())) { //
            throw new RuntimeException("Người dùng này hiện đã có quyền " + request.getNewRole().name() + ".");
        }

        targetUser.setRole(request.getNewRole().name()); //
        userRepository.save(targetUser);
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardResponse getDashboardStatistics() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime thirtyDaysAgo = now.minusDays(30);
        LocalDateTime sevenDaysAgo = now.minusDays(7);

        // Khối 1: Tăng trưởng
        long totalActiveUsers = userRepository.countByStatus("ACTIVE");
        long newUsersThisMonth = userRepository.countByStatusAndCreatedAtAfter("ACTIVE", thirtyDaysAgo);

        // Khối 2: Tương tác
        long totalPins = pinRepository.countByIsDeletedFalse();
        long totalComments = commentRepository.countByIsDeletedFalse();

        // Khối 3: An ninh
        long pendingReports = reportRepository.countByStatus(ReportStatus.PENDING);
        long bannedUsers = userRepository.countByStatus("BANNED");

        // Khối 4: Xu hướng (Lấy Top 5 mỗi loại)
        PageRequest topFive = PageRequest.of(0, 5);
        List<DashboardResponse.TagStatistic> topTags7Days = mapToTagStatistics(pinTagRepository.findTopTagsAfterDate(sevenDaysAgo, topFive));
        List<DashboardResponse.TagStatistic> topTags30Days = mapToTagStatistics(pinTagRepository.findTopTagsAfterDate(thirtyDaysAgo, topFive));
        List<DashboardResponse.TagStatistic> topTagsAllTime = mapToTagStatistics(pinTagRepository.findTopTagsAllTime(topFive));

        // Gom toàn bộ vào DTO chuẩn
        return DashboardResponse.builder()
                .growth(DashboardResponse.GrowthMetrics.builder()
                        .totalActiveUsers(totalActiveUsers)
                        .newUsersThisMonth(newUsersThisMonth)
                        .build())
                .engagement(DashboardResponse.EngagementMetrics.builder()
                        .totalPins(totalPins)
                        .totalComments(totalComments)
                        .build())
                .security(DashboardResponse.SecurityMetrics.builder()
                        .pendingReports(pendingReports)
                        .bannedUsers(bannedUsers)
                        .build())
                .trends(DashboardResponse.TrendMetrics.builder()
                        .topTags7Days(topTags7Days)
                        .topTags30Days(topTags30Days)
                        .topTagsAllTime(topTagsAllTime)
                        .build())
                .traffic(DashboardResponse.TrafficMetrics.builder()
                        // Chỉ số Unique
                        .uniqueVisitorsToday(getUniqueVisitorsCount(1))
                        .uniqueVisitors7Days(getUniqueVisitorsCount(7))
                        .uniqueVisitorsThisMonth(getUniqueVisitorsCount(30))
                        .uniqueVisitorsThisYear(getUniqueVisitorsCount(365))
                        // Chỉ số Total
                        .totalVisitsToday(getTotalVisitsCount(1))
                        .totalVisits7Days(getTotalVisitsCount(7))
                        .totalVisitsThisMonth(getTotalVisitsCount(30))
                        .totalVisitsThisYear(getTotalVisitsCount(365))
                        .build())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> getAllUsersForAdmin(String keyword, int page, int size) {
        // Sắp xếp ID giảm dần để người mới đăng ký hiện lên đầu
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size, org.springframework.data.domain.Sort.by("id").descending());

        Page<User> userPage;

        if (keyword == null || keyword.trim().isEmpty()) {
            userPage = userRepository.findAll(pageable); // Lấy tất cả nếu không có từ khóa
        } else {
            userPage = userRepository.findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(keyword, keyword, pageable);
        }

        List<AdminUserResponse> content = userPage.getContent().stream()
                .map(user -> AdminUserResponse.builder()
                        .id(user.getId())
                        .username(user.getActualUsername() != null ? user.getActualUsername() : user.getUsername())
                        .email(user.getEmail())
                        .avatarUrl(user.getAvatarUrl())
                        .role(user.getRole())
                        .status(user.getStatus())
                        .lockedUntil(user.getLockedUntil())
                        .createdAt(user.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return PageResponse.<AdminUserResponse>builder()
                .content(content)
                .pageNumber(userPage.getNumber())
                .pageSize(userPage.getSize())
                .totalElements(userPage.getTotalElements())
                .totalPages(userPage.getTotalPages())
                .isLast(userPage.isLast())
                .build();
    }

    // 1. LẤY DANH SÁCH MOD
    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> getMods(String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, org.springframework.data.domain.Sort.by("createdAt").descending());

        Page<User> modPage = userRepository.searchModsByKeyword(keyword, pageable);

        java.util.List<AdminUserResponse> content = modPage.getContent().stream()
                .map(u -> AdminUserResponse.builder()
                        .id(u.getId())
                        .username(u.getActualUsername())
                        .email(u.getEmail())
                        .avatarUrl(u.getAvatarUrl())
                        .role(u.getRole())
                        .status(u.getStatus())
                        .createdAt(u.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return PageResponse.<AdminUserResponse>builder()
                .content(content)
                .pageNumber(modPage.getNumber())
                .pageSize(modPage.getSize())
                .totalElements(modPage.getTotalElements())
                .totalPages(modPage.getTotalPages())
                .isLast(modPage.isLast())
                .build();
    }

    // 2. LẤY SỐ LIỆU KPI CỦA MOD
    @Override
    @Transactional(readOnly = true)
    public ModKpiResponse getModKpi(Long modId) {
        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);

        return ModKpiResponse.builder()
                .sevenDays(calculateMetrics(modId, sevenDaysAgo))
                .thirtyDays(calculateMetrics(modId, thirtyDaysAgo))
                .allTime(calculateAllTimeMetrics(modId))
                .build();
    }

    // 3. LẤY LỊCH SỬ KIỂM DUYỆT CỦA MOD
    @Override
    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getModAuditLog(Long modId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);

        Page<Report> reportPage = reportRepository.findByStatusNotAndResolvedByIdOrderByUpdatedAtDesc(
                ReportStatus.PENDING, modId, pageable);

        List<com.fabulous.shareyourmoment_finalproject_be.dto.response.ReportResponse> content = reportPage.getContent().stream()
                .map(r -> com.fabulous.shareyourmoment_finalproject_be.dto.response.ReportResponse.builder()
                        .id(r.getId())
                        .targetType(r.getTargetType())
                        .targetId(r.getTargetId())
                        .reason(r.getReason())
                        .status(r.getStatus())
                        .createdAt(r.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return PageResponse.<com.fabulous.shareyourmoment_finalproject_be.dto.response.ReportResponse>builder()
                .content(content)
                .pageNumber(reportPage.getNumber())
                .pageSize(reportPage.getSize())
                .totalElements(reportPage.getTotalElements())
                .totalPages(reportPage.getTotalPages())
                .isLast(reportPage.isLast())
                .build();
    }

    // 4. CHẠY NGẦM GỬI THÔNG BÁO TOÀN CẦU THEO LÔ (BATCH)
    @Async // Lệnh chạy nền
    @Override
    @Transactional
    public void sendGlobalBroadcast(String message, User admin) {
        int pageNumber = 0;
        int batchSize = 500; // Mỗi lô lấy 500 người
        Page<User> usersPage;

        do {
            Pageable pageable = PageRequest.of(pageNumber, batchSize);
            usersPage = userRepository.findAll(pageable); // Hoặc viết thêm hàm tìm những user trạng thái ACTIVE

           List<Notification> batch = new java.util.ArrayList<>();

            for (User user : usersPage.getContent()) {
                // Đóng gói thông báo
                com.fabulous.shareyourmoment_finalproject_be.entity.Notification notif = com.fabulous.shareyourmoment_finalproject_be.entity.Notification.builder()
                        .sender(admin)
                        .recipient(user)
                        .type(com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType.SYSTEM_BROADCAST)
                        .message(message) // Gắn nội dung Broadcast
                        .isRead(false)
                        .build();
                batch.add(notif);
            }

            // Lưu toàn bộ lô vào DB
            List<Notification> savedBatch = notificationRepository.saveAll(batch);

            // Gửi qua WebSocket cho người dùng đang online (Tùy chọn)
            for (Notification n : savedBatch) {
                NotificationResponse res = com.fabulous.shareyourmoment_finalproject_be.dto.response.NotificationResponse.builder()
                        .id(n.getId())
                        .type(n.getType())
                        .message(n.getMessage())
                        .isRead(n.isRead())
                        .createdAt(n.getCreatedAt())
                        .build();
                simpMessagingTemplate.convertAndSendToUser(n.getRecipient().getEmail(), "/queue/notifications", res);
            }

            pageNumber++;
        } while (usersPage.hasNext()); // Lặp lại cho đến khi hết dữ liệu
    }

    // Hàm Helper để chuyển đổi List<Object[]> từ Repository sang List<TagStatistic>
    private List<DashboardResponse.TagStatistic> mapToTagStatistics(List<Object[]> rawData) {
        return rawData.stream().map(data -> DashboardResponse.TagStatistic.builder()
                .tagName((String) data[0])
                .usageCount(((Number) data[1]).longValue())
                .build()
        ).collect(Collectors.toList());
    }

    // Đếm lượng truy cập duy nhất gộp theo số ngày
    private long getUniqueVisitorsCount(int days) {
        List<String> keys = new ArrayList<>();
        // Lưu ý: Phải dùng chung múi giờ với Gateway để tên Key khớp nhau 100%
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));

        for (int i = 0; i < days; i++) {
            keys.add("unique_visitors:" + today.minusDays(i).toString());
        }

        // Cú pháp gộp và đếm nhiều khóa HyperLogLog cùng lúc
        Long count = redisTemplate.opsForHyperLogLog().size(keys.toArray(new String[0]));
        return count != null ? count : 0L;
    }

    // Đếm Total Visits (Cộng dồn số đếm cơ bản)
    private long getTotalVisitsCount(int days) {
        long total = 0;
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        for (int i = 0; i < days; i++) {
            String key = "total_visits:" + today.minusDays(i).toString();
            String value = redisTemplate.opsForValue().get(key);
            if (value != null) {
                total += Long.parseLong(value);
            }
        }
        return total;
    }

    // Hàm phụ trợ (Helper method) để tránh lặp lại code
    private com.fabulous.shareyourmoment_finalproject_be.dto.response.ModKpiResponse.KpiMetrics calculateMetrics(Long modId, java.time.LocalDateTime date) {
        return com.fabulous.shareyourmoment_finalproject_be.dto.response.ModKpiResponse.KpiMetrics.builder()
                .total(reportRepository.countByResolvedByIdAndUpdatedAtAfter(modId, date))
                .approved(reportRepository.countByStatusAndResolvedByIdAndUpdatedAtAfter(com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus.RESOLVED, modId, date))
                .dismissed(reportRepository.countByStatusAndResolvedByIdAndUpdatedAtAfter(com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus.DISMISSED, modId, date))
                .build();
    }

    // Hàm phụ trợ cho mốc Toàn thời gian
    private com.fabulous.shareyourmoment_finalproject_be.dto.response.ModKpiResponse.KpiMetrics calculateAllTimeMetrics(Long modId) {
        return com.fabulous.shareyourmoment_finalproject_be.dto.response.ModKpiResponse.KpiMetrics.builder()
                .total(reportRepository.countByResolvedById(modId))
                .approved(reportRepository.countByStatusAndResolvedById(com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus.RESOLVED, modId))
                .dismissed(reportRepository.countByStatusAndResolvedById(com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus.DISMISSED, modId))
                .build();
    }
}
