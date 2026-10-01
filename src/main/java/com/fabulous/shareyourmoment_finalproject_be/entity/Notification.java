package com.fabulous.shareyourmoment_finalproject_be.entity;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType;
import jakarta.persistence.*;
import lombok.*;
import org.checkerframework.checker.units.qual.A;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "notifications")
public class Notification extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Người nhận thông báo (Bắt buộc phải có)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id", nullable = false)
    private User recipient;

    // Người gửi/kích hoạt thông báo (Có thể null nếu là thông báo hệ thống tự phát)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id")
    private User sender;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationType type;

    // ID của đối tượng liên quan (Pin ID, Comment ID, hoặc User ID) để Frontend làm link bấm vào
    @Column(name = "reference_id")
    private Long referenceId;

    // Trạng thái Đã đọc / Chưa đọc
    @Builder.Default
    @Column(name = "is_read", nullable = false)
    private boolean isRead = false;

    @Column(length = 1000)
    private String message; // Bổ sung cột chứa nội dung Phát thanh toàn cầu
}
