package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.LoginRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.RegisterRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.ResetPasswordRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.AuthResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.Board;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.BoardRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.security.JwtService;
import com.fabulous.shareyourmoment_finalproject_be.service.AuthService;
import com.fabulous.shareyourmoment_finalproject_be.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Date;
import java.util.Random;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final EmailService emailService;
    private final StringRedisTemplate redisTemplate;
    private final BoardRepository boardRepository;

    @Override
    public AuthResponse register(RegisterRequest request) {
        // Kiểm tra trùng lặp (Tạm thời ném RuntimeException, sau này ta sẽ làm GlobalExceptionHandler xử lý đẹp hơn)
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email đã được sử dụng!");
        }
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username đã tồn tại!");
        }

        // Tạo User mới (Mã hóa mật khẩu)
        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword())) // BẮT BUỘC MÃ HÓA
                .role("USER") // Mặc định đăng ký mới là User
                .status("ACTIVE")
                .build();

        userRepository.save(user);

        // Tự động tạo bảng "Hồ sơ" mặc định cho người dùng mới
        Board defaultBoard = Board.builder()
                .name("Hồ sơ")
                .description("Bảng lưu trữ mặc định")
                .isPrivate(false) // Bảng hồ sơ thường là công khai
                .user(user)       // Gắn vào user vừa đăng ký
                .build();

        boardRepository.save(defaultBoard);

        // Tạo Token và trả về
        String jwtToken = jwtService.generateToken(user);
        return AuthResponse.builder()
                .id(user.getId())
                .token(jwtToken)
                .email(user.getUsername())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        // Spring Security tự động kiểm tra email và mật khẩu (Nếu sai nó tự văng lỗi)
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        // Nếu code chạy xuống đây tức là mật khẩu đúng, lấy User từ DB lên
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));

        // Tạo Token mới và trả về
        String jwtToken = jwtService.generateToken(user);
        return AuthResponse.builder()
                .id(user.getId()) // MỚI: Thêm dòng này để truyền ID vào Response
                .token(jwtToken)
                .email(user.getUsername())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

    @Override
    public void forgotPassword(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản với email này"));

        // Nếu là tài khoản Google, không cho phép đổi pass theo cách này
        if (user.getPassword() == null || user.getPassword().isEmpty() || user.getPassword().startsWith("{bcrypt} Google")) {
            throw new RuntimeException("Tài khoản này được đăng nhập bằng Google. Vui lòng sử dụng Google để đăng nhập.");
        }

        // Tạo mã OTP 6 số ngẫu nhiên
        String otp = String.format("%06d", new Random().nextInt(999999));

        // Lưu OTP và thời gian hết hạn (5 phút) vào DB
        user.setResetOtp(otp);
        user.setResetOtpExpiry(LocalDateTime.now().plusMinutes(5));
        userRepository.save(user);

        // Gửi email
        emailService.sendOtpEmail(user.getEmail(), otp);
    }

    @Override
    public void resetPassword(ResetPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản"));

        // Kiểm tra OTP có khớp không
        if (user.getResetOtp() == null || !user.getResetOtp().equals(request.getOtp())) {
            throw new RuntimeException("Mã OTP không chính xác");
        }

        // Kiểm tra OTP có hết hạn không
        if (user.getResetOtpExpiry().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.");
        }

        // Cập nhật mật khẩu mới và xóa OTP cũ
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetOtp(null);
        user.setResetOtpExpiry(null);
        userRepository.save(user);
    }

    @Override
    public void logout(String token) {
        // 1. Lấy thời gian hết hạn của Token
        Date expirationDate = jwtService.extractExpiration(token);

        // 2. Tính xem Token này còn sống được bao nhiêu mili-giây nữa
        long remainingTime = expirationDate.getTime() - System.currentTimeMillis();

        // 3. Nếu Token vẫn còn hạn, tống nó vào "Danh sách đen" (Blacklist) trong Redis.
        // Cài đặt thời gian tự hủy trong Redis đúng bằng thời gian sống còn lại của Token để tiết kiệm RAM.
        if (remainingTime > 0) {
            String redisKey = "blacklist:" + token;
            redisTemplate.opsForValue().set(redisKey, "logout", remainingTime, TimeUnit.MILLISECONDS);
        }
    }
}
