package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class EditBoardRequest {
    @NotBlank(message = "Tên bảng không được để trống!")
    private String name;
    private String description;
    @JsonProperty("isPrivate")
    private boolean isPrivate;
}


