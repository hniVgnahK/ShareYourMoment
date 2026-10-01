package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.GlobalSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.service.SearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {
    private final SearchService searchService;

    // Quick Search (Cho Dropdown)
    @GetMapping("/quick")
    public ResponseEntity<GlobalSearchResponse> quickSearch(@RequestParam("q") String keyword) {
        return ResponseEntity.ok(searchService.quickSearch(keyword));
    }

    // Full Search - Tab Ảnh
    @GetMapping("/pins")
    public ResponseEntity<PageResponse<PinResponse>> searchPins(
            @RequestParam("q") String keyword,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(searchService.searchPins(keyword, page, size));
    }

    // Full Search - Tab Mọi người
    @GetMapping("/users")
    public ResponseEntity<PageResponse<UserSearchResponse>> searchUsers(
            @RequestParam("q") String keyword,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(searchService.searchUsers(keyword, page, size));
    }
}
