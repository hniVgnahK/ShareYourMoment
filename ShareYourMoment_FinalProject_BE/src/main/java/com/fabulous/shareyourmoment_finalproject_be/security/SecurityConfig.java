package com.fabulous.shareyourmoment_finalproject_be.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {
    private final JwtAuthenticationFilter jwtAuthFilter;
    private final AuthenticationProvider authenticationProvider;
    private final CustomOAuth2UserService customOAuth2UserService;
    private final OAuth2SuccessHandler oAuth2SuccessHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable) // Tắt CSRF vì chúng ta dùng JWT
                .authorizeHttpRequests(auth -> auth
                        // Cho phép tất cả các phương thức (GET, POST,...) gọi vào auth công khai
                        .requestMatchers("/api/auth/**").permitAll()

                        // Cho phép xem tài liệu API công khai
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()

                        // Hiện feed cơ bản và cho phép xem chi tiết ảnh cho tất cả mọi người
                        .requestMatchers(HttpMethod.GET, "/api/pins", "/api/pins/{id}").permitAll()

                        // Hiện dề xuất cho guest
                        .requestMatchers(HttpMethod.GET, "/api/pins/{id}/recommendations").permitAll()

                        // Cho phép gues xem profile người khác
                        .requestMatchers(HttpMethod.GET, "/api/users/{id}").permitAll()

                        // Hiện bình luận cho guest
                        .requestMatchers(HttpMethod.GET, "/api/comments/pin/{pinId}").permitAll()

                        // Hiện vote cho guess
                        .requestMatchers(HttpMethod.GET, "/api/votes/pin/{pinId}").permitAll()

                        // Cho phép guess tìm kiếm
                        .requestMatchers(HttpMethod.GET, "/api/search/**").permitAll()

                        // Cho phép guess xem profile ngời dùng khác (chỉ được xem)
                        .requestMatchers(HttpMethod.GET, "/api/pins/user/{userId}").permitAll()

                        // Chỉ mod và admin mới được truy cập report list
                        .requestMatchers("/api/reports/pending", "/api/reports/{id}/resolve").hasAnyRole("MOD", "ADMIN")

                        // Chỉ admin được truy cập
                        .requestMatchers("/api/admin/**").hasAnyRole("ADMIN")
                        .requestMatchers("/api/tags/admin/**").hasAnyRole("ADMIN")

                        // Mở cổng kết nối cho web socket (Handshake ban đầu)
                        .requestMatchers("/ws/**").permitAll()

                        // Mở cổng cho api track lượng truy cập
                        .requestMatchers("/api/tracking/**").permitAll()

                        // Các request còn lại bắt buộc phải có Token
                        .anyRequest().authenticated()
                )
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS) // Tắt Session, chuyển sang Stateless
                )
                .authenticationProvider(authenticationProvider) // Nạp hàm xác thực vào
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class) // Đặt trạm gác JWT lên đầu tiên
                .oauth2Login(oauth2 -> oauth2
                        .userInfoEndpoint(userInfo -> userInfo.userService(customOAuth2UserService))
                        .successHandler(oAuth2SuccessHandler)
                );

        return http.build();
    }
}
