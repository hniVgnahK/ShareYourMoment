package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.PinTag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PinTagRepository extends JpaRepository<PinTag, Long> {
    // Lấy top thẻ theo mốc thời gian
    @Query("SELECT t.name, COUNT(pt.tag.id) FROM PinTag pt " +
            "JOIN pt.tag t JOIN pt.pin p " +
            "WHERE p.isDeleted = false AND p.createdAt >= :startDate " +
            "GROUP BY t.id, t.name " +
            "ORDER BY COUNT(pt.tag.id) DESC")
    List<Object[]> findTopTagsAfterDate(@Param("startDate") LocalDateTime startDate, Pageable pageable);

    // Lấy top thẻ Toàn thời gian
    @Query("SELECT t.name, COUNT(pt.tag.id) FROM PinTag pt " +
            "JOIN pt.tag t JOIN pt.pin p " +
            "WHERE p.isDeleted = false " +
            "GROUP BY t.id, t.name " +
            "ORDER BY COUNT(pt.tag.id) DESC")
    List<Object[]> findTopTagsAllTime(Pageable pageable);

    // Lấy danh sách tên thẻ (String) dựa vào ID của bức ảnh
    @Query("SELECT t.name FROM PinTag pt JOIN pt.tag t WHERE pt.pin.id = :pinId")
    List<String> findTagNamesByPinId(@Param("pinId") Long pinId);

    // Xóa toàn bộ liên kết khi Admin xóa 1 Thẻ
    @Modifying
    @Query("DELETE FROM PinTag pt WHERE pt.tag.id = :tagId")
    void deleteByTagId(@Param("tagId") Long tagId);
}
