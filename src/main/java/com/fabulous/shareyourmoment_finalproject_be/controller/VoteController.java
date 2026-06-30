package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.VoteRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinVoteStatusResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.VoteResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.VoteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/votes")
@RequiredArgsConstructor
public class VoteController {
    private final VoteService voteService;

    @PostMapping
    public ResponseEntity<VoteResponse> handleVote(@Valid @RequestBody VoteRequest request) {
        return ResponseEntity.ok(voteService.handleVote(request));
    }

    @GetMapping("/pin/{pinId}")
    public ResponseEntity<PinVoteStatusResponse> getPinVoteStatus(@PathVariable("pinId") Long pinId) {
        return ResponseEntity.ok(voteService.getPinVoteStatus(pinId));
    }
}
