package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PublishCollageRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SaveDraftRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SavePinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Collage;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.CollageRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.BoardService;
import com.fabulous.shareyourmoment_finalproject_be.service.CollageService;
import com.fabulous.shareyourmoment_finalproject_be.service.FileService;
import com.fabulous.shareyourmoment_finalproject_be.service.PinService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CollageServiceImpl implements CollageService {
    private final CollageRepository collageRepository;
    private final UserRepository userRepository;

    // Inject các Service cũ để tái sử dụng sức mạnh
    private final FileService fileService;
    private final PinService pinService;
    private final BoardService boardService;

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    @Transactional
    public Collage saveDraft(SaveDraftRequest request) {
        User currentUser = getCurrentUser();
        String previewUrl = null;

        try {
            // Upload Base64 lên Cloudinary để lấy link preview
            if (request.getImageBase64() != null && !request.getImageBase64().isEmpty()) {
                previewUrl = fileService.uploadBase64Image(request.getImageBase64());
            }
        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi tải ảnh nháp lên Cloudinary", e);
        }

        Collage collage;
        if (request.getCollageId() != null) {
            // Cập nhật nháp cũ
            collage = collageRepository.findByIdAndUserId(request.getCollageId(), currentUser.getId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy bản nháp"));
            collage.setCanvasData(request.getCanvasData());
            if (previewUrl != null) collage.setPreviewImageUrl(previewUrl);
        } else {
            // Tạo nháp mới
            collage = Collage.builder()
                    .user(currentUser)
                    .canvasData(request.getCanvasData())
                    .previewImageUrl(previewUrl)
                    .status("DRAFT")
                    .build();
        }

        return collageRepository.save(collage);
    }

    @Override
    @Transactional
    public PinResponse publishCollage(PublishCollageRequest request) {
        User currentUser = getCurrentUser();

        // Bước 1: Upload ảnh Base64 của Canvas lên Cloudinary
        String imageUrl;
        try {
            imageUrl = fileService.uploadBase64Image(request.getImageBase64());
        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi tải ảnh xuất bản lên hệ thống", e);
        }

        // Bước 2: Tạo Pin (Tái sử dụng PinService -> Tự động có AI Check và Auto Tagging)
        PinRequest pinRequest = new PinRequest();
        pinRequest.setImageUrl(imageUrl);
        pinRequest.setTitle(request.getTitle());
        pinRequest.setDescription(request.getDescription());
        pinRequest.setUserTags(request.getUserTags());

        PinResponse newPin = pinService.createPin(pinRequest);

        // Bước 3: Lưu Pin vào Bảng (Tái sử dụng BoardService -> Tự động có phân quyền bảo mật)
        SavePinRequest savePinReq = new SavePinRequest();
        savePinReq.setBoardId(request.getBoardId());
        savePinReq.setPinId(newPin.getId());
        boardService.savePinToBoard(savePinReq);

        // Bước 4: Lưu/Cập nhật Collage thành trạng thái ĐÃ XUẤT BẢN
        Collage collage;
        if (request.getCollageId() != null) {
            collage = collageRepository.findByIdAndUserId(request.getCollageId(), currentUser.getId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy bản nháp"));
        } else {
            collage = new Collage();
            collage.setUser(currentUser);
        }

        collage.setCanvasData(request.getCanvasData());
        collage.setPreviewImageUrl(imageUrl);
        collage.setStatus("PUBLISHED");
        collage.setPublishedPinId(newPin.getId());
        collageRepository.save(collage);

        return newPin;
    }

    @Override
    @Transactional(readOnly = true)
    public CollageResponse getDraftById(Long id) {
        User currentUser = getCurrentUser();
        Collage collage = collageRepository.findByIdAndUserId(id, currentUser.getId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bản nháp"));

        return com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse.builder()
                .id(collage.getId())
                .canvasData(collage.getCanvasData())
                .previewImageUrl(collage.getPreviewImageUrl())
                .status(collage.getStatus())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CollageResponse> getMyDrafts() {
        User currentUser = getCurrentUser();

        // Gọi hàm repository đã tạo ở bước trước để lấy các Collage có trạng thái DRAFT
        java.util.List<Collage> drafts = collageRepository
                .findByUserIdAndStatusOrderByUpdatedAtDesc(currentUser.getId(), "DRAFT");

        return drafts.stream()
                .map(collage -> com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse.builder()
                        .id(collage.getId())
                        .canvasData(collage.getCanvasData())
                        .previewImageUrl(collage.getPreviewImageUrl())
                        .status(collage.getStatus())
                        .publishedPinId(collage.getPublishedPinId()) // MỚI: Truyền ID của Pin xuống
                        .build())
                .collect(java.util.stream.Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CollageResponse> getMyPublishedCollages() {
        User currentUser = getCurrentUser();

        // Tìm các bản nháp đã được chuyển trạng thái thành PUBLISHED
        java.util.List<Collage> published = collageRepository
                .findByUserIdAndStatusOrderByUpdatedAtDesc(currentUser.getId(), "PUBLISHED");

        return published.stream()
                .map(collage -> com.fabulous.shareyourmoment_finalproject_be.dto.response.CollageResponse.builder()
                        .id(collage.getId())
                        .canvasData(collage.getCanvasData())
                        .previewImageUrl(collage.getPreviewImageUrl())
                        .status(collage.getStatus())
                        .publishedPinId(collage.getPublishedPinId()) // MỚI: Truyền ID của Pin xuống
                        .build())
                .collect(java.util.stream.Collectors.toList());
    }

    @Override
    @Transactional
    public void deleteDraft(Long id) {
        User currentUser = getCurrentUser();

        // Tìm bản nháp, đảm bảo nó là của người dùng hiện tại để tránh việc xóa trộm
        Collage collage = collageRepository.findByIdAndUserId(id, currentUser.getId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bản nháp hoặc bạn không có quyền xóa"));

        // Tiến hành xóa khỏi CSDL
        collageRepository.delete(collage);
    }
}
