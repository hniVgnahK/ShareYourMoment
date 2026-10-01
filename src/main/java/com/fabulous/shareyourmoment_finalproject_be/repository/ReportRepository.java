package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.BlacklistUserResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Report;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {
    // Hàm chống spam: Kiểm tra xem User này đã từng report cái Target này chưa?
    boolean existsByReporterIdAndTargetTypeAndTargetId(Long reporterId, ReportTargetType targetType, Long targetId);

    // Hàm dành cho Mod Dashboard: Lấy danh sách báo cáo theo trạng thái (có phân trang)
    Page<Report> findByStatusOrderByCreatedAtAsc(ReportStatus status, Pageable pageable);
    long countByStatus(ReportStatus status);
    // TÌM TẤT CẢ CÁC BÁO CÁO CỦA CÙNG 1 ĐỐI TƯỢNG ĐANG CHỜ XỬ LÝ
    List<Report> findByTargetTypeAndTargetIdAndStatus(ReportTargetType targetType, Long targetId, ReportStatus status);
    // Lấy Lịch sử các báo cáo ĐÃ XỬ LÝ bởi CHÍNH MOD HIỆN TẠI
    Page<Report> findByStatusNotAndResolvedByIdOrderByUpdatedAtDesc(ReportStatus status, Long resolvedById, Pageable pageable);
    // Dành cho Admin: Lấy TOÀN BỘ Lịch sử các báo cáo ĐÃ XỬ LÝ
    Page<Report> findByStatusNotOrderByUpdatedAtDesc(ReportStatus status, Pageable pageable);
    boolean existsByReporterIdAndTargetTypeAndTargetIdAndStatus(
            Long reporterId,
            ReportTargetType targetType,
            Long targetId,
            ReportStatus status
    );
    // Hàm đếm số báo cáo theo Trạng thái VÀ Người xử lý
    long countByStatusAndResolvedById(ReportStatus status, Long resolvedById);

    // Thống kê số lượng báo cáo theo từng Lý do
    @Query("SELECT new com.fabulous.shareyourmoment_finalproject_be.dto.response.ReasonStatResponse(r.reason, COUNT(r)) " +
            "FROM Report r GROUP BY r.reason")
    List<com.fabulous.shareyourmoment_finalproject_be.dto.response.ReasonStatResponse> countReportsByReason();

    // Lấy Danh sách đen (Người dùng bị báo cáo >= 3 lần)
    @Query("SELECT new com.fabulous.shareyourmoment_finalproject_be.dto.response.BlacklistUserResponse(u.id, u.username, u.avatarUrl, COUNT(r)) " +
            "FROM Report r JOIN User u ON r.targetId = u.id " +
            "WHERE r.targetType = com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType.USER " +
            "GROUP BY u.id, u.username, u.avatarUrl " +
            "HAVING COUNT(r) >= 3 " +
            "ORDER BY COUNT(r) DESC")
    Page<BlacklistUserResponse> findBlacklistedUsers(Pageable pageable);

    // Dành cho KPI của Mod
    long countByStatusNotAndResolvedByIdAndUpdatedAtAfter(ReportStatus status, Long resolvedById, LocalDateTime date);
    long countByStatusNotAndResolvedById(ReportStatus status, Long resolvedById);

    // Lấy số báo cáo theo TRẠNG THÁI (Phạt hoặc Bỏ qua), thời gian và người xử lý
    long countByStatusAndResolvedByIdAndUpdatedAtAfter(com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus status, Long resolvedById, java.time.LocalDateTime date);

    // Lấy TỔNG số báo cáo đã xử lý (Phạt + Bỏ qua) theo thời gian và người xử lý
    long countByResolvedByIdAndUpdatedAtAfter(Long resolvedById, java.time.LocalDateTime date);
    long countByResolvedById(Long resolvedById);
}
