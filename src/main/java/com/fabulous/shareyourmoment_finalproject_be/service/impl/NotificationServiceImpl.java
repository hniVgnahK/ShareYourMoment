package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.NotificationResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Notification;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType;
import com.fabulous.shareyourmoment_finalproject_be.repository.NotificationRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate; // Công cụ bắn WebSocket

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public void sendNotification(User sender, User recipient, NotificationType type, Long referenceId) {
        // Không gửi thông báo cho chính mình (Ví dụ: tự comment vào ảnh của mình)
        if (sender != null && sender.getId().equals(recipient.getId())) {
            return;
        }

        // Lưu thông báo vào Database
        Notification notification = Notification.builder()
                .sender(sender)
                .recipient(recipient)
                .type(type)
                .referenceId(referenceId)
                .isRead(false)
                // Đã xóa trường .message("") theo thống nhất
                .build();

        Notification savedNotification = notificationRepository.save(notification);

        // Đóng gói thành DTO siêu nhẹ
        NotificationResponse response = mapToResponse(savedNotification);

        // BẮN QUA WEBSOCKET ĐẾN ĐÚNG NGƯỜI NHẬN
        // Do Spring Security của bạn lưu Username là Email (từ JwtService),
        // ta sẽ gửi đến Email của người nhận. Frontend sau này sẽ subscribe vào kênh "/user/queue/notifications"
        messagingTemplate.convertAndSendToUser(
                recipient.getEmail(),
                "/queue/notifications",
                response
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getUserNotifications(int page, int size) {
        User currentUser = getCurrentUser();
        Pageable pageable = PageRequest.of(page, size);

        Page<Notification> notifPage = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(currentUser.getId(), pageable);

        List<NotificationResponse> content = notifPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return PageResponse.<NotificationResponse>builder()
                .content(content)
                .pageNumber(notifPage.getNumber())
                .pageSize(notifPage.getSize())
                .totalElements(notifPage.getTotalElements())
                .totalPages(notifPage.getTotalPages())
                .isLast(notifPage.isLast())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount() {
        return notificationRepository.countByRecipientIdAndIsReadFalse(getCurrentUser().getId());
    }

    @Override
    @Transactional
    public void markAllAsRead() {
        notificationRepository.markAllAsReadByRecipientId(getCurrentUser().getId());
    }

    private NotificationResponse mapToResponse(Notification notification) {
        UserSearchResponse senderDto = null;
        if (notification.getSender() != null) {
            senderDto = UserSearchResponse.builder()
                    .id(notification.getSender().getId())
                    .username(notification.getSender().getActualUsername())
                    .avatarUrl(notification.getSender().getAvatarUrl())
                    .build();
        }

        return NotificationResponse.builder()
                .id(notification.getId())
                .sender(senderDto)
                .type(notification.getType())
                .referenceId(notification.getReferenceId())
                .isRead(notification.isRead())
                .createdAt(notification.getCreatedAt())
                .message(notification.getMessage())
                .build();
    }
}
