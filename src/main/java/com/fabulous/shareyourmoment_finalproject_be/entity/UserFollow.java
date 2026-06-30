package com.fabulous.shareyourmoment_finalproject_be.entity;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "user_follows", indexes = {
        // Đảm bảo 1 người không thể follow 1 người khác 2 lần, đồng thời tăng tốc tìm kiếm
        @Index(name = "idx_follower_following", columnList = "follower_id, following_id", unique = true),
        // Tăng tốc khi đếm số lượng người theo dõi của một người (Followers)
        @Index(name = "idx_following", columnList = "following_id")
})
public class UserFollow extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "follower_id", nullable = false)
    private User follower;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "following_id", nullable = false)
    private User following;
}
