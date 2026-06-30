package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.NotificationResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType;

public interface NotificationService {
    // Hàm nội bộ: Lưu DB và Bắn WebSocket
    void sendNotification(User sender, User recipient, NotificationType type, Long referenceId);

    // Lấy danh sách thông báo của tôi
    PageResponse<NotificationResponse> getUserNotifications(int page, int size);

    // Đếm số lượng chưa đọc (để làm chấm đỏ)
    long getUnreadCount();

    // Đánh dấu tất cả là đã đọc
    void markAllAsRead();
}
