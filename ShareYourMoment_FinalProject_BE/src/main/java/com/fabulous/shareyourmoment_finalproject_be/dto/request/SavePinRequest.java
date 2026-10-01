package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SavePinRequest {
    @NotNull(message = "ID của bảng không được để trống")
    private Long boardId;

    @NotNull(message = "ID của bảng không được để trống")
    private Long pinId;
}
