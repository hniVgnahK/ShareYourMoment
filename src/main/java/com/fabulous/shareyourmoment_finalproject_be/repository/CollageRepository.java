package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Collage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CollageRepository extends JpaRepository<Collage, Long> {
    // Lấy danh sách bản nháp của một User
    List<Collage> findByUserIdAndStatusOrderByUpdatedAtDesc(Long userId, String status);
    // Tìm một bản nháp cụ thể của User (để đảm bảo không sửa nhầm nháp của người khác)
    Optional<Collage> findByIdAndUserId(Long id, Long userId);
}
