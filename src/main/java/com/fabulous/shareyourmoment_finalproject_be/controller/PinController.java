package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditPinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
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
    public ResponseEntity<List<PinResponse>> getAllPins() {
        return ResponseEntity.ok(pinService.getAllPins());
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
}
