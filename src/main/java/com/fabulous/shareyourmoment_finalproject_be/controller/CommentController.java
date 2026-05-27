package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.CommentRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditCommentRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CommentResponse;
import com.fabulous.shareyourmoment_finalproject_be.repository.CommentRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.CommentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/comments")
public class CommentController {
    private final CommentService commentService;

    @PostMapping
    public ResponseEntity<CommentResponse> addComment(@Valid @RequestBody CommentRequest request) {
        return new ResponseEntity<>(commentService.addComment(request), HttpStatus.CREATED);
    }

    @GetMapping("/pin/{pinId}")
    public ResponseEntity<List<CommentResponse>> getCommentsByPin(@PathVariable("pinId") Long pinId) {
        return ResponseEntity.ok(commentService.getCommentsByPin(pinId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteComment(@PathVariable("id") Long id) {
        commentService.deleteComment(id);
        return ResponseEntity.ok("Bình luận đã được xóa!");
    }

    @PutMapping("/{id}")
    public ResponseEntity<CommentResponse> editComment(
            @PathVariable("id") Long id,
            @Valid @RequestBody EditCommentRequest request){
        return ResponseEntity.ok(commentService.editComment(id, request));
    }
}
