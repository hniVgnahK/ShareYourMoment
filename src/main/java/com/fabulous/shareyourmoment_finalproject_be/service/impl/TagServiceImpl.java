package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.entity.Tag;
import com.fabulous.shareyourmoment_finalproject_be.repository.TagRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.TagService;
import lombok.RequiredArgsConstructor;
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
}
