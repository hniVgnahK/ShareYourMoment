package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    // Lấy danh sách thông báo của 1 User (Mới nhất xếp trên)
    Page<Notification> findByRecipientIdOrderByCreatedAtDesc(Long recipientId, Pageable pageable);

    // Đếm số lượng thông báo CHƯA ĐỌC để hiển thị cái "chấm đỏ" trên màn hình
    long countByRecipientIdAndIsReadFalse(Long recipientId);

    // Đánh dấu tất cả thông báo của 1 User là "Đã đọc"
    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.recipient.id = :recipientId AND n.isRead = false")
    void markAllAsReadByRecipientId(@Param("recipientId") Long recipientId);
}
