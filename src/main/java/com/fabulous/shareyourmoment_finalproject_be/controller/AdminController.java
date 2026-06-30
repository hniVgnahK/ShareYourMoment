package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BanUserRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateAccountRoleRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.AdminUserResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.DashboardResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminController {
    private final AdminService  adminService;

    @PutMapping("/{id}/ban")
    public ResponseEntity<String> toggleUserBanStatus(
            @PathVariable("id") Long userId,
            @Valid @RequestBody BanUserRequest request,
            @AuthenticationPrincipal User adminUser){
        adminService.toggleUserBanStatus(userId, request, adminUser);
        String message = (request.getAction() == BanUserRequest.BanAction.BAN)
                ? "Đã khóa tài khoản vĩnh viễn."
                : "Đã mở khóa tài khoản thành công.";
        return ResponseEntity.ok(message);
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<String> updateUserRole(
            @PathVariable("id") Long userId,
            @Valid @RequestBody UpdateAccountRoleRequest request) {

        adminService.updateUserRole(userId, request);
        return ResponseEntity.ok("Cập nhật quyền hạn thành công. Tài khoản hiện mang quyền: " + request.getNewRole());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardResponse> getDashboardStatistics() {
        return ResponseEntity.ok(adminService.getDashboardStatistics());
    }

    // API Lấy danh sách toàn bộ người dùng
    @GetMapping
    public ResponseEntity<PageResponse<AdminUserResponse>> getAllUsers(
            @RequestParam(value = "q", defaultValue = "") String keyword,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(adminService.getAllUsersForAdmin(keyword, page, size));
    }
}
