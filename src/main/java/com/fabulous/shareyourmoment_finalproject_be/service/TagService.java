package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.entity.Tag;
import com.fabulous.shareyourmoment_finalproject_be.repository.TagRepository;
import org.springframework.data.domain.Page;

import java.util.List;

public interface TagService {
    List<String> suggestTags(String keyword);
    List<String> getTrendingTags();
    Page<TagRepository.TagAdminDTO> getAdminTags(String keyword, int page, int size);
    Tag createTag(String name);
    Tag updateTag(Long id, String name);
    void deleteTag(Long id);
}
