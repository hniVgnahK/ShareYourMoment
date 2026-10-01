package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.UserFollow;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserFollowRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.FollowService;
import com.fabulous.shareyourmoment_finalproject_be.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FollowServiceImpl implements FollowService {
    private final UserFollowRepository userFollowRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public String toggleFollow(Long targetUserId) {
        User currentUser = getCurrentUser();

        // Kiểm tra không cho phép tự follow chính mình
        if (currentUser.getId().equals(targetUserId)) {
            throw new RuntimeException("Bạn không thể tự theo dõi chính mình.");
        }

        // Kiểm tra xem người bị follow có tồn tại không
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("Người dùng không tồn tại."));

        // Kiểm tra trạng thái hiện tại (Đã follow chưa?)
        Optional<UserFollow> existingFollow = userFollowRepository
                .findByFollowerIdAndFollowingId(currentUser.getId(), targetUser.getId());

        if (existingFollow.isPresent()) {
            // Nếu đã follow rồi -> Thực hiện Hủy theo dõi (Unfollow)
            userFollowRepository.delete(existingFollow.get());
            return "Đã hủy theo dõi " + targetUser.getUsername(); //
        } else {
            // Nếu chưa follow -> Thực hiện Theo dõi (Follow)
            UserFollow newFollow = UserFollow.builder()
                    .follower(currentUser)
                    .following(targetUser)
                    .build();
            userFollowRepository.save(newFollow);

            // Nhúng Notification vào
            notificationService.sendNotification(
                    currentUser,                       // Người gửi (Người đi follow)
                    targetUser,                        // Người nhận (Người bị follow)
                    NotificationType.NEW_FOLLOWER,     // Loại thông báo
                    currentUser.getId()                // referenceId: ID của người vừa follow (để FE làm link bấm vào profile)
            );
            return "Đã bắt đầu theo dõi " + targetUser.getUsername();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<UserSearchResponse> getFollowers(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);

        // Tìm những bản ghi mà targetUser đóng vai trò là "following" (Người bị theo dõi)
        Page<UserFollow> followsPage = userFollowRepository.findByFollowingIdOrderByCreatedAtDesc(userId, pageable);

        // Chuyển đổi và trích xuất thông tin người đi theo dõi (follower)
        List<UserSearchResponse> content = followsPage.getContent().stream()
                .map(follow -> mapToUserSearchResponse(follow.getFollower()))
                .collect(Collectors.toList());

        return createPageResponse(content, followsPage);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<UserSearchResponse> getFollowing(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);

        // Tìm những bản ghi mà targetUser đóng vai trò là "follower" (Người đi theo dõi)
        Page<UserFollow> followsPage = userFollowRepository.findByFollowerIdOrderByCreatedAtDesc(userId, pageable);

        // Chuyển đổi và trích xuất thông tin người bị theo dõi (following)
        List<UserSearchResponse> content = followsPage.getContent().stream()
                .map(follow -> mapToUserSearchResponse(follow.getFollowing()))
                .collect(Collectors.toList());

        return createPageResponse(content, followsPage);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean checkFollowStatus(Long targetUserId) {
        try {
            User currentUser = getCurrentUser();
            return userFollowRepository.findByFollowerIdAndFollowingId(currentUser.getId(), targetUserId).isPresent();
        } catch (Exception e) {
            // Nếu Guest (chưa đăng nhập) truy cập, hàm getCurrentUser() sẽ ném lỗi.
            // Ta bắt lỗi và mặc định trả về false (chưa follow).
            return false;
        }
    }

    private UserSearchResponse mapToUserSearchResponse(User user) {
        return UserSearchResponse.builder()
                .id(user.getId()) //
                .username(user.getActualUsername()) //
                .avatarUrl(user.getAvatarUrl()) //
                .build();
    }

    private PageResponse<UserSearchResponse> createPageResponse(List<UserSearchResponse> content, Page<UserFollow> page) {
        return PageResponse.<UserSearchResponse>builder()
                .content(content)
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .isLast(page.isLast())
                .build();
    }
}
