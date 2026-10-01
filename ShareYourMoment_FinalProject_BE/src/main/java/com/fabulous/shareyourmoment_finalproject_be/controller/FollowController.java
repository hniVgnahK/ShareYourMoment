package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.FollowService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class FollowController {
    private final FollowService followService;

    @PostMapping("/{id}/follow")
    public ResponseEntity<String> toggleFollow(@PathVariable("id") Long targetUserId) {
        String resultMessage = followService.toggleFollow(targetUserId);
        return ResponseEntity.ok(resultMessage);
    }

    @GetMapping("/{id}/followers")
    public ResponseEntity<PageResponse<UserSearchResponse>> getFollowers(
            @PathVariable("id") Long userId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {

        return ResponseEntity.ok(followService.getFollowers(userId, page, size));
    }

    @GetMapping("/{id}/following")
    public ResponseEntity<PageResponse<UserSearchResponse>> getFollowing(
            @PathVariable("id") Long userId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {

        return ResponseEntity.ok(followService.getFollowing(userId, page, size));
    }

    @GetMapping("/{id}/check-follow")
    public ResponseEntity<Boolean> checkFollowStatus(@PathVariable("id") Long targetUserId) {
        return ResponseEntity.ok(followService.checkFollowStatus(targetUserId));
    }
}
