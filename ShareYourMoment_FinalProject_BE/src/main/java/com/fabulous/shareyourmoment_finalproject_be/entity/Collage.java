package com.fabulous.shareyourmoment_finalproject_be.entity;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "collages")
public class Collage extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Lưu trữ toàn bộ dữ liệu cấu trúc của Canvas (vị trí ảnh, text, layer...) dưới dạng chuỗi JSON
    @Column(name = "canvas_data", columnDefinition = "LONGTEXT")
    private String canvasData;

    // Ảnh thu nhỏ để hiển thị ở mục "Bản nháp" (Hình 1 bạn gửi)
    @Column(name = "preview_image_url")
    private String previewImageUrl;

    // Trạng thái: DRAFT (Bản nháp) hoặc PUBLISHED (Đã xuất bản thành Pin)
    @Builder.Default
    @Column(name = "status", length = 20)
    private String status = "DRAFT";

    // Nếu đã xuất bản, lưu lại ID của Pin được tạo ra từ bản nháp này
    @Column(name = "published_pin_id")
    private Long publishedPinId;
}
