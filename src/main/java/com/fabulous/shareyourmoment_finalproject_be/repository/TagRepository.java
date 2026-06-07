package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TagRepository extends JpaRepository<Tag, Integer> {
    Optional<Tag> findByName(String name);
    // Hàm tìm kiếm Tag có chứa từ khóa
    // Pageable giúp giới hạn số lượng kết quả lấy từ Database
    List<Tag> findByNameContainingIgnoreCase(String keyword, Pageable pageable);
}
