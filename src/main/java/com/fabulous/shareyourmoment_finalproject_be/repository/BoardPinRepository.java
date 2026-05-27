package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.BoardPin;
import com.fabulous.shareyourmoment_finalproject_be.entity.BoardPinId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface BoardPinRepository extends JpaRepository<BoardPin, BoardPinId> {
    boolean existsByBoardIdAndPinId(Long boardId, Long pinId);
    @Modifying
    @Query("DELETE FROM BoardPin bp WHERE bp.board.id = :boardId")
    void deleteAllByBoardId(@Param("boardId") Long boardId);
}
