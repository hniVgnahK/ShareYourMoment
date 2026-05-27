package com.fabulous.shareyourmoment_finalproject_be.config;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.PexelsResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.PexelsService;
import com.fabulous.shareyourmoment_finalproject_be.service.PinService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final PinRepository pinRepository;
    private final UserRepository userRepository;
    private final PexelsService pexelsService;
    private final PinService pinService;

    @Override
    public void run(String... args) throws Exception {
        // 1. Kiểm tra xem DB đã có dữ liệu chưa? Nếu có rồi thì dừng lại luôn.
        if (pinRepository.count() > 3) {
            System.out.println("🌱 [DataSeeder] Database đã có sẵn dữ liệu. Bỏ qua seeding.");
            return;
        }

        System.out.println("🌱 [DataSeeder] Phát hiện Database trống! Bắt đầu tiến trình Seeding...");

        // 2. Tìm một User trong DB để đứng tên đăng ảnh
        List<User> users = userRepository.findAll();
        if (users.isEmpty()) {
            System.out.println("❌ [DataSeeder] Không tìm thấy User nào trong DB để gán bài viết. Hãy đăng ký 1 tài khoản trước!");
            return;
        }
        User seederUser = users.get(0); // Lấy bừa tài khoản đầu tiên tìm thấy

        // 💡 MẸO BẢO MẬT: Vì hàm createPin yêu cầu người dùng phải đăng nhập (SecurityContextHolder)
        // Nên ta phải "đóng vai" User này ngầm bằng code để Spring Security cho phép đi qua cổng.
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                seederUser.getEmail(), null, null);
        SecurityContextHolder.getContext().setAuthentication(authentication);

        // 3. Tải ảnh từ Pexels về
        List<PexelsResponse.PexelsPhoto> pexelsPhotos = pexelsService.fetchCuratedPhotos();
        System.out.println("🌱 [DataSeeder] Đã lấy được " + pexelsPhotos.size() + " ảnh từ Pexels. Tiến hành phân tích AI và lưu...");

        // 4. Lặp qua từng bức ảnh và đẩy vào hệ thống thông qua PinService xịn của bạn
        int successCount = 0;
        for (PexelsResponse.PexelsPhoto photo : pexelsPhotos) {
            try {
                PinRequest request = new PinRequest();
                request.setImageUrl(photo.getSrc().getLarge2x());

                // Xử lý tiêu đề cho đẹp: Nếu Pexels không có mô tả (alt), ta tự đặt tên theo ID ảnh
                String title = (photo.getAlt() != null && !photo.getAlt().isBlank())
                        ? photo.getAlt()
                        : "Art Moment #" + photo.getId();
                request.setTitle(title);
                request.setDescription("Bộ sưu tập nghệ thuật được tải tự động từ Pexels bởi tác giả " + photo.getPhotographer());

                // Gọi hàm tạo Pin (Nó sẽ tự kích hoạt Google Vision AI để lọc 18+ và tự gắn Tag luôn!)
                pinService.createPin(request);
                successCount++;
                System.out.println("✅ Đã seed thành công ảnh: " + title);
            } catch (Exception e) {
                // Nếu lỡ có 1 bức ảnh bị Google AI chặn do nhạy cảm hoặc lỗi mạng, hệ thống vẫn tiếp tục bỏ qua để seed ảnh tiếp theo
                System.err.println("⚠️ Bỏ qua 1 ảnh lỗi: " + e.getMessage());
            }
        }

        // 5. Xóa trạng thái đăng nhập giả lập sau khi xong việc
        SecurityContextHolder.clearContext();
        System.out.println("🎉 [DataSeeder] HOÀN THÀNH SEEDING! Đã nạp thành công " + successCount + " bài viết vào hệ thống.");
    }
}