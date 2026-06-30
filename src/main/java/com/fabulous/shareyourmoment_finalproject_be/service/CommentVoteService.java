package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.CommentVoteRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CommentVoteResponse;

public interface CommentVoteService {
    CommentVoteResponse handleCommentVote(CommentVoteRequest request);
}
