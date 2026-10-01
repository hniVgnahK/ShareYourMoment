package com.fabulous.shareyourmoment_finalproject_be.dto.request;

import lombok.Data;

import java.util.List;

@Data
public class BulkSaveRequest {
    private Long boardId;
    private List<Long> pinIds;
}
