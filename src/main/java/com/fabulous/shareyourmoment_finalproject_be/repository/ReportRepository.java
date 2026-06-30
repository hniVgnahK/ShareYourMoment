package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Report;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {
    // Hàm chống spam: Kiểm tra xem User này đã từng report cái Target này chưa?
    boolean existsByReporterIdAndTargetTypeAndTargetId(Long reporterId, ReportTargetType targetType, Long targetId);

    // Hàm dành cho Mod Dashboard: Lấy danh sách báo cáo theo trạng thái (có phân trang)
    Page<Report> findByStatusOrderByCreatedAtAsc(ReportStatus status, Pageable pageable);
    long countByStatus(ReportStatus status);
    // TÌM TẤT CẢ CÁC BÁO CÁO CỦA CÙNG 1 ĐỐI TƯỢNG ĐANG CHỜ XỬ LÝ
    java.util.List<Report> findByTargetTypeAndTargetIdAndStatus(ReportTargetType targetType, Long targetId, ReportStatus status);
}
