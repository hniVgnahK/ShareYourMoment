package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportReason;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReasonStatResponse {
    private ReportReason reason;
    private Long count;
}
