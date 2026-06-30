package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.BoardPin;
import com.fabulous.shareyourmoment_finalproject_be.entity.BoardPinId;
import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BoardPinRepository extends JpaRepository<BoardPin, BoardPinId> {
    boolean existsByBoardIdAndPinId(Long boardId, Long pinId);
    @Modifying
    @Query("DELETE FROM BoardPin bp WHERE bp.board.id = :boardId")
    void deleteAllByBoardId(@Param("boardId") Long boardId);
    // Lấy danh sách ảnh trong bảng, bỏ qua ảnh đã xóa mềm, xếp mới nhất lên đầu
    @Query("SELECT bp.pin FROM BoardPin bp " +
            "WHERE bp.board.id = :boardId " +
            "AND bp.pin.isDeleted = false " +
            "ORDER BY bp.saveAt DESC")
    List<Pin> findPinsByBoardId(@Param("boardId") Long boardId);

    @Query("SELECT bp.board.id FROM BoardPin bp WHERE bp.pin.id = :pinId AND bp.board.user.id = :userId")
    List<Long> findBoardIdsByPinAndUser(@Param("pinId") Long pinId, @Param("userId") Long userId);

    // Lấy thời gian bức ảnh cuối cùng được thêm vào Bảng
    @Query("SELECT MAX(bp.saveAt) FROM BoardPin bp WHERE bp.board.id = :boardId")
    java.time.LocalDateTime findLastSavedTimeByBoardId(@Param("boardId") Long boardId);
}
