package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditBoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SavePinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.BoardResponse;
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
}
