package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.VoteRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinVoteStatusResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.VoteResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.Vote;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.VoteRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.NotificationService;
import com.fabulous.shareyourmoment_finalproject_be.service.VoteService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class VoteServiceImpl implements VoteService {
    private final VoteRepository voteRepository;
    private final PinRepository pinRepository;
    private final UserRepository userRepository;
    // MỚI: Khai báo thêm NotificationService
    private final NotificationService notificationService;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public VoteResponse handleVote(VoteRequest request) {
        User currentUser = getCurrentUser();
        Pin pin = pinRepository.findById(request.getPinId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bức ảnh"));

        Optional<Vote> existingVoteOpt = voteRepository.findByUserAndPin(currentUser, pin);
        String actionMessage = "";

        if (existingVoteOpt.isPresent()) {
            Vote existingVote = existingVoteOpt.get();

            // Kịch bản 1: User bấm lại đúng nút cũ (VD: Đang UP, bấm UP lần nữa) -> Hủy vote
            if (existingVote.getVoteType().equals(request.getVoteType())) {
                voteRepository.delete(existingVote);
                actionMessage = "Đã hủy " + request.getVoteType();
            }
            // Kịch bản 2: User đổi ý (VD: Đang UP, bấm sang DOWN) -> Cập nhật vote
            else {
                existingVote.setVoteType(request.getVoteType());
                voteRepository.save(existingVote);
                actionMessage = "Đã thay đổi thành " + request.getVoteType();
            }
        } else {
            // Kịch bản 3: User chưa từng vote ảnh này -> Tạo mới vote
            Vote newVote = Vote.builder()
                    .user(currentUser)
                    .pin(pin)
                    .voteType(request.getVoteType())
                    .build();
            voteRepository.save(newVote);
            actionMessage = "Đã vote " + request.getVoteType() + " thành công";
        }

        // Đếm lại tổng số vote hiện tại để trả về cho Frontend
        long upvotes = voteRepository.countByPinIdAndVoteType(pin.getId(), "UP");
        long downvotes = voteRepository.countByPinIdAndVoteType(pin.getId(), "DOWN");

        // ==========================================
        // MỚI: KÍCH HOẠT THÔNG BÁO CỘT MỐC THẢ TIM
        // ==========================================
        // Kiểm tra xem hành động vừa rồi có phải là TĂNG lượt UP không
        boolean isUpvoteAction = actionMessage.contains("UP") && !actionMessage.contains("hủy");

        if (isUpvoteAction) {
            // Định nghĩa các cột mốc muốn gửi thông báo (1, 10, 50, 100...)
            java.util.List<Long> milestones = java.util.List.of(1L, 10L, 50L, 100L, 500L, 1000L);

            // Nếu tổng số upvote chạm đúng cột mốc
            if (milestones.contains(upvotes)) {
                notificationService.sendNotification(
                        null,                           // Người gửi: null (Báo hiệu đây là thông báo hệ thống)
                        pin.getUser(),                  // Người nhận: Chủ nhân bức ảnh
                        NotificationType.UPVOTE_MILESTONE, // Loại thông báo
                        pin.getId()                     // Reference ID để click vào nhảy tới ảnh
                );
            }
        }

        return VoteResponse.builder()
                .message(actionMessage)
                .totalUpVotes(upvotes)
                .totalDownVotes(downvotes)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PinVoteStatusResponse getPinVoteStatus(Long pinId) {
        // 1. Kiểm tra bài viết có tồn tại và chưa bị xóa không
        Pin pin = pinRepository.findByIdAndIsDeletedFalse(pinId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài viết hoặc đã bị xóa"));

        // 2. Đếm tổng số vote
        long upvotes = voteRepository.countByPinIdAndVoteType(pinId, "UP");
        long downvotes = voteRepository.countByPinIdAndVoteType(pinId, "DOWN");

        // 3. Kiểm tra xem người dùng hiện tại đã vote chưa
        String userVote = null;
        try {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            // Nếu có người dùng đăng nhập (không phải khách vãng lai anonymousUser)
            if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
                String email = auth.getName();
                java.util.Optional<User> currentUserOpt = userRepository.findByEmail(email);

                if (currentUserOpt.isPresent()) {
                    java.util.Optional<Vote> voteOpt = voteRepository.findByUserAndPin(currentUserOpt.get(), pin);
                    if (voteOpt.isPresent()) {
                        userVote = voteOpt.get().getVoteType();
                    }
                }
            }
        } catch (Exception e) {
            // Nếu có lỗi trong quá trình lấy thông tin user thì bỏ qua (Coi như khách chưa đăng nhập)
        }

        return PinVoteStatusResponse.builder()
                .totalUpVotes(upvotes)
                .totalDownVotes(downvotes)
                .currentUserVoteType(userVote)
                .build();
    }
}
