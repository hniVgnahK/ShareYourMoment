package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.Optional;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByPinIdAndParentIsNullOrderByCreatedAtDesc(Long pinId);
    // Thêm hàm này để Mod lấy được bình luận chưa bị xóa
    Optional<Comment> findByIdAndIsDeletedFalse(Long id);

    @Modifying
    @Query("UPDATE Comment c SET c.isDeleted = true WHERE c.user.id = :userId")
    void softDeleteAllByUserId(@Param("userId") Long userId);

    long countByIsDeletedFalse();
}
