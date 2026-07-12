package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditPinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.PinService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pins")
@RequiredArgsConstructor
public class PinController {
    private final PinService pinService;

    @PostMapping
    public ResponseEntity<PinResponse> createPin(@Valid @RequestBody PinRequest request) {
        return new ResponseEntity<>(pinService.createPin(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<PageResponse<PinResponse>> getAllPins(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(pinService.getAllPins(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PinResponse> getPinById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(pinService.getPinById(id));
    }

    @GetMapping("/{id}/recommendations")
    public ResponseEntity<List<PinResponse>> getRecommendations(@PathVariable("id") Long id) {
        return ResponseEntity.ok(pinService.getRecommendedPins(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PinResponse> editPin(
            @PathVariable("id") Long id,
            @RequestBody EditPinRequest request) {
        return ResponseEntity.ok(pinService.editPin(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deletePin(@PathVariable("id") Long id) {
        pinService.deletePin(id);
        return ResponseEntity.ok("Đã xóa ảnh thành công khỏi hệ thống");
    }

    // Lấy danh sách ảnh trên trang Profile của một người
    @GetMapping("/user/{userId}")
    public ResponseEntity<PageResponse<PinResponse>> getUserProfilePins(
            @PathVariable("userId") Long userId,
            @RequestParam(value = "tab", defaultValue = "all") String tab,
            @RequestParam(value = "q", defaultValue = "") String keyword,
            @RequestParam(value = "sort", defaultValue = "newest") String sort,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {

        return ResponseEntity.ok(pinService.getUserProfilePins(userId, tab, keyword, sort, page, size));
    }

    // API Bảng tin cá nhân hóa (Yêu cầu Token đăng nhập)
    @GetMapping("/feed")
    public ResponseEntity<PageResponse<PinResponse>> getHomeFeed(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size) {

        return ResponseEntity.ok(pinService.getHomeFeed(page, size));
    }

    // Lấy danh sách ý tưởng chưa sắp xếp
    @GetMapping("/user/{userId}/unorganized")
    public ResponseEntity<PageResponse<PinResponse>> getUnorganizedPins(
            @PathVariable("userId") Long userId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(pinService.getUnorganizedPins(userId, page, size));
    }
}
