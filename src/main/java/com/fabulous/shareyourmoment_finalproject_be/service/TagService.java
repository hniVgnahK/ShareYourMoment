package com.fabulous.shareyourmoment_finalproject_be.service;

import java.util.List;

public interface TagService {
    List<String> suggestTags(String keyword);
    List<String> getTrendingTags();
}
