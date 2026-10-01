package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class BoardResponse {
    private Long id;
    private String name;
    private String description;
    @JsonProperty("isPrivate")
    private boolean isPrivate;
    private LocalDateTime createdAt;
    // Danh sách tối đa 3 link ảnh để làm ảnh bìa cho Bảng
    private List<String> coverImages;
    // Thêm thông tin người sở hữu bảng
    private String authorName;
    private String authorAvatar;
    private LocalDateTime lastSavedAt;
    private String inviteToken;
    // Cho biết người đang đăng nhập có quyền gì trong bảng này
    private String currentUserRole;
}
