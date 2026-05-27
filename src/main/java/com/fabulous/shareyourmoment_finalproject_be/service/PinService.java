package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditPinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;

import java.util.List;

public interface PinService {
    PinResponse createPin(PinRequest request);
    List<PinResponse> getAllPins();
    List<PinResponse> getRecommendedPins(Long pinId);
    PinResponse editPin(Long pinId, EditPinRequest request);
    void deletePin(Long pinId);
}
