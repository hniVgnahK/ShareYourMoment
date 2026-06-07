package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.ChangePasswordRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateProfileRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserProfileResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private User getCurrentUser() {
        String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    public List<UserSearchResponse> searchUsers(String keyword) {
        List<User> users = userRepository.findByUsernameContainingIgnoreCase(keyword);

        return users.stream().map(user -> UserSearchResponse.builder()
                .id(user.getId())
                .username(user.getActualUsername())
                .avatarUrl(user.getAvatarUrl())
                .build()).collect(Collectors.toList());
    }

    @Override
    public UserProfileResponse getMyProfile() {
        User currentUser = getCurrentUser();
        return mapToResponse(currentUser);
    }

    @Override
    @Transactional
    public UserProfileResponse updateProfile(UpdateProfileRequest request) {
        User currentUser = getCurrentUser();

        // Kiểm tra xem username mới có bị trùng với người khác không
        // Nếu username request gửi lên khác với username hiện tại, thì mới cần check DB
        if (!currentUser.getActualUsername().equals(request.getUsername())) {
            if (userRepository.existsByUsername(request.getUsername())) {
                throw new RuntimeException("Tên người dùng (username) này đã có người sử dụng. Vui lòng chọn tên khác!");
            }
            currentUser.setUsername(request.getUsername());
        }

        // Cập nhật các trường còn lại
        currentUser.setAvatarUrl(request.getAvatarUrl());
        currentUser.setBio(request.getBio());
        currentUser.setPhoneNumber(request.getPhoneNumber());
        currentUser.setDateOfBirth(request.getDateOfBirth());
        currentUser.setGender(request.getGender());

        // Lưu vào Database
        User updatedUser = userRepository.save(currentUser);
        return mapToResponse(updatedUser);
    }

    @Override
    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        User currentUser = getCurrentUser();

        if(!passwordEncoder.matches(request.getOldPassword(), currentUser.getPassword())) {
            throw new RuntimeException("Mật khẩu hiện tại không đúng! (Lưu ý: Nếu bạn đăng nhập bằng Google, bạn không thể dùng chức năng này)");
        }

        if(passwordEncoder.matches(request.getNewPassword(), currentUser.getPassword())) {
            throw new RuntimeException("Mật khẩu mới không được giống mật khẩu hiện tại!");
        }

        currentUser.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(currentUser);
    }

    @Override
    @Transactional
    public void deleteMyAccount() {
        User currentUser = getCurrentUser();

        // Đổi trạng thái sang DELETED
        currentUser.setStatus("DELETED");

        // Tạo một hậu tố rác dựa trên thời gian hiện tại (VD: _del_170000000)
        String suffix = "_del_" + System.currentTimeMillis();

        // Xáo trộn Username (Cần cẩn thận độ dài, vì DB quy định max 50 ký tự)
        String currentUsername = currentUser.getActualUsername();
        if (currentUsername.length() + suffix.length() > 50) {
            // Nếu quá dài, cắt bớt username gốc đi để chừa chỗ cho hậu tố
            currentUsername = currentUsername.substring(0, 50 - suffix.length());
        }
        currentUser.setUsername(currentUsername + suffix);

        // Xáo trộn Email (DB quy định max 100 ký tự)
        String currentEmail = currentUser.getEmail();
        if (currentEmail.length() + suffix.length() > 100) {
            currentEmail = currentEmail.substring(0, 100 - suffix.length());
        }
        currentUser.setEmail(currentEmail + suffix);

        // Xóa sạch thông tin cá nhân để bảo vệ quyền riêng tư
        currentUser.setPassword("");
        currentUser.setBio(null);
        currentUser.setPhoneNumber(null);
        currentUser.setDateOfBirth(null);
        currentUser.setAvatarUrl(null);

        userRepository.save(currentUser);
        // Lưu ý cho Frontend: Sau khi API này trả về 200 OK,
        // Frontend tự động xóa JWT Token trong localStorage và đá về trang Đăng nhập.
    }

    private UserProfileResponse mapToResponse(User user) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .username(user.getActualUsername())
                .email(user.getEmail())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .phoneNumber(user.getPhoneNumber())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender() != null ? user.getGender().name() : null)
                .role(user.getRole())
                .build();
    }
}
