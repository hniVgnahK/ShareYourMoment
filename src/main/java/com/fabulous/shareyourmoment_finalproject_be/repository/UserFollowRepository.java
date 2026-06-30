package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.UserFollow;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserFollowRepository extends JpaRepository<UserFollow, Long> {
    // Kiểm tra A có đang follow B không?
    boolean existsByFollowerIdAndFollowingId(Long followerId, Long followingId);

    // Tìm bản ghi follow để thực hiện Unfollow
    Optional<UserFollow> findByFollowerIdAndFollowingId(Long followerId, Long followingId);

    // Đếm số lượng người theo dõi (Followers)
    long countByFollowingId(Long followingId);

    // Đếm số lượng đang theo dõi (Following)
    long countByFollowerId(Long followerId);

    // Lấy danh sách những người theo dõi User này (Followers List)
    Page<UserFollow> findByFollowingIdOrderByCreatedAtDesc(Long followingId, Pageable pageable);

    // Lấy danh sách những người mà User này đang theo dõi (Following List)
    Page<UserFollow> findByFollowerIdOrderByCreatedAtDesc(Long followerId, Pageable pageable);
}
