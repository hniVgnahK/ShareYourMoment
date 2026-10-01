package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class NotificationResponse {
    private Long id;
    private UserSearchResponse sender; // Thông tin cơ bản của người gây ra thông báo (gọn nhẹ)
    private NotificationType type;     // Loại thông báo để FE tự dịch
    private Long referenceId;          // ID của bài viết/người dùng để FE làm link bấm vào
    private boolean isRead;            // Trạng thái đã đọc
    private LocalDateTime createdAt;   // Thời gian xảy ra
    private String message;
}
