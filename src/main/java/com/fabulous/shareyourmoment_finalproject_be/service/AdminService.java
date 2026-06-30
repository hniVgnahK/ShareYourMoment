package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BanUserRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateAccountRoleRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.AdminUserResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.DashboardResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;

public interface AdminService {
    void toggleUserBanStatus(Long userId, BanUserRequest request, User admin);
    void updateUserRole(Long userId, UpdateAccountRoleRequest request);
    DashboardResponse getDashboardStatistics();
    // Hàm lấy danh sách người dùng cho Admin
    PageResponse<AdminUserResponse> getAllUsersForAdmin(String keyword, int page, int size);
}
