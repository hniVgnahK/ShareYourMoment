package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.VoteRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.VoteResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Vote;

public interface VoteService {
    VoteResponse handleVote(VoteRequest request);
}
