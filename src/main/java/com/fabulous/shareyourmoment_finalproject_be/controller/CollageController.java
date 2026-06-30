package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.PublishCollageRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SaveDraftRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.CollageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/collages")
@RequiredArgsConstructor
public class CollageController {
    private final CollageService collageService;

    @PostMapping("/draft")
    public ResponseEntity<String> saveDraft(@RequestBody SaveDraftRequest request) {
        collageService.saveDraft(request);
        return ResponseEntity.ok("Đã lưu bản nháp thành công!");
    }

    @PostMapping("/publish")
    public ResponseEntity<PinResponse> publishCollage(@RequestBody PublishCollageRequest request) {
        // Trả về PinResponse giống hệt như API tạo Pin thông thường
        PinResponse response = collageService.publishCollage(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse> getDraftById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(collageService.getDraftById(id));
    }

    @GetMapping("/my-drafts")
    public ResponseEntity<java.util.List<com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse>> getMyDrafts() {
        return ResponseEntity.ok(collageService.getMyDrafts());
    }

    @GetMapping("/my-published")
    public ResponseEntity<List<CollageResponse>> getMyPublishedCollages() {
        return ResponseEntity.ok(collageService.getMyPublishedCollages());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteDraft(@PathVariable("id") Long id) {
        collageService.deleteDraft(id);
        return ResponseEntity.ok("Đã xóa bản nháp thành công!");
    }
}
