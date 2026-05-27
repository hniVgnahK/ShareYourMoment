package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.VoteRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.VoteResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.Vote;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.VoteRepository;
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

        return VoteResponse.builder()
                .message(actionMessage)
                .totalUpVotes(upvotes)
                .totalDownVotes(downvotes)
                .build();
    }
}
