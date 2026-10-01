package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.InviteCollaboratorRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.UpdateRoleRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CollaboratorResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PendingInviteResponse;

import java.util.List;

public interface BoardCollaboratorService {
    void sendInvite(InviteCollaboratorRequest request);
    List<PendingInviteResponse> getPendingInvites();
    void respondToInvite(Long boardId, boolean isAccepted);
    void joinByToken(String token);
    void updateRole(Long boardId, Long targetUserId, UpdateRoleRequest request);
    void removeCollaborator(Long  boardId, Long targetUserId);
    List<CollaboratorResponse> getBoardCollaborators(Long boardId);
}
