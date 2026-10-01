package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportReason;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ReportRequest {
    @NotNull(message = "Loại đối tượng báo cáo không được để trống")
    private ReportTargetType targetType;

    @NotNull(message = "ID đối tượng báo cáo không được để trống")
    private Long targetId;

    @NotNull(message = "Lý do báo cáo không được để trống")
    private ReportReason reason;

    private String description;
}
