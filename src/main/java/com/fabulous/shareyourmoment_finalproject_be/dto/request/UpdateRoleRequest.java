package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorRole;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateRoleRequest {
    @NotNull(message = "Quyền hạn không được để trống!")
    private CollaboratorRole role;
}
