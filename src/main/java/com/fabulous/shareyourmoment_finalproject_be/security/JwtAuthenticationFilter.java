package com.fabulous.shareyourmoment_finalproject_be.security;

import io.jsonwebtoken.ExpiredJwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final StringRedisTemplate redisTemplate;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        // Lấy header "Authorization" từ Request
        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        String userEmail = null;

        // Kiểm tra xem header có chứa Token chuẩn "Bearer " không
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response); // Không có thì cho đi tiếp (sẽ bị Spring Security chặn lại sau nếu API đó cấm Guest)
            return;
        }

        // Cắt bỏ chữ "Bearer " (7 ký tự) để lấy chuỗi Token thật
        jwt = authHeader.substring(7);

        // Kiểm tra danh sách đen Redis
        Boolean isBlacklisted = redisTemplate.hasKey("blacklist:" + jwt);
        if (Boolean.TRUE.equals(isBlacklisted)) {
            // Nếu Token nằm trong danh sách đen -> Hủy bỏ phiên và cho đi tiếp (sẽ bị văng lỗi 403 do chưa xác thực)
            filterChain.doFilter(request, response);
            return;
        }

        try{
            // Giải mã Token để lấy Email
            userEmail = jwtService.extractUsername(jwt);
        } catch (ExpiredJwtException e){
            // Token hết hạn -> Bỏ qua, không set context, xem như Guest
            System.out.println("JWT Token đã hết hạn: " + e.getMessage());
        } catch (Exception e) {
            // Token rác/bị chỉnh sửa -> Bỏ qua, xem như Guest
            System.out.println("JWT Token không hợp lệ: " + e.getMessage());
        }

        // Nếu có Email và người dùng chưa được xác thực trong Context hiện tại
        if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {

            // Tìm User trong Database (Chúng ta sẽ code phần này ở Giai đoạn 2)
            UserDetails userDetails = this.userDetailsService.loadUserByUsername(userEmail);

            // Nếu Token hợp lệ, set thông tin User vào Security Context
            if (jwtService.isTokenValid(jwt, userDetails)) {
                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        userDetails,
                        null,
                        userDetails.getAuthorities()
                );
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                // Đăng nhập thành công!
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }
        }

        // Cho phép Request đi tiếp tới Controller
        filterChain.doFilter(request, response);
    }
}
