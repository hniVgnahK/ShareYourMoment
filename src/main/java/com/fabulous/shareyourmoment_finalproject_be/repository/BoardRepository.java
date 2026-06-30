package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Board;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BoardRepository extends JpaRepository<Board, Long> {
    List<Board> findByUser(User user);
    // Lấy 1 Bảng cụ thể có kiểm tra quyền truy cập
    @Query("SELECT b FROM Board b " +
            "WHERE b.id = :boardId " +
            "AND (b.isPrivate = false " +
            "     OR b.user.id = :userId " +
            "     OR EXISTS (SELECT 1 FROM BoardCollaborator bc WHERE bc.board = b AND bc.user.id = :userId AND bc.status = 'ACCEPTED'))")
    Optional<Board> findByIdWithAccessControl(@Param("boardId") Long boardId, @Param("userId") Long userId);

    // Lấy danh sách Bảng của một User cụ thể (dùng khi vào xem trang cá nhân của ai đó)
    @Query("SELECT DISTINCT b FROM Board b " +
            "WHERE b.user.id = :targetUserId " +
            "AND (b.isPrivate = false " +
            "     OR b.user.id = :currentUserId " +
            "     OR EXISTS (SELECT 1 FROM BoardCollaborator bc WHERE bc.board = b AND bc.user.id = :currentUserId AND bc.status = 'ACCEPTED'))")
    List<Board> findVisibleBoardsByUserId(@Param("targetUserId") Long targetUserId, @Param("currentUserId") Long currentUserId);
    Optional<Board> findByInviteToken(String inviteToken);

    // Tạo hồ sơ cho acc chưa có
    boolean existsByUserAndName(User user, String name);

    // =========================================================================
    // MỚI: Lấy TẤT CẢ bảng (Bao gồm Bảng tự tạo + Bảng được mời làm Cộng tác viên)
    // =========================================================================
    @Query("SELECT DISTINCT b FROM Board b " +
            "WHERE b.user.id = :userId " +
            "   OR EXISTS (SELECT 1 FROM BoardCollaborator bc WHERE bc.board = b AND bc.user.id = :userId AND bc.status = 'ACCEPTED')")
    List<Board> findAllMyBoardsAndCollaborations(@Param("userId") Long userId);
}
