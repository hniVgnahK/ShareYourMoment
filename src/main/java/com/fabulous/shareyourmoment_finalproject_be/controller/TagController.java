package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.service.TagService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tags")
@RequiredArgsConstructor
public class TagController {
    private final TagService tagService;

    //  Gợi ý tag cho người dùng
    @GetMapping("/suggest")
    public ResponseEntity<List<String>> suggestTags(@RequestParam("q") String keyword) {
        return ResponseEntity.ok(tagService.suggestTags(keyword));
    }

    @GetMapping("/trending")
    public ResponseEntity<List<String>> getTrendingTags() {
        return ResponseEntity.ok(tagService.getTrendingTags());
    }
}
