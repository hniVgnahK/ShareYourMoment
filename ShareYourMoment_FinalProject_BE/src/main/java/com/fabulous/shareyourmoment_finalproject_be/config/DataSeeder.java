package com.fabulous.shareyourmoment_finalproject_be.config;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.PexelsResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.PinRequest;
import com.fabulous.shareyourmoment_finalproject_be.entity.*;
import com.fabulous.shareyourmoment_finalproject_be.repository.*;
import com.fabulous.shareyourmoment_finalproject_be.service.PexelsService;
import com.fabulous.shareyourmoment_finalproject_be.service.PinService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    // Tiêm toàn bộ Repository và Service cần thiết
    private final UserRepository userRepository;
    private final PinRepository pinRepository;
    private final BoardRepository boardRepository;
    private final BoardPinRepository boardPinRepository;
    private final UserFollowRepository userFollowRepository;
    private final CommentRepository commentRepository;

    private final PexelsService pexelsService;
    private final PinService pinService;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // Nếu DB đã có trên 5 User thì bỏ qua để không seed trùng
        if (userRepository.count() > 23) {
            System.out.println("🌱 [DataSeeder] Hệ thống đã có dữ liệu. Bỏ qua quá trình Seeding.");
            return;
        }

        System.out.println("====================================================");
        System.out.println("🚀 BẮT ĐẦU QUÁ TRÌNH SEEDING DỮ LIỆU DEMO (Có thể mất 2-3 phút)");
        System.out.println("====================================================");

        // BƯỚC 1: TẠO TÀI KHOẢN (1 Admin, 2 Mod, 10 User)
        List<User> allUsers = seedUsers();

        // BƯỚC 2: TẢI VÀ ĐĂNG 100 ẢNH (Đi qua Google Vision API)
        List<Pin> allPins = seedPins(allUsers);

        // BƯỚC 3: TẠO TƯƠNG TÁC (Boards, Save, Follow, Comments)
        if (!allPins.isEmpty() && !allUsers.isEmpty()) {
            seedInteractions(allUsers, allPins);
        }

        System.out.println("====================================================");
        System.out.println("🎉 HOÀN THÀNH SEEDING! HỆ THỐNG ĐÃ SẴN SÀNG CHO BUỔI DEMO!");
        System.out.println("👉 Tài khoản Demo: admin@gmail.com / mod1@gmail.com / user1@gmail.com | Mật khẩu chung: 123456");
        System.out.println("====================================================");
    }

    private List<User> seedUsers() {
        System.out.println("👤 1. Đang khởi tạo 13 tài khoản người dùng...");
        String defaultPassword = passwordEncoder.encode("123456");
        List<User> usersToSave = new ArrayList<>();

        // 1 Admin
        usersToSave.add(User.builder().username("Khang Nguyễn (Admin)").email("admin@gmail.com").password(defaultPassword)
                .role("ADMIN").status("ACTIVE").bio("Quản trị viên hệ thống").build());

        // 2 Mods
        usersToSave.add(User.builder().username("Trần Hoàng Mai").email("mod1@gmail.com").password(defaultPassword)
                .role("MOD").status("ACTIVE").bio("Điều phối viên Nội dung").build());
        usersToSave.add(User.builder().username("Lê Văn Thịnh").email("mod2@gmail.com").password(defaultPassword)
                .role("MOD").status("ACTIVE").bio("Luôn giữ cộng đồng an toàn").build());

        // 10 Users thực tế
        String[][] userProfiles = {
                {"David Smith", "user1@gmail.com", "Nhiếp ảnh gia tự do 📸"},
                {"Phạm Hải Yến", "user2@gmail.com", "Yêu cái đẹp và sự hoàn hảo."},
                {"Hoàng Ngọc Hà", "user3@gmail.com", "Thích đi du lịch và thưởng thức món ngon."},
                {"Alex Johnson", "user4@gmail.com", "Digital Artist & Designer."},
                {"Vũ Đức Long", "user5@gmail.com", "Code mỏi tay, cày mỏi mắt 💻"},
                {"Lý Nhã Trúc", "user6@gmail.com", "Mỗi ngày là một niềm vui mới."},
                {"Ngô Bảo Long", "user7@gmail.com", "Sinh viên đam mê nghệ thuật 🎨"},
                {"Đinh Quang Anh", "user8@gmail.com", "Reviewer công nghệ."},
                {"Bùi Thị Xuân", "user9@gmail.com", "Fashion & Lifestyle Blogger."},
                {"Michael Scott", "user10@gmail.com", "World's Best Boss ☕"}
        };

        for (String[] profile : userProfiles) {
            usersToSave.add(User.builder().username(profile[0]).email(profile[1]).password(defaultPassword)
                    .role("USER").status("ACTIVE").bio(profile[2]).build());
        }

        List<User> savedUsers = userRepository.saveAll(usersToSave);
        System.out.println("✅ Đã tạo thành công " + savedUsers.size() + " tài khoản.");
        return savedUsers;
    }

    private List<Pin> seedPins(List<User> users) {
        System.out.println("🖼️ 2. Đang tải 100 ảnh đa dạng chủ đề từ Pexels & Phân tích qua Google Vision...");
        List<PexelsResponse.PexelsPhoto> rawPhotos = new ArrayList<>();

        // Lấy đa dạng chủ đề (Mỗi chủ đề 20 ảnh)
        rawPhotos.addAll(pexelsService.searchPhotos("nature wallpaper", 20));
        rawPhotos.addAll(pexelsService.searchPhotos("architecture design", 20));
        rawPhotos.addAll(pexelsService.searchPhotos("delicious food", 20));
        rawPhotos.addAll(pexelsService.searchPhotos("modern technology", 20));
        rawPhotos.addAll(pexelsService.searchPhotos("aesthetic art", 20));

        Random random = new Random();
        int successCount = 0;

        for (PexelsResponse.PexelsPhoto photo : rawPhotos) {
            try {
                // Chọn ngẫu nhiên 1 User để làm tác giả bức ảnh
                User randomAuthor = users.get(random.nextInt(users.size()));

                // Giả lập trạng thái đăng nhập cho User này để vượt qua Security
                SecurityContextHolder.getContext().setAuthentication(
                        new UsernamePasswordAuthenticationToken(randomAuthor.getEmail(), null, null)
                );

                PinRequest request = new PinRequest();
                request.setImageUrl(photo.getSrc().getLarge2x());

                String title = (photo.getAlt() != null && !photo.getAlt().isBlank()) ? photo.getAlt() : "Khoảnh khắc tuyệt đẹp #" + photo.getId();
                request.setTitle(title);
                request.setDescription("Được chia sẻ bởi " + randomAuthor.getActualUsername() + ". Nguồn: Pexels - Nhiếp ảnh gia " + photo.getPhotographer());
                request.setUserTags(List.of("demo", "pexels"));

                // Tạo Pin (Gọi qua PinService sẽ kích hoạt Google Vision AI tự động gán Tag)
                pinService.createPin(request);
                successCount++;

                if (successCount % 10 == 0) {
                    System.out.println("   ⏳ Tiến độ tải ảnh: " + successCount + "/100...");
                }
            } catch (Exception e) {
                // Nếu ảnh bị lỗi mạng hoặc Google Vision chặn do nhạy cảm, bỏ qua và đi tiếp
            }
        }

        SecurityContextHolder.clearContext();
        System.out.println("✅ Đã xử lý AI và lưu thành công " + successCount + " bức ảnh vào hệ thống.");
        return pinRepository.findAll();
    }

    private void seedInteractions(List<User> users, List<Pin> pins) {
        System.out.println("🔄 3. Đang tạo các tương tác mạng xã hội (Bảng, Bình luận, Follow)...");
        Random random = new Random();

        // 3.1. Tạo Follow ngẫu nhiên (Mỗi user follow 3-5 người khác)
        int followCount = 0;
        for (User follower : users) {
            int targetFollows = 3 + random.nextInt(3);
            for (int i = 0; i < targetFollows; i++) {
                User following = users.get(random.nextInt(users.size()));
                if (!follower.getId().equals(following.getId()) && !userFollowRepository.existsByFollowerIdAndFollowingId(follower.getId(), following.getId())) {
                    userFollowRepository.save(UserFollow.builder().follower(follower).following(following).build());
                    followCount++;
                }
            }
        }

        // 3.2. Tạo Bảng (Board) và Lưu Ảnh (Save)
        int boardCount = 0;
        int saveCount = 0;
        for (User user : users) {
            // Mỗi người tạo 1 Bảng
            Board board = Board.builder().user(user).name("Cảm hứng của " + user.getActualUsername()).isPrivate(false).build();
            board.generateInviteToken(); // Sinh mã mời
            board = boardRepository.save(board);
            boardCount++;

            // Lưu ngẫu nhiên 5-8 bức ảnh vào bảng này
            int saves = 5 + random.nextInt(4);
            for (int i = 0; i < saves; i++) {
                Pin randomPin = pins.get(random.nextInt(pins.size()));
                if (!boardPinRepository.existsByBoardIdAndPinId(board.getId(), randomPin.getId())) {
                    BoardPinId id = new BoardPinId(board.getId(), randomPin.getId());
                    boardPinRepository.save(BoardPin.builder().id(id).board(board).pin(randomPin).build());
                    saveCount++;
                }
            }
        }

        // 3.3. Tạo Bình luận ngẫu nhiên
        List<String> sampleComments = List.of(
                "Góc chụp tuyệt vời quá bạn ơi! 😍", "Màu sắc rất hài hòa, mình thích bức này.",
                "Đẹp quá! Cho mình xin lưu về nhé.", "Nhìn chill thực sự 🍃", "10 điểm không có nhưng!",
                "Bức ảnh này gợi cho mình nhiều cảm xúc quá.", "Nhiếp ảnh gia quá chuyên nghiệp."
        );
        int commentCount = 0;
        // Comment ngẫu nhiên cho 30 bức ảnh đầu tiên để demo
        for (int i = 0; i < Math.min(30, pins.size()); i++) {
            Pin pin = pins.get(i);
            int numComments = 1 + random.nextInt(3);
            for (int c = 0; c < numComments; c++) {
                User randomUser = users.get(random.nextInt(users.size()));
                String text = sampleComments.get(random.nextInt(sampleComments.size()));
                commentRepository.save(Comment.builder().user(randomUser).pin(pin).content(text).build());
                commentCount++;
            }
        }

        System.out.println("✅ Đã tạo: " + followCount + " Follows | " + boardCount + " Boards | " + saveCount + " Lượt lưu | " + commentCount + " Bình luận.");
    }
}