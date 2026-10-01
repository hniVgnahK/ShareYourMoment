package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.CommentRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditCommentRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CommentResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Comment;
import com.fabulous.shareyourmoment_finalproject_be.entity.CommentVote;
import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.CommentRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.CommentVoteRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.CommentService;
import com.fabulous.shareyourmoment_finalproject_be.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CommentServiceImpl implements CommentService {
    private final CommentRepository commentRepository;
    private final PinRepository pinRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final CommentVoteRepository commentVoteRepository;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public CommentResponse addComment(CommentRequest request) {
        User currentUser = getCurrentUser();

        Pin pin = pinRepository.findById(request.getPinId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ảnh!"));

        Comment parentComment = null;

        if(request.getParentId()!=null) {
            parentComment = commentRepository.findById(request.getParentId())
                    .orElseThrow(() -> new RuntimeException("Không tim thấy bình luận gốc!"));

            if(!parentComment.getPin().getId().equals(pin.getId())) {
                throw new RuntimeException("Bình luận gốc không thuộc bức ảnh này");
            }
        }

        Comment comment = Comment.builder()
                .user(currentUser)
                .pin(pin)
                .parent(parentComment)
                .content(request.getContent())
                .build();

        Comment savedComment = commentRepository.save(comment);

        // Nhúng Notification
        if (parentComment == null) {
            // Nếu là bình luận gốc -> Thông báo cho chủ nhân bức ảnh
            notificationService.sendNotification(
                    currentUser,                       // Người comment
                    pin.getUser(),                     // Người nhận: Chủ ảnh
                    com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType.NEW_COMMENT,
                    pin.getId()                        // Truyền ID ảnh để FE làm link bấm vào
            );
        } else {
            // Nếu là bình luận trả lời -> Thông báo cho chủ nhân của cái bình luận được trả lời
            notificationService.sendNotification(
                    currentUser,                       // Người trả lời
                    parentComment.getUser(),           // Người nhận: Chủ bình luận gốc
                    com.fabulous.shareyourmoment_finalproject_be.entity.enums.NotificationType.REPLY_COMMENT,
                    pin.getId()                        // Vẫn truyền ID ảnh để FE mở đúng trang ảnh đó
            );
        }

        return mapToResponse(savedComment);
    }

    @Override
    public List<CommentResponse> getCommentsByPin(Long pinId) {
        // Lấy tất cả các bình luận gốc của bức ảnh
        List<Comment> rootComments = commentRepository.findByPinIdAndParentIsNullOrderByCreatedAtDesc(pinId);

        return rootComments.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void deleteComment(Long commentId) {
        User currentUser = getCurrentUser();

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bình luận này!"));

        if(!comment.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền xóa bình luận của người khác");
        }

        if(comment.isDeleted()){
            throw new RuntimeException("Bình luận này đã bì xóa từ trước");
        }

        comment.setDeleted(true);
        commentRepository.save(comment);
    }

    @Override
    @Transactional
    public CommentResponse editComment(Long commentId, EditCommentRequest request) {
        User currentUser = getCurrentUser();

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bình luận này!"));

        if(!comment.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền chỉnh sửa bình luận của người khác");
        }

        if(comment.isDeleted()){
            throw new RuntimeException("Bình luận này đã bị xóa");
        }

        comment.setContent(request.getContent());

        Comment updatedComment = commentRepository.save(comment);

        return mapToResponse(updatedComment);
    }

    // Tự động lặp lại để chuyển đổi cả Comment cha lẫn các Comment con (replies)
    private CommentResponse mapToResponse(Comment comment) {
        List<CommentResponse> replyResponses = new ArrayList<>();

        // Nếu bình luận này có các câu trả lời bên trong, tiếp tục map chúng
        if (comment.getReplies() != null && !comment.getReplies().isEmpty()) {
            replyResponses = comment.getReplies().stream()
                    .map(this::mapToResponse) // Gọi lại chính nó (Đệ quy)
                    .collect(Collectors.toList());
        }

        // MỚI: Thực hiện tính toán thống kê số lượng vote của bình luận này
        long upVotes = commentVoteRepository.countByCommentIdAndVoteType(comment.getId(), "UP");
        long downVotes = commentVoteRepository.countByCommentIdAndVoteType(comment.getId(), "DOWN");

        // MỚI: Nhận diện an toàn trạng thái vote của người dùng hiện tại (Hỗ trợ cả Guest xem bài viết)
        String currentUserVoteType = null;
        try {
            org.springframework.security.core.Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
                String email = auth.getName();
                java.util.Optional<User> currentUserOpt = userRepository.findByEmail(email);
                if (currentUserOpt.isPresent()) {
                    java.util.Optional<CommentVote> commentVoteOpt = commentVoteRepository.findByUserAndComment(currentUserOpt.get(), comment);
                    if (commentVoteOpt.isPresent()) {
                        currentUserVoteType = commentVoteOpt.get().getVoteType();
                    }
                }
            }
        } catch (Exception e) {
            // Nếu có lỗi trong quá trình phân tách Token hoặc là Guest vãng lai thì bỏ qua
        }

        String displayContent = comment.isDeleted() ? "[Bình luận đã bị xóa]" : comment.getContent();
        String displayAuthor = comment.isDeleted() ? "[deleted]" : comment.getUser().getActualUsername();
        String displayAvatar = comment.isDeleted() ? null : comment.getUser().getAvatarUrl();

        return CommentResponse.builder()
                .id(comment.getId())
                .content(displayContent)
                .authorId(comment.getUser().getId())
                .authorName(displayAuthor)
                .authorAvatar(displayAvatar)
                .createdAt(comment.getCreatedAt())
                .isDeleted(comment.isDeleted())
                .replies(replyResponses)
                // MỚI: Đẩy 3 trường này về cho Frontend hiển thị
                .totalUpVotes(upVotes)
                .totalDownVotes(downVotes)
                .currentUserVoteType(currentUserVoteType)
                .build();
    }
}
