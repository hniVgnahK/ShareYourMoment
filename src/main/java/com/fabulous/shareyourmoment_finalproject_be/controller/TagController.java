package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.service.TagService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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

    // ==========================================
    // API DÀNH CHO ADMIN
    // ==========================================
    @GetMapping("/admin")
    public ResponseEntity<org.springframework.data.domain.Page<com.fabulous.shareyourmoment_finalproject_be.repository.TagRepository.TagAdminDTO>> getAdminTags(
            @RequestParam(value = "q", required = false, defaultValue = "") String keyword,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(tagService.getAdminTags(keyword, page, size));
    }

    @PostMapping("/admin")
    public ResponseEntity<com.fabulous.shareyourmoment_finalproject_be.entity.Tag> createTag(@RequestParam("name") String name) {
        return ResponseEntity.ok(tagService.createTag(name));
    }

    @PutMapping("/admin/{id}")
    public ResponseEntity<com.fabulous.shareyourmoment_finalproject_be.entity.Tag> updateTag(@PathVariable("id") Long id, @RequestParam("name") String name) {
        return ResponseEntity.ok(tagService.updateTag(id, name));
    }

    @DeleteMapping("/admin/{id}")
    public ResponseEntity<String> deleteTag(@PathVariable("id") Long id) {
        tagService.deleteTag(id);
        return ResponseEntity.ok("Đã xóa thẻ thành công.");
    }
}
