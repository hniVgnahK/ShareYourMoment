package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.VisionAnalysisResult;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditPinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.*;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinTagRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.TagRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.PinService;
import com.fabulous.shareyourmoment_finalproject_be.service.VisionAIService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PinServiceImpl implements PinService {
    private final PinRepository pinRepository;
    private final UserRepository userRepository;
    private final PinTagRepository pinTagRepository;
    private final TagRepository tagRepository;
    private final VisionAIService visionAIService;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public PinResponse createPin(PinRequest request) {
        User currentUser = getCurrentUser();
        // Gọi AI phân tích hình ảnh
        VisionAnalysisResult aiResult = visionAIService.analyzeImage(request.getImageUrl());
        // Kiểm duyệt nội dung
        if(!aiResult.isSafe()){
            // Ném lỗi và không lưu ảnh vào db
            throw new RuntimeException("Từ chối đăng tải: Bức ảnh vi phạm tiêu chuẩn cộng đồng (chứa nội dung nhạy cảm hoặc bạo lực).");
        }
        Pin pin = Pin.builder()
                .imageUrl(request.getImageUrl())
                .title(request.getTitle())
                .description(request.getDescription())
                .user(currentUser)
                .build();
        Pin savedPin = pinRepository.save(pin);

        // Lấy danh sách tag từ AI[cite: 3]
        Map<String, Float> finalTags = new java.util.HashMap<>(aiResult.getTags());

        // Thêm User Tags (nếu có) với điểm tin cậy tuyệt đối là 1.0f (100%)
        if (request.getUserTags() != null && !request.getUserTags().isEmpty()) {
            for (String userTag : request.getUserTags()) {
                // Chuẩn hóa chuỗi (in thường, xóa khoảng trắng thừa) để tránh trùng lặp
                String standardizedTag = userTag.trim().toLowerCase();
                if (!standardizedTag.isEmpty()) {
                    // Nếu thẻ đã tồn tại do AI tìm ra, nó sẽ bị ghi đè với điểm 1.0f
                    finalTags.put(standardizedTag, 1.0f);
                }
            }
        }

        // Tự động gán thẻ cho ảnh (Auto tagging)
        for (Map.Entry<String, Float> entry : finalTags.entrySet()) {
            String tagName = entry.getKey();
            Float confidenceScore = entry.getValue();
            // Tìm Tag trong DB, nếu chưa có thì tạo mới
            Tag tag = tagRepository.findByName(tagName)
                    .orElseGet(() -> tagRepository.save(Tag.builder().name(tagName).build()));
            // Tạo liên kết PinTag
            PinTagId pinTagId = new PinTagId(savedPin.getId(), tag.getId());
            PinTag pinTag = PinTag.builder()
                    .id(pinTagId)
                    .pin(savedPin)
                    .tag(tag)
                    .confidenceScore(confidenceScore)
                    .build();
            pinTagRepository.save(pinTag);
        }
        return mapToResponse(savedPin);
    }

    @Override
    public PageResponse<PinResponse> getAllPins(int page, int size) {
        // Tạo đối tượng cấu hình phân trang
        Pageable pageable = PageRequest.of(page, size);

        // Lấy dữ liệu từ DB (Chỉ lấy đủ số lượng của trang đó)
        Page<Pin> pinPage = pinRepository.findAllByIsDeletedFalseOrderByIdDesc(pageable);

        // Chuyển đổi từ Entity sang DTO
        List<PinResponse> content = pinPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        // Đóng gói vào PageResponse chuẩn
        return com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse.<PinResponse>builder()
                .content(content)
                .pageNumber(pinPage.getNumber())
                .pageSize(pinPage.getSize())
                .totalElements(pinPage.getTotalElements())
                .totalPages(pinPage.getTotalPages())
                .isLast(pinPage.isLast())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PinResponse getPinById(Long id) {
        // Tìm ảnh theo ID và đảm bảo ảnh chưa bị xóa mềm
        Pin pin = pinRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài viết hoặc bài viết đã bị xóa"));

        // Dùng hàm mapToResponse có sẵn để chuyển Entity sang DTO
        return mapToResponse(pin);
    }

    @Override
    public List<PinResponse> getRecommendedPins(Long pinId) {
        // Kiểm tra xem ảnh gốc có tồn tại không
        pinRepository.findById(pinId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bức ảnh này"));

        // Lấy Top 10 ảnh liên quan nhất (phân trang trang 0, kích thước 10)
        Pageable topTen = PageRequest.of(0, 10);

        List<Pin> recommendedPins = pinRepository.findRecommendedPins(pinId, topTen);

        // Chuyển đổi thành DTO trả về cho Frontend
        return recommendedPins.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public PinResponse editPin(Long pinId, EditPinRequest request) {
        User currentUser = getCurrentUser();

        // Chỉ tìm ảnh chưa bị xóa
        Pin pin = pinRepository.findByIdAndIsDeletedFalse(pinId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ảnh hoặc ảnh đã bị xóa"));

        // Kiểm tra quyền sở hữu
        if (!pin.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền chỉnh sửa ảnh của người khác");
        }

        // Cập nhật thông tin
        pin.setTitle(request.getTitle());
        pin.setDescription(request.getDescription());

        Pin updatedPin = pinRepository.save(pin);
        return mapToResponse(updatedPin);
    }

    @Override
    @Transactional
    public void deletePin(Long pinId) {
        User currentUser = getCurrentUser();

        Pin pin = pinRepository.findByIdAndIsDeletedFalse(pinId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ảnh hoặc ảnh đã bị xóa từ trước"));

        // Kiểm tra quyền sở hữu
        if (!pin.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền xóa ảnh của người khác");
        }

        // Kích hoạt Xóa mềm
        pin.setDeleted(true);
        pinRepository.save(pin);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<PinResponse> getUserProfilePins(Long userId, String tab, String keyword, String sort, int page, int size) {
        Sort sortObj;
        if ("a_z".equalsIgnoreCase(sort)) {
            sortObj = Sort.by("title").ascending();
        } else if ("z_a".equalsIgnoreCase(sort)) {
            sortObj = Sort.by("title").descending();
        } else {
            sortObj = Sort.by("id").descending(); // Mặc định: Mới nhất
        }
        // Khởi tạo đối tượng phân trang
        Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
        Page<Pin> pinPage;

        // Gọi Query tương ứng
        switch (tab.toLowerCase()) {
            case "created":
                pinPage = pinRepository.findCreatedPinsByUserId(userId, keyword, pageable);
                break;
            case "saved":
                pinPage = pinRepository.findSavedPinsFromOthers(userId, keyword, pageable);
                break;
            case "all":
            default:
                pinPage = pinRepository.findAllProfilePins(userId, keyword, pageable);
                break;
        }

        // Chuyển đổi danh sách thực thể (Entity) sang định dạng phản hồi (DTO)
        List<PinResponse> content = pinPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(java.util.stream.Collectors.toList());

        // Đóng gói vào đối tượng PageResponse chuẩn
        return PageResponse.<PinResponse>builder()
                .content(content)
                .pageNumber(pinPage.getNumber())
                .pageSize(pinPage.getSize())
                .totalElements(pinPage.getTotalElements())
                .totalPages(pinPage.getTotalPages())
                .isLast(pinPage.isLast())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<PinResponse> getHomeFeed(int page, int size) {
        User currentUser = getCurrentUser(); //

        // Tính toán Tỷ lệ (60% Following, 40% Global)
        int followingSize = (int) Math.ceil(size * 0.6);
        int globalSize = size - followingSize;

        // Kéo dữ liệu từ 2 luồng riêng biệt
        Pageable followingPageable = PageRequest.of(page, followingSize); //
        Page<Pin> followingPins = pinRepository.findPinsFromFollowing(currentUser.getId(), followingPageable);

        Pageable globalPageable = PageRequest.of(page, globalSize);
        Page<Pin> globalPins = pinRepository.findGlobalPinsForFeed(currentUser.getId(), globalPageable);

        // Gom chung và xáo trộn (Shuffle) để bảng tin sinh động
        List<Pin> feedPins = new ArrayList<>();
        feedPins.addAll(followingPins.getContent());
        feedPins.addAll(globalPins.getContent());
        Collections.shuffle(feedPins); // Xáo trộn ngẫu nhiên thứ tự bài viết

        // Chuyển sang DTO
        List<PinResponse> content = feedPins.stream()
                .map(this::mapToResponse) // Dùng lại hàm map đã có sẵn
                .collect(Collectors.toList());

        // Tính toán phân trang tổng hợp
        long totalElements = followingPins.getTotalElements() + globalPins.getTotalElements();
        boolean isLast = followingPins.isLast() && globalPins.isLast();
        int totalPages = Math.max(followingPins.getTotalPages(), globalPins.getTotalPages());

        return PageResponse.<PinResponse>builder() //
                .content(content)
                .pageNumber(page)
                .pageSize(size)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .isLast(isLast)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<PinResponse> getUnorganizedPins(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Pin> pinPage = pinRepository.findUnorganizedPinsByUserId(userId, pageable);

        List<PinResponse> content = pinPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return PageResponse.<PinResponse>builder()
                .content(content).pageNumber(pinPage.getNumber())
                .pageSize(pinPage.getSize()).totalElements(pinPage.getTotalElements())
                .totalPages(pinPage.getTotalPages()).isLast(pinPage.isLast()).build();
    }

    // Hàm chuyển đổi Entity -> DTO
    private PinResponse mapToResponse(Pin pin) {
        // Dùng pinTagRepository để lấy danh sách tên các thẻ của bức ảnh này
        List<String> tags = pinTagRepository.findTagNamesByPinId(pin.getId());

        return PinResponse.builder()
                .id(pin.getId())
                .imageUrl(pin.getImageUrl())
                .title(pin.getTitle())
                .description(pin.getDescription())
                .authorId(pin.getUser().getId())
                .authorName(pin.getUser().getActualUsername())
                .authorAvatar(pin.getUser().getAvatarUrl())
                .tags(tags)
                .build();
    }
}
