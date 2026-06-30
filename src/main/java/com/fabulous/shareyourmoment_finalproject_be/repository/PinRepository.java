package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PinRepository extends JpaRepository<Pin, Long> {
    List<Pin> findByUserId(Long  userId);
    Page<Pin> findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
            String titleKeyword,
            String descriptionKeyword,
            Pageable pageable
    );
    // Thay thế hàm findAll cũ thành hàm chỉ lấy các ảnh CHƯA BỊ XÓA
    Page<Pin> findAllByIsDeletedFalseOrderByIdDesc(Pageable pageable);
    List<Pin> findAllByOrderByCreatedAtDesc();

    // Tương tự, khi tìm 1 ảnh cụ thể, cũng chỉ tìm ảnh chưa bị xóa
    Optional<Pin> findByIdAndIsDeletedFalse(Long id);

    // Cập nhật câu Query Thuật toán Đề xuất (Recommendation) hôm trước:
    // Thêm điều kiện pt.pin.isDeleted = false để không đề xuất ảnh đã xóa!
    @Query("SELECT pt.pin FROM PinTag pt " +
            "WHERE pt.pin.id != :pinId " +
            "AND pt.pin.isDeleted = false " +
            "AND pt.tag.id IN " +
            "(SELECT subPt.tag.id FROM PinTag subPt WHERE subPt.pin.id = :pinId) " +
            "GROUP BY pt.pin " +
            "ORDER BY COUNT(pt.tag.id) DESC, SUM(pt.confidenceScore) DESC")
    List<Pin> findRecommendedPins(@Param("pinId") Long pinId, Pageable pageable);

    @Query("SELECT DISTINCT p FROM Pin p LEFT JOIN PinTag pt ON p.id = pt.pin.id " +
            "WHERE p.isDeleted = false AND " +
            "(LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            " LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            " LOWER(pt.tag.name) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    Page<Pin> searchPinsGlobal(@Param("keyword") String keyword, Pageable pageable);

    // Lấy ảnh người dùng tạo
    @Query("SELECT p FROM Pin p WHERE p.user.id = :userId AND p.isDeleted = false ORDER BY p.createdAt DESC")
    Page<Pin> findCreatedPinsByUserId(@Param("userId") Long userId, Pageable pageable);

    // Lấy ảnh người dùng lưu lại (trong bảng của họ hoặc các bảng họ tham gia cộng tác với quyền editor)
    @Query("SELECT p FROM Pin p WHERE p.isDeleted = false AND p.user.id != :userId AND EXISTS " +
            "(SELECT bp FROM BoardPin bp WHERE bp.pin = p AND (bp.board.user.id = :userId OR EXISTS " +
            "(SELECT 1 FROM BoardCollaborator bc WHERE bc.board = bp.board AND bc.user.id = :userId AND bc.status = 'ACCEPTED')))")
    Page<Pin> findSavedPinsFromOthers(@Param("userId") Long userId, Pageable pageable);

    // Lấy TẤT CẢ ảnh liên quan đến User này, tự động loại bỏ trùng lặp bằng DISTINCT
    @Query("SELECT DISTINCT p FROM Pin p WHERE p.isDeleted = false AND " +
            "(p.user.id = :userId OR " +
            "EXISTS (SELECT bp FROM BoardPin bp WHERE bp.pin = p AND (bp.board.user.id = :userId OR EXISTS " +
            "(SELECT 1 FROM BoardCollaborator bc WHERE bc.board = bp.board AND bc.user.id = :userId AND bc.status = 'ACCEPTED')))) " +
            "ORDER BY p.id DESC")
    Page<Pin> findAllProfilePins(@Param("userId") Long userId, Pageable pageable);

    @Modifying
    @Query("UPDATE Pin p SET p.isDeleted = true WHERE p.user.id = :userId")
    void softDeleteAllByUserId(@Param("userId") Long userId);

    long countByIsDeletedFalse();

    // Lấy danh sách ảnh từ những người mà User đang theo dõi
    @Query("SELECT p FROM Pin p WHERE p.isDeleted = false AND p.user.id IN " +
            "(SELECT uf.following.id FROM UserFollow uf WHERE uf.follower.id = :userId) " +
            "ORDER BY p.createdAt DESC")
    Page<Pin> findPinsFromFollowing(@Param("userId") Long userId, Pageable pageable);

    // Lấy danh sách ảnh Toàn cầu (Khám phá) nhưng LOẠI TRỪ ảnh của bản thân và người đã theo dõi
    @Query("SELECT p FROM Pin p WHERE p.isDeleted = false AND p.user.id != :userId AND p.user.id NOT IN " +
            "(SELECT uf.following.id FROM UserFollow uf WHERE uf.follower.id = :userId) " +
            "ORDER BY p.createdAt DESC")
    Page<Pin> findGlobalPinsForFeed(@Param("userId") Long userId, Pageable pageable);

    // Đếm số bài đăng của một người dùng (không tính các bài đã bị xóa mềm)
    long countByUserIdAndIsDeletedFalse(Long userId);

    // Lấy các ảnh do user tạo nhưng CHƯA ĐƯỢC LƯU vào bất kỳ bảng nào của user đó
    @Query("SELECT p FROM Pin p WHERE p.user.id = :userId AND p.isDeleted = false AND NOT EXISTS " +
            "(SELECT 1 FROM BoardPin bp WHERE bp.pin = p AND bp.board.user.id = :userId) " +
            "ORDER BY p.createdAt DESC")
    Page<Pin> findUnorganizedPinsByUserId(@Param("userId") Long userId, Pageable pageable);
}
