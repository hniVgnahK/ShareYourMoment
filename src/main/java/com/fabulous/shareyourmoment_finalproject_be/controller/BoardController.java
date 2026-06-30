package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditBoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SavePinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.BoardResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.BoardService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/boards")
@RequiredArgsConstructor
public class BoardController {
    private final BoardService boardService;

    @PostMapping
    public ResponseEntity<BoardResponse> createBoard(@Valid @RequestBody BoardRequest request) {
        return new ResponseEntity<>(boardService.createBoard(request), HttpStatus.CREATED);
    }

    @GetMapping("/my-boards")
    public ResponseEntity<List<BoardResponse>> getMyBoards() {
        return ResponseEntity.ok(boardService.getMyBoards());
    }

    @PostMapping("/save-pin")
    public ResponseEntity<String> savePinToBoard(@Valid @RequestBody SavePinRequest request) {
        boardService.savePinToBoard(request);
        return ResponseEntity.ok("Đã ghim ảnh vào bảng thành công!");
    }

    @PutMapping("/{id}")
    public ResponseEntity<BoardResponse> editBoard(
            @PathVariable("id") Long id,
            @Valid @RequestBody EditBoardRequest request){
        return ResponseEntity.ok(boardService.editBoard(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteBoard(@PathVariable("id") Long id){
        boardService.deleteBoard(id);
        return ResponseEntity.ok("Đã xóa bảng thành công!");
    }

    // Xem chi tiết 1 Bảng
    @GetMapping("/{id}")
    public ResponseEntity<BoardResponse> getBoardById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(boardService.getBoardById(id));
    }

    // Xem danh sách Bảng của một người dùng bất kỳ (vào Profile người khác xem)
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<BoardResponse>> getUserBoards(@PathVariable("userId") Long userId) {
        return ResponseEntity.ok(boardService.getUserBoards(userId));
    }

    @DeleteMapping("/{boardId}/pins/{pinId}")
    public ResponseEntity<String> removePinFromBoard(
            @PathVariable("boardId") Long boardId,
            @PathVariable("pinId") Long pinId) {

        boardService.removePinFromBoard(boardId, pinId);
        return ResponseEntity.ok("Đã bỏ ghim ảnh khỏi bảng thành công!");
    }

    @GetMapping("/{id}/pins")
    public ResponseEntity<List<PinResponse>> getPinsByBoardId(@PathVariable("id") Long id) {
        return ResponseEntity.ok(boardService.getPinsByBoardId(id));
    }

    @GetMapping("/saved-status/{pinId}")
    public ResponseEntity<List<Long>> getSavedBoardIdsForPin(@PathVariable("pinId") Long pinId) {
        return ResponseEntity.ok(boardService.getSavedBoardIdsForPin(pinId));
    }

    // tạo bù hồ sơ
    @PostMapping("/migration/add-default-boards")
    public ResponseEntity<String> backfillDefaultBoards() {
        boardService.backfillDefaultBoardsForOldUsers();
        return ResponseEntity.ok("Tiến trình quét và tạo bù bảng 'Hồ sơ' đã chạy thành công!");
    }

    @PostMapping("/bulk-save")
    public ResponseEntity<String> savePinsInBulk(@RequestBody com.fabulous.shareyourmoment_finalproject_be.dto.request.BulkSaveRequest request) {
        boardService.savePinsInBulk(request);
        return ResponseEntity.ok("Đã lưu hàng loạt ảnh vào bảng thành công!");
    }
}
