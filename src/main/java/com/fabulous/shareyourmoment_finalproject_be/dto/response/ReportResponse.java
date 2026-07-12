package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportReason;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {
    private Long id;
    private Long reporterId;
    private String reporterName;
    private ReportTargetType targetType;
    private Long targetId;
    private ReportReason reason;
    private String description;
    private ReportStatus status;
    private LocalDateTime createdAt;
    // Bổ sung ID của bức ảnh (Dành riêng cho việc xem Comment)
    private Long referencePinId;
    // Thêm thuộc tính này vào danh sách các biến
    private String resolvedBy;
}
