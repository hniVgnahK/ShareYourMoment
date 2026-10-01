package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
    List<User> findByUsernameContainingIgnoreCaseAndStatusNot(String keyword, String status);
    Page<User> findByUsernameContainingIgnoreCaseAndStatusNot(String keyword, String status, Pageable pageable);
    long countByStatus(String status);
    long countByStatusAndCreatedAtAfter(String status, java.time.LocalDateTime date);
    @Query(value = "SELECT * FROM users WHERE status != 'DELETED' AND id != :userId ORDER BY RAND() LIMIT 5", nativeQuery = true)
    List<User> findSuggestedCreators(@Param("userId") Long userId);
    // Đếm số lượng user có thời hạn khóa lớn hơn thời gian hiện tại
    long countByLockedUntilAfter(java.time.LocalDateTime date);
    // Dành cho Admin tìm kiếm theo cả Tên hoặc Email
    Page<User> findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(String username, String email, Pageable pageable);
    // Dành cho trang Quản lý Mod
    @Query("SELECT u FROM User u WHERE u.role = 'MOD' AND (LOWER(u.username) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    Page<User> searchModsByKeyword(@Param("keyword") String keyword, Pageable pageable);
}
