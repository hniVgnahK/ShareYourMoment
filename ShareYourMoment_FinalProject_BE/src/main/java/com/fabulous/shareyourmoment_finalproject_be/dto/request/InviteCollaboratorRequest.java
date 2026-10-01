package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorRole;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class InviteCollaboratorRequest {
    @NotNull(message = "ID của bảng không được để trống!")
    private Long boardId;

    @NotNull(message = "ID của người mời không được để trống!")
    private Long userId;

    @NotNull(message = "Quyền hạn không được để trống!")
    private CollaboratorRole role;
}
