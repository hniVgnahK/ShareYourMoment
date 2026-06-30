package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.BulkSaveRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditBoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SavePinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.BoardResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Board;

import java.util.List;

public interface BoardService {
    BoardResponse createBoard(BoardRequest request);
    List<BoardResponse> getMyBoards();
    void savePinToBoard(SavePinRequest request);
    BoardResponse editBoard(Long boardId, EditBoardRequest request);
    void deleteBoard(Long boardId);
    BoardResponse getBoardById(Long boardId);
    List<BoardResponse> getUserBoards(Long targetUserId);
    void removePinFromBoard(Long boardId, Long pinId);
    List<PinResponse> getPinsByBoardId(Long boardId);
    List<Long> getSavedBoardIdsForPin(Long pinId);

    // Tạo hồ sơ
    void backfillDefaultBoardsForOldUsers();
    void savePinsInBulk(BulkSaveRequest request);
}
