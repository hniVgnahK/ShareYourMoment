package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;

public interface FollowService {
    // Thực hiện thao tác Follow hoặc Unfollow
    String toggleFollow(Long targetUserId);

    // Lấy danh sách những người đang theo dõi User này
    PageResponse<UserSearchResponse> getFollowers(Long userId, int page, int size);

    // Lấy danh sách những người mà User này đang theo dõi
    PageResponse<UserSearchResponse> getFollowing(Long userId, int page, int size);

    boolean checkFollowStatus(Long targetUserId);
}
