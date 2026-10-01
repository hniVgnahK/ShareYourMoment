package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.entity.Tag;
import com.fabulous.shareyourmoment_finalproject_be.repository.TagRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.TagService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TagServiceImpl implements TagService {
    private final TagRepository tagRepository;
    private final com.fabulous.shareyourmoment_finalproject_be.repository.PinTagRepository pinTagRepository;

    @Override
    @Transactional(readOnly = true)
    public List<String> suggestTags(String keyword) {
        // Người dùng chưa gõ gì thì trả về mảng rỗng
        if(keyword ==  null || keyword.trim().isEmpty()) {
            return List.of();
        }

        // Đề xuất tối đa 10 tags
        Pageable topTen = PageRequest.of(0, 10);

        // Truy vấn db và chuển đổi danh sách từ Entity Tag sang String
        return tagRepository.findByNameContainingIgnoreCase(keyword.trim(), topTen)
                .stream()
                .map(Tag::getName) // Chỉ lấy tên của Tag trả về cho Frontend
                .collect(Collectors.toList());
    }

    @Override
    public List<String> getTrendingTags() {
        // Lấy top 5 tag được dùng nhiều nhất
        return tagRepository.findTrendingTags(PageRequest.of(0, 5));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TagRepository.TagAdminDTO> getAdminTags(String keyword, int page, int size) {
        return tagRepository.findAllTagsWithUsageCount(keyword, PageRequest.of(page, size));
    }

    @Override
    @Transactional
    public Tag createTag(String name) {
        String standardizedName = name.trim().toLowerCase();
        if (tagRepository.findByName(standardizedName).isPresent()) {
            throw new RuntimeException("Thẻ này đã tồn tại trong hệ thống!");
        }
        return tagRepository.save(Tag.builder().name(standardizedName).build());
    }

    @Override
    @Transactional
    public Tag updateTag(Long id, String name) {
        Tag tag = tagRepository.findById(id).orElseThrow(() -> new RuntimeException("Không tìm thấy thẻ!"));
        String newName = name.trim().toLowerCase();

        if (!tag.getName().equals(newName) && tagRepository.findByName(newName).isPresent()) {
            throw new RuntimeException("Tên thẻ mới đã bị trùng với một thẻ khác!");
        }
        tag.setName(newName);
        return tagRepository.save(tag);
    }

    @Override
    @Transactional
    public void deleteTag(Long id) {
        Tag tag = tagRepository.findById(id).orElseThrow(() -> new RuntimeException("Không tìm thấy thẻ!"));
        pinTagRepository.deleteByTagId(id); // Xóa liên kết trong pin_tags trước
        tagRepository.delete(tag); // Sau đó mới xóa thẻ
    }
}
