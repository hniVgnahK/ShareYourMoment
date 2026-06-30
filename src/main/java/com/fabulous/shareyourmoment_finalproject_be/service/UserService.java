package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.ChangePasswordRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateProfileRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserProfileResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;

import java.util.List;

public interface UserService {
    List<UserSearchResponse> searchUsers(String keyword);
    UserProfileResponse getMyProfile();
    UserProfileResponse updateProfile(UpdateProfileRequest request);
    void changePassword(ChangePasswordRequest request);
    void deleteMyAccount();
    UserProfileResponse getUserProfileById(Long id);
    List<UserSearchResponse> getSuggestedCreators();
}
