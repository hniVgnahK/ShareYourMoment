package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ResolveReportRequest {
    // Tạo nhanh 1 Enum nội bộ cho hành động của Mod
    public enum ResolveAction {
        APPROVE, // Đồng ý báo cáo (Phạt)
        DISMISS  // Bác bỏ báo cáo (Bỏ qua)
    }

    @NotNull(message = "Hành động giải quyết không được để trống")
    private ResolveAction action;

    // Ghi chú tùy chọn của Mod
    private String modNote;
}
