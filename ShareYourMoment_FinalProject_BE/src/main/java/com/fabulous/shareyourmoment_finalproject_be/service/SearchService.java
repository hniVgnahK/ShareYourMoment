package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.GlobalSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import org.springframework.data.repository.query.Param;

public interface SearchService {
    // Tìm kiếm nhanh (Dành cho Dropdown gõ phím)
    GlobalSearchResponse quickSearch(String keyword);

    // Tìm kiếm chi tiết Ảnh (Có phân trang)
    PageResponse<PinResponse> searchPins(String keyword, int page, int size);

    // Tìm kiếm chi tiết Người dùng (Có phân trang)
    PageResponse<UserSearchResponse> searchUsers(String keyword, int page, int size);
}
