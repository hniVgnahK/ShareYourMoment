package com.fabulous.shareyourmoment_finalproject_be.security;

import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {
    private final JwtService jwtService;
    private final UserRepository userRepository;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException, ServletException {
        // Lấy thông tin User mà Google vừa trả về
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        String email = oAuth2User.getAttribute("email");

        // Lấy đối tượng User thật trong Database của chúng ta
        User user = userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("Không tìm thấy user"));

        // Chế tạo vé thông hành JWT
        String token = jwtService.generateToken(user);

        // CHUYỂN HƯỚNG VỀ FRONTEND (REACTJS)
        // Note: Thay đổi URL này thành đường dẫn thật của trang ReactJS sau này
        String frontendRedirectUrl = "http://localhost:3000/oauth2/redirect?token=" + token;

        // Ra lệnh cho trình duyệt bay về trang ReactJS
        getRedirectStrategy().sendRedirect(request, response, frontendRedirectUrl);
    }
}
