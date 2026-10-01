package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserProfileResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;

    @GetMapping("/search")
    public ResponseEntity<List<UserSearchResponse>> searchUsers(@RequestParam("q") String keyword) {
        return ResponseEntity.ok(userService.searchUsers(keyword));
    }

    // Lấy thông tin cá nhân của người đang đăng nhập
    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getMyProfile() {
        return ResponseEntity.ok(userService.getMyProfile());
    }

    // Cập nhật thông tin cá nhân
    @PutMapping("/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(@Valid @RequestBody com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateProfileRequest request) {
        return ResponseEntity.ok(userService.updateProfile(request));
    }

    // Đổi mật khẩu
    @PutMapping("/change-password")
    public ResponseEntity<String> changePassword(
            @jakarta.validation.Valid @org.springframework.web.bind.annotation.RequestBody com.fabulous.shareyourmoment_finalproject_be.dto.request.ChangePasswordRequest request) {
        userService.changePassword(request);
        return ResponseEntity.ok("Đổi mật khẩu thành công! Vui lòng đăng nhập lại với mật khẩu mới.");
    }

    // Vô hiệu hóa/Xóa tài khoản cá nhân
    @DeleteMapping("/account")
    public ResponseEntity<String> deleteMyAccount() {
        userService.deleteMyAccount();
        return ResponseEntity.ok("Tài khoản của bạn đã được xóa thành công.");
    }

    // Lấy thông tin cá nhân của MỘT NGƯỜI BẤT KỲ (Khác với /me)
    @GetMapping("/{id}")
    public ResponseEntity<UserProfileResponse> getUserProfile(@PathVariable("id") Long id) {
        return ResponseEntity.ok(userService.getUserProfileById(id));
    }

    @GetMapping("/suggested")
    public ResponseEntity<List<UserSearchResponse>> getSuggestedCreators() {
        return ResponseEntity.ok(userService.getSuggestedCreators());
    }
}
