package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.CommentVoteRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CommentVoteResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Comment;
import com.fabulous.shareyourmoment_finalproject_be.entity.CommentVote;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.CommentRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.CommentVoteRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.CommentVoteService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CommentVoteServiceImpl implements CommentVoteService {
    private final CommentVoteRepository commentVoteRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public CommentVoteResponse handleCommentVote(CommentVoteRequest request) {
        User currentUser = getCurrentUser();

        // 1. Kiểm tra bình luận có hợp lệ không
        Comment comment = commentRepository.findById(request.getCommentId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bình luận này hoặc đã bị xóa"));

        if (comment.isDeleted()) {
            throw new RuntimeException("Không thể vote cho bình luận đã bị xóa");
        }

        // 2. Tìm kiếm vote cũ của user trên bình luận này
        Optional<CommentVote> existingVoteOpt = commentVoteRepository.findByUserAndComment(currentUser, comment);
        String actionMessage;

        if (existingVoteOpt.isPresent()) {
            CommentVote existingVote = existingVoteOpt.get();

            // Kịch bản 1: Bấm trùng nút cũ -> Hủy vote
            if (existingVote.getVoteType().equals(request.getVoteType())) {
                commentVoteRepository.delete(existingVote);
                actionMessage = "Đã hủy " + request.getVoteType() + " vote bình luận";
            }
            // Kịch bản 2: Đổi ý (Ví dụ: Từ UP chuyển sang DOWN) -> Thay đổi
            else {
                existingVote.setVoteType(request.getVoteType());
                commentVoteRepository.save(existingVote);
                actionMessage = "Đã đổi thành " + request.getVoteType() + " vote bình luận";
            }
        } else {
            // Kịch bản 3: Chưa từng vote bình luận này -> Tạo mới
            CommentVote newVote = CommentVote.builder()
                    .user(currentUser)
                    .comment(comment)
                    .voteType(request.getVoteType())
                    .build();
            commentVoteRepository.save(newVote);
            actionMessage = "Đã vote " + request.getVoteType() + " bình luận thành công";
        }

        // 3. Đếm lại tổng số lượng để phản hồi ngay lập tức cho Frontend
        long upVotes = commentVoteRepository.countByCommentIdAndVoteType(comment.getId(), "UP");
        long downVotes = commentVoteRepository.countByCommentIdAndVoteType(comment.getId(), "DOWN");

        return CommentVoteResponse.builder()
                .message(actionMessage)
                .totalUpVotes(upVotes)
                .totalDownVotes(downVotes)
                .build();
    }
}
