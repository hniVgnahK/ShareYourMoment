package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.CommentRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditCommentRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CommentResponse;

import java.util.List;

public interface CommentService {
    CommentResponse addComment(CommentRequest request);
    List<CommentResponse> getCommentsByPin(Long pinId);
    void deleteComment(Long commentId);
    CommentResponse editComment(Long commentId, EditCommentRequest request);
}
