package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditBoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SavePinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.BoardResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Board;

import java.util.List;

public interface BoardService {
    BoardResponse createBoard(BoardRequest request);
    List<BoardResponse> getMyBoards();
    void savePinToBoard(SavePinRequest request);
    BoardResponse editBoard(Long boardId, EditBoardRequest request);
    void deleteBoard(Long boardId);
}
