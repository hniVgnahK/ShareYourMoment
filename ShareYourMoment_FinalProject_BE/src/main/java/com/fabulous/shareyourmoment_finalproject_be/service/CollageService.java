package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.PublishCollageRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SaveDraftRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Collage;

import java.util.List;

public interface CollageService {
    Collage saveDraft(SaveDraftRequest request);
    PinResponse publishCollage(PublishCollageRequest request);
    CollageResponse getDraftById(Long id);
    List<CollageResponse> getMyDrafts();
    List<CollageResponse> getMyPublishedCollages();
    void deleteDraft(Long id);
}
