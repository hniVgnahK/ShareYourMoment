package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateAccountRoleRequest {
    public enum RoleType {
        USER,
        MOD
    }

    @NotNull(message = "Quyền mới không được để trống")
    private RoleType newRole;
}
