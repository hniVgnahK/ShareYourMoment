package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.CommentVoteRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CommentVoteResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.CommentVoteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/comment-votes")
@RequiredArgsConstructor
public class CommentVoteController {
    private final CommentVoteService commentVoteService;

    @PostMapping
    public ResponseEntity<CommentVoteResponse> handleCommentVote(@Valid @RequestBody CommentVoteRequest request) {
        return ResponseEntity.ok(commentVoteService.handleCommentVote(request));
    }
}
