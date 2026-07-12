package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TagRepository extends JpaRepository<Tag, Long> {
    Optional<Tag> findByName(String name);
    // Hàm tìm kiếm Tag có chứa từ khóa
    // Pageable giúp giới hạn số lượng kết quả lấy từ Database
    List<Tag> findByNameContainingIgnoreCase(String keyword, Pageable pageable);

    @Query("SELECT t.name FROM Tag t JOIN PinTag pt ON t.id = pt.tag.id GROUP BY t.id, t.name ORDER BY COUNT(pt.id) DESC")
    List<String> findTrendingTags(Pageable pageable);

    // Interface Projection hứng dữ liệu cho Admin (Gồm ID, Tên, Số lượng bài viết dùng thẻ)
    interface TagAdminDTO {
        Long getId();
        String getName();
        Long getUsageCount();
    }

    // Query lấy danh sách Thẻ kèm theo số lần sử dụng (Có hỗ trợ tìm kiếm)
    @Query("SELECT t.id as id, t.name as name, COUNT(pt.id) as usageCount " +
            "FROM Tag t LEFT JOIN PinTag pt ON t.id = pt.tag.id " +
            "WHERE :keyword IS NULL OR :keyword = '' OR LOWER(t.name) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "GROUP BY t.id, t.name " +
            "ORDER BY COUNT(pt.id) DESC, t.id DESC")
    Page<TagAdminDTO> findAllTagsWithUsageCount(@Param("keyword") String keyword, Pageable pageable);
}
