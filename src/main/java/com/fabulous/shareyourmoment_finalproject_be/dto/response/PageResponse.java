package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PageResponse<T> {
    private List<T> content;        // Danh sách dữ liệu của trang hiện tại
    private int pageNumber;         // Trang hiện tại (bắt đầu từ 0)
    private int pageSize;           // Số lượng phần tử trên 1 trang
    private long totalElements;     // Tổng số phần tử trong toàn bộ Database
    private int totalPages;         // Tổng số trang
    private boolean isLast;         // Cờ kiểm tra xem đây có phải trang cuối cùng không
}
