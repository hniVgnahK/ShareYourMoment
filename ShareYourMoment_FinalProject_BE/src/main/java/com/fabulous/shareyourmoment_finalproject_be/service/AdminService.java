package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BanUserRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateAccountRoleRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.*;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;

public interface AdminService {
    void toggleUserBanStatus(Long userId, BanUserRequest request, User admin);
    void updateUserRole(Long userId, UpdateAccountRoleRequest request);
    DashboardResponse getDashboardStatistics();
    // Hàm lấy danh sách người dùng cho Admin
    PageResponse<AdminUserResponse> getAllUsersForAdmin(String keyword, int page, int size);
    PageResponse<AdminUserResponse> getMods(String keyword, int page, int size);

    ModKpiResponse getModKpi(Long modId);

    PageResponse<ReportResponse> getModAuditLog(Long modId, int page, int size);

    // Phương thức gửi thông báo chạy ngầm
    void sendGlobalBroadcast(String message, com.fabulous.shareyourmoment_finalproject_be.entity.User admin);
}
