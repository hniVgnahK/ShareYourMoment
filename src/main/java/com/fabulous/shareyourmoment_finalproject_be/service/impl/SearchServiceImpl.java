package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.GlobalSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PageResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.UserSearchResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Pin;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.SearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SearchServiceImpl implements SearchService {
    private final UserRepository userRepository;
    private final PinRepository pinRepository;

    // QUICK SEARCH (TOP 5 KẾT QUẢ)
    @Override
    public GlobalSearchResponse quickSearch(String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return GlobalSearchResponse.builder().users(List.of()).pins(List.of()).build();
        }

        // Ép Database chỉ lấy đúng 5 kết quả đầu tiên (Trang 0, Kích thước 5)
        Pageable topFive = PageRequest.of(0, 5);

        Page<User> usersPage = userRepository.findByUsernameContainingIgnoreCaseAndStatusNot(keyword, "DELETED", topFive);
        Page<Pin> pinsPage = pinRepository.searchPinsGlobal(keyword, topFive);

        return GlobalSearchResponse.builder()
                .users(usersPage.getContent().stream().map(this::mapToUserResponse).collect(Collectors.toList()))
                .pins(pinsPage.getContent().stream().map(this::mapToPinResponse).collect(Collectors.toList()))
                .build();
    }

    // FULL SEARCH - TAB ẢNH (CUỘN VÔ HẠN)
    @Override
    public PageResponse<PinResponse> searchPins(String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Pin> pinPage = pinRepository.searchPinsGlobal(keyword, pageable);

        List<PinResponse> content = pinPage.getContent().stream()
                .map(this::mapToPinResponse)
                .collect(Collectors.toList());

        return PageResponse.<PinResponse>builder()
                .content(content)
                .pageNumber(pinPage.getNumber())
                .pageSize(pinPage.getSize())
                .totalElements(pinPage.getTotalElements())
                .totalPages(pinPage.getTotalPages())
                .isLast(pinPage.isLast())
                .build();
    }

    // FULL SEARCH - TAB MỌI NGƯỜI (CUỘN VÔ HẠN)
    @Override
    public PageResponse<UserSearchResponse> searchUsers(String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<User> userPage = userRepository.findByUsernameContainingIgnoreCaseAndStatusNot(keyword, "DELETED", pageable);

        List<UserSearchResponse> content = userPage.getContent().stream()
                .map(this::mapToUserResponse)
                .collect(Collectors.toList());

        return PageResponse.<UserSearchResponse>builder()
                .content(content)
                .pageNumber(userPage.getNumber())
                .pageSize(userPage.getSize())
                .totalElements(userPage.getTotalElements())
                .totalPages(userPage.getTotalPages())
                .isLast(userPage.isLast())
                .build();
    }

    private PinResponse mapToPinResponse(Pin pin) {
        return PinResponse.builder()
                .id(pin.getId())
                .imageUrl(pin.getImageUrl())
                .title(pin.getTitle())
                .description(pin.getDescription())
                .authorId(pin.getUser().getId())
                .authorName(pin.getUser().getActualUsername()) // Lấy Actual Username như đã sửa
                .authorAvatar(pin.getUser().getAvatarUrl())
                .build();
    }

    private UserSearchResponse mapToUserResponse(User user) {
        return UserSearchResponse.builder()
                .id(user.getId())
                .username(user.getActualUsername()) // Lấy Actual Username
                .avatarUrl(user.getAvatarUrl())
                .build();
    }
}
