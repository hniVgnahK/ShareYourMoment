package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TagRepository extends JpaRepository<Tag, Integer> {
    Optional<Tag> findByName(String name);
    // Hàm tìm kiếm Tag có chứa từ khóa
    // Pageable giúp giới hạn số lượng kết quả lấy từ Database
    List<Tag> findByNameContainingIgnoreCase(String keyword, Pageable pageable);

    @Query("SELECT t.name FROM Tag t JOIN PinTag pt ON t.id = pt.tag.id GROUP BY t.id, t.name ORDER BY COUNT(pt.id) DESC")
    List<String> findTrendingTags(Pageable pageable);
}
