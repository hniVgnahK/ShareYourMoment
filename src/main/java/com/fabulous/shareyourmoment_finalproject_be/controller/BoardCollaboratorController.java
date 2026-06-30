package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.InviteCollaboratorRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateRoleRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CollaboratorResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PendingInviteResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.BoardCollaboratorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/collaborators")
@RequiredArgsConstructor
public class BoardCollaboratorController {
    private final BoardCollaboratorService boardCollaboratorService;

    @PostMapping("/invite")
    public ResponseEntity<String> sendInvite(@Valid @RequestBody InviteCollaboratorRequest request){
        boardCollaboratorService.sendInvite(request);
        return ResponseEntity.ok("Đã gửi lời lời mời thành công!");
    }

    @GetMapping("/pending")
    public ResponseEntity<List<PendingInviteResponse>> getPendingInvites(){
        return ResponseEntity.ok(boardCollaboratorService.getPendingInvites());
    }

    @PutMapping("/respond/{boardId}")
    public ResponseEntity<String> responseToInvite(
        @PathVariable("boardId") Long boardId,
        @RequestParam("accept") boolean isAccepted){
        boardCollaboratorService.respondToInvite(boardId, isAccepted);
        String message = isAccepted ? "Đã chấp nhận lời mời tham gia bảng!" : "Đã từ chối lời mời tham gia bảng!";
        return ResponseEntity.ok(message);
    }

    @PostMapping("/join/{token}")
    public ResponseEntity<String> joinByToken(@PathVariable("token") String token){
        boardCollaboratorService.joinByToken(token);
        return ResponseEntity.ok("Đã tham gia bảng thành công!");
    }

    @PutMapping("/role/{boardId}/{userId}")
    public ResponseEntity<String> updateRole(
            @PathVariable("boardId") Long boardId,
            @PathVariable("userId") Long userId,
            @Valid @RequestBody UpdateRoleRequest request
    ){
        boardCollaboratorService.updateRole(boardId, userId, request);
        return ResponseEntity.ok("Cập nhật quyền hạn thành công!");
    }

    @DeleteMapping("/{boardId}/{userId}")
    public ResponseEntity<String> removeCollaborator(
            @PathVariable("boardId") Long boardId,
            @PathVariable("userId") Long userId
    ){
        boardCollaboratorService.removeCollaborator(boardId, userId);
        return ResponseEntity.ok("Đã xóa người dùng khỏi bảng!");
    }

    @GetMapping("/board/{boardId}")
    public ResponseEntity<List<CollaboratorResponse>> getBoardCollaborators(@PathVariable("boardId") Long boardId) {
        return ResponseEntity.ok(boardCollaboratorService.getBoardCollaborators(boardId));
    }
}
