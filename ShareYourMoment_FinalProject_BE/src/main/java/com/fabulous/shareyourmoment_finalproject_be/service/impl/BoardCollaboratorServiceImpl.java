package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.InviteCollaboratorRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateRoleRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CollaboratorResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PendingInviteResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Board;
import com.fabulous.shareyourmoment_finalproject_be.entity.BoardCollaborator;
import com.fabulous.shareyourmoment_finalproject_be.entity.BoardCollaboratorId;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorRole;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorStatus;
import com.fabulous.shareyourmoment_finalproject_be.repository.BoardCollaboratorRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.BoardRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.BoardCollaboratorService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BoardCollaboratorServiceImpl implements BoardCollaboratorService {
    private final BoardCollaboratorRepository boardCollaboratorRepository;
    private final BoardRepository boardRepository;
    private final UserRepository userRepository;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public void sendInvite(InviteCollaboratorRequest request) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findById(request.getBoardId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Bảng!"));
        User targetUser = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng để mời!"));

        if(!board.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Chỉ chủ sở hữu mới được quyền gửi lời mời!");
        }

        if(board.getUser().getId().equals(targetUser.getId())) {
            throw new RuntimeException("Bạn đang là chủ sở hữu của bảng này!");
        }

        Optional<BoardCollaborator> existingCollaborator = boardCollaboratorRepository.findByBoardIdAndUserId(board.getId(), targetUser.getId());

        if(existingCollaborator.isPresent()) {
            throw new RuntimeException("Người này đã được mời hoặc đã là cộng tác viên của bảng này!");
        }

        BoardCollaboratorId boardCollaboratorId = new BoardCollaboratorId(board.getId(), targetUser.getId());
        BoardCollaborator newCollab = BoardCollaborator.builder()
                .id(boardCollaboratorId)
                .board(board)
                .user(targetUser)
                .role(request.getRole())
                .status(CollaboratorStatus.PENDING)
                .build();

        boardCollaboratorRepository.save(newCollab);
    }

    @Override
    public List<PendingInviteResponse> getPendingInvites() {
        User currentUser = getCurrentUser();
        List<BoardCollaborator> invites = boardCollaboratorRepository
                .findByUserIdAndStatus(currentUser.getId(), CollaboratorStatus.PENDING);

        return invites.stream().map(collab -> PendingInviteResponse.builder()
                .boardId(collab.getBoard().getId())
                .boardName(collab.getBoard().getName())
                .inviterName(collab.getBoard().getUser().getUsername())
                .role(collab.getRole().name())
                .build()).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void respondToInvite(Long boardId, boolean isAccepted) {
        User currentUser = getCurrentUser();

        BoardCollaborator collab = boardCollaboratorRepository
                .findByBoardIdAndUserId(boardId, currentUser.getId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy lời mời!"));

        if (collab.getStatus() != CollaboratorStatus.PENDING) {
            throw new RuntimeException("Lời mời đã được xử lý!");
        }

        if (isAccepted) {
            collab.setStatus(CollaboratorStatus.ACCEPTED);
            boardCollaboratorRepository.save(collab);
        } else {
            boardCollaboratorRepository.delete(collab);
        }
    }

    @Override
    @Transactional
    public void joinByToken(String token) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findByInviteToken(token)
                .orElseThrow(() -> new RuntimeException("Đường dẫn tham gia không hợp lệ"));

        if(board.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn đang là chủ sở hữu của bảng này!");
        }

        Optional<BoardCollaborator> existingCollab = boardCollaboratorRepository
                .findByBoardIdAndUserId(board.getId(), currentUser.getId());

        if(existingCollab.isPresent()){
            BoardCollaborator collab = existingCollab.get();
            if(collab.getStatus() == CollaboratorStatus.ACCEPTED) {
                throw new RuntimeException("Bạn đã tham gia cộng tác vào bảng này!");
            }else {// Nếu lời mời đang PENDING mà nhấn vào link mời thì ACCEPT lời mời
                collab.setStatus(CollaboratorStatus.ACCEPTED);
                boardCollaboratorRepository.save(collab);
                return;
            }
        }

        // Nếu nhấn link nhưng chưa nhận lời mời nào thì tạo 1 collab mới và ACCEPT
        BoardCollaboratorId id = new BoardCollaboratorId(board.getId(), currentUser.getId());
        BoardCollaborator newCollab = BoardCollaborator.builder()
                .id(id)
                .board(board)
                .user(currentUser)
                .role(CollaboratorRole.VIEWER)
                .status(CollaboratorStatus.ACCEPTED)
                .build();

        boardCollaboratorRepository.save(newCollab);
    }

    @Override
    @Transactional
    public void updateRole(Long boardId, Long targetUserId, UpdateRoleRequest request) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findById(boardId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bảng!"));

        if(!board.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Chỉ chủ sở hửu bảng mới được thay đổi quyền của thành viên!");
        }

        BoardCollaborator collab = boardCollaboratorRepository
                .findByBoardIdAndUserId(boardId, targetUserId)
                .orElseThrow(() -> new RuntimeException("Người dùng này không phải cộng tác viên của bảng!"));

        collab.setRole(request.getRole());
        boardCollaboratorRepository.save(collab);
    }

    @Override
    @Transactional
    public void removeCollaborator(Long boardId, Long targetUserId) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findById(boardId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bảng!"));

        BoardCollaborator collab = boardCollaboratorRepository
                .findByBoardIdAndUserId(boardId, targetUserId)
                .orElseThrow(() -> new RuntimeException("Người dùng này không phải cộng tác viên của bảng!"));

        boolean isOwner = board.getUser().getId().equals(currentUser.getId());
        boolean isSelfLeaving = targetUserId.equals(currentUser.getId());

        if(!isOwner && !isSelfLeaving) {
            throw new RuntimeException("Bạn không có quyền thực hiện thao tác này!");
        }

        boardCollaboratorRepository.delete(collab);
    }

    @Override
    public List<CollaboratorResponse> getBoardCollaborators(Long boardId) {
        List<BoardCollaborator> collabs = boardCollaboratorRepository
                .findByBoardIdAndStatus(boardId, CollaboratorStatus.ACCEPTED);

        return collabs.stream().map(c -> CollaboratorResponse.builder()
                .userId(c.getUser().getId())
                .username(c.getUser().getActualUsername())
                .avatarUrl(c.getUser().getAvatarUrl())
                .role(c.getRole().name())
                .build()
        ).collect(java.util.stream.Collectors.toList());
    }
}
