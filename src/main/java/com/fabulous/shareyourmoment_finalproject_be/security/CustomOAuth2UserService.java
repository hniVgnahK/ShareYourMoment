package com.fabulous.shareyourmoment_finalproject_be.security;

import com.fabulous.shareyourmoment_finalproject_be.entity.Board;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.BoardRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomOAuth2UserService extends DefaultOAuth2UserService {
    private final UserRepository userRepository;
    private final BoardRepository boardRepository;

    @Override
    public OAuth2User loadUser(OAuth2UserRequest userRequest) throws OAuth2AuthenticationException {
        // Spring Security gọi lên Google để lấy thông tin User
        OAuth2User oAuth2User = super.loadUser(userRequest);

        // Bóc tách thông tin từ Google
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");
        String avatarUrl = oAuth2User.getAttribute("picture");

        // Kiểm tra xem user này đã tồn tại trong DB của ta chưa
        Optional<User> userOptional = userRepository.findByEmail(email);

        if (userOptional.isEmpty()) {
            // NẾU CHƯA: Tạo tài khoản mới tự động
            User newUser = User.builder()
                    .email(email)
                    .username(name.replace(" ", "").toLowerCase() + System.currentTimeMillis() % 1000) // Tạo username ngẫu nhiên (ví dụ: fabulousdev123)
                    .password("")
                    .avatarUrl(avatarUrl)
                    .role("USER")
                    .status("ACTIVE")
                    .build();

            // Lưu User và nhận lại đối tượng đã có ID
            User savedUser = userRepository.save(newUser);

            // Tự động tạo bảng "Hồ sơ" mặc định cho tài khoản Google mới
            Board defaultBoard = Board.builder()
                    .name("Hồ sơ")
                    .description("Bảng lưu trữ mặc định")
                    .isPrivate(false)
                    .user(savedUser)
                    .build();
            boardRepository.save(defaultBoard);
        } else {
            // NẾU ĐÃ CÓ (Tuỳ chọn): Cập nhật avatar mới nhất từ Google
            User existingUser = userOptional.get();
            existingUser.setAvatarUrl(avatarUrl);
            userRepository.save(existingUser);
        }

        return oAuth2User;
    }
}
