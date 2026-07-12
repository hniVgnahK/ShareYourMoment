package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditPinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;

import java.util.List;

public interface PinService {
    PinResponse createPin(PinRequest request);
    PageResponse<PinResponse> getAllPins(int page, int size);
    List<PinResponse> getRecommendedPins(Long pinId);
    PinResponse editPin(Long pinId, EditPinRequest request);
    void deletePin(Long pinId);
    PageResponse<PinResponse> getUserProfilePins(Long userId, String tab, String keyword, String sort, int page, int size);
    PageResponse<PinResponse> getHomeFeed(int page, int size);
    PinResponse getPinById(Long id);
    PageResponse<PinResponse> getUnorganizedPins(Long userId, int page, int size);
}
