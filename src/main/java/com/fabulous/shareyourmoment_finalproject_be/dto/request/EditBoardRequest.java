package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class EditBoardRequest {
    @NotBlank(message = "Tên bảng không được để trống!")
    private String name;
    private String description;
    private boolean isPrivate;
}


