package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PinRepository extends JpaRepository<Pin, Long> {
    List<Pin> findByUserId(Long  userId);
    Page<Pin> findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
            String titleKeyword,
            String descriptionKeyword,
            Pageable pageable
    );
    // 1. Thay thế hàm findAll cũ thành hàm chỉ lấy các ảnh CHƯA BỊ XÓA
    List<Pin> findAllByIsDeletedFalseOrderByIdDesc();
    List<Pin> findAllByOrderByCreatedAtDesc();

    // 2. Tương tự, khi tìm 1 ảnh cụ thể, cũng chỉ tìm ảnh chưa bị xóa
    Optional<Pin> findByIdAndIsDeletedFalse(Long id);

    // 3. Cập nhật câu Query Thuật toán Đề xuất (Recommendation) hôm trước:
    // Thêm điều kiện pt.pin.isDeleted = false để không đề xuất ảnh đã xóa!
    @Query("SELECT pt.pin FROM PinTag pt " +
            "WHERE pt.pin.id != :pinId " +
            "AND pt.pin.isDeleted = false " +
            "AND pt.tag.id IN " +
            "(SELECT subPt.tag.id FROM PinTag subPt WHERE subPt.pin.id = :pinId) " +
            "GROUP BY pt.pin " +
            "ORDER BY COUNT(pt.tag.id) DESC, SUM(pt.confidenceScore) DESC")
    List<Pin> findRecommendedPins(@Param("pinId") Long pinId, Pageable pageable);
}
