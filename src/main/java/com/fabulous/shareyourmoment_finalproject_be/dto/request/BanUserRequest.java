package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class BanUserRequest {
    public enum BanAction {
        BAN,
        UNBAN,
    }

    @NotNull(message = "Hạnh động không được để trống!")
    private BanAction action;

    private String reason;

    private boolean hideAllContent;
}
