# ShareYourMoment

![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.5-brightgreen?logo=springboot)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql)
![Redis](https://img.shields.io/badge/Redis-Tracking-DC382D?logo=redis)

**ShareYourMoment** là nền tảng mạng xã hội chia sẻ hình ảnh, lưu trữ bộ sưu tập (Board) và thiết kế ảnh ghép sáng tạo (Collage Studio) theo phong cách Pinterest. Dự án được xây dựng theo kiến trúc Full-Stack tách biệt giữa **Backend (Spring Boot)** và **Frontend (React + Vite)**, tích hợp trí tuệ nhân tạo **Google Cloud Vision** để tự động gắn thẻ và kiểm duyệt nội dung an toàn, cùng hệ thống thông báo thời gian thực qua **WebSocket**.

---

## Mục lục

- [Tính năng chính](#tính-năng-chính)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Hướng dẫn cài đặt & chạy dự án](#hướng-dẫn-cài-đặt--chạy-dự-án)
- [Tài khoản Demo](#tài-khoản-demo)
- [Tổng quan API](#tổng-quan-api)
- [Kiểm thử tự động](#kiểm-thử-tự-động)

---

## Tính năng chính

### 1. Xác thực & Quản lý tài khoản
- Đăng ký, đăng nhập bằng Email/Mật khẩu với **JWT (Stateless Authentication)**.
- Đăng nhập nhanh bằng **Google OAuth2**.
- Khôi phục mật khẩu qua mã **OTP gửi về Email (SMTP)**.
- Quản lý trang cá nhân: chỉnh sửa thông tin, đổi mật khẩu, xóa tài khoản, theo dõi (Follow/Following).

### 2. Chia sẻ & Khám phá hình ảnh (Pins)
- Đăng tải hình ảnh trực tiếp lên **Cloudinary** (hỗ trợ tối đa 10MB/file).
- Tích hợp **Google Cloud Vision API**:
  - **SafeSearch Detection**: tự động phát hiện và chặn ảnh nhạy cảm/bạo lực.
  - **Label Detection**: tự động phân tích ảnh và gắn thẻ (Auto-tagging).
- Trang chủ (Home), trang Khám phá (Explore), gợi ý ảnh tương tự và tìm kiếm toàn cục (theo ảnh, người dùng, thẻ).
- Tương tác: bình chọn (Vote) cho Pin, bình luận (Comment) và bình chọn bình luận.

### 3. Bảng bộ sưu tập (Boards) & Cộng tác
- Tạo bảng công khai hoặc riêng tư, lưu/xóa Pin vào bảng, quản lý các Pin chưa phân loại.
- Mời cộng tác viên tham gia bảng trực tiếp hoặc qua liên kết mời (`/join/:token`).
- Phân quyền và quản lý thành viên trong bảng cộng tác.

### 4. Collage Studio (Thiết kế ảnh ghép)
- Trình biên tập ảnh ghép tương tác trực quan xây dựng bằng **Konva / React-Konva**.
- Hỗ trợ lưu bản nháp (**Draft**), chỉnh sửa lại và xuất bản trực tiếp thành Pin công khai.

### 5. Thông báo thời gian thực (Real-time Notifications)
- Đẩy thông báo tức thì qua **WebSocket (STOMP + SockJS)** có xác thực JWT khi có tương tác, lời mời cộng tác hoặc thông báo từ hệ thống.

### 6. Kiểm duyệt (Moderator) & Quản trị (Admin)
- **Moderator**:
  - Tiếp nhận và xử lý các báo cáo vi phạm (Pin, Comment, User), thực thi phạt trực tiếp.
  - Thống kê lý do vi phạm, lịch sử xử lý và danh sách người dùng vi phạm (Blacklist).
- **Admin**:
  - Bảng điều khiển thống kê trực quan với **Recharts** và đo lường lượt truy cập (Unique Visitors & Total Visits) bằng **Redis HyperLogLog**.
  - Quản lý người dùng (tìm kiếm, khóa/mở khóa tài khoản, phân quyền `USER` / `MOD` / `ADMIN`).
  - Quản lý hệ thống thẻ (Tags).
  - Theo dõi hiệu suất (**KPI**) và nhật ký kiểm duyệt (**Audit Log**) của từng Moderator.
  - Gửi thông báo toàn hệ thống (**Global Broadcast**) chạy bất đồng bộ.

---

## Công nghệ sử dụng

| Thành phần | Công nghệ / Thư viện |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 4.0.5, Spring Security, Spring Data JPA, Spring WebSocket (STOMP), Spring Mail, SpringDoc OpenAPI (Swagger UI) |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router 7, TanStack React Query, Zustand, Axios, React-Konva, Recharts, STOMP.js, SockJS, React Hot Toast |
| **Cơ sở dữ liệu & Cache** | MySQL 8, Redis |
| **Dịch vụ bên thứ 3** | Cloudinary (lưu trữ ảnh), Google Cloud Vision API (AI gắn thẻ & lọc ảnh), Google OAuth2, Pexels API (seed ảnh mẫu), Gmail SMTP |
| **Kiểm thử** | JUnit 5, Selenium WebDriver, ExtentReports |

---

## Cấu trúc dự án

```text
ShareYourMoment/
├── ShareYourMoment_FinalProject_BE/          # Backend (Spring Boot - Maven)
│   ├── src/main/java/com/fabulous/shareyourmoment_finalproject_be/
│   │   ├── config/                           # Cloudinary, WebSocket, DataSeeder
│   │   ├── controller/                       # REST API Controllers
│   │   ├── dto/                              # Request & Response DTOs
│   │   ├── entity/                           # JPA Entities & Enums
│   │   ├── exception/                        # Global Exception Handler
│   │   ├── repository/                       # Spring Data JPA Repositories
│   │   ├── security/                         # JWT, OAuth2, SecurityConfig, OpenAPI
│   │   └── service/                          # Business Logic & External Services (Vision AI, Pexels, Redis Tracking)
│   ├── src/main/resources/
│   │   ├── application.properties            # Cấu hình ứng dụng
│   │   └── google-credentials.json           # Service Account key cho Google Cloud Vision
│   ├── src/test/java/                        # Unit & Selenium UI Automation Tests
│   └── pom.xml
│
└── ShareYourMoment_FinalProject_FE/          # Frontend (React + Vite)
    ├── public/                               # Tài nguyên tĩnh
    ├── src/
    │   ├── assets/                           # Hình ảnh, logo
    │   ├── components/                       # UI Components (board, comment, common, layout, pin, profile)
    │   ├── pages/                            # Các trang (Home, Explore, PinDetail, CreateCollage, Profile, admin/, mod/, ...)
    │   ├── routes/                           # Cấu hình định tuyến (React Router)
    │   ├── services/                         # Axios API Client & Interceptors
    │   └── store/                            # Quản lý trạng thái (Zustand)
    ├── package.json
    └── vite.config.js
```

---

## Hướng dẫn cài đặt & chạy dự án

### Yêu cầu môi trường
- **Java JDK 21+**
- **Node.js 20+** & **npm**
- **MySQL 8.0+**
- **Redis Server** (chạy mặc định tại `localhost:6379`)

### Bước 1: Chuẩn bị cơ sở dữ liệu
Tạo database trong MySQL:
```sql
CREATE DATABASE share_your_moments_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Hibernate được cấu hình `ddl-auto=update`, các bảng sẽ tự động được tạo khi khởi động Backend.

### Bước 2: Cấu hình & chạy Backend
1. Di chuyển vào thư mục Backend:
   ```bash
   cd ShareYourMoment_FinalProject_BE
   ```
2. Cập nhật file `src/main/resources/application.properties` với thông tin cấu hình của bạn:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/share_your_moments_db?useSSL=false&serverTimezone=UTC-8
   spring.datasource.username=<YOUR_MYSQL_USERNAME>
   spring.datasource.password=<YOUR_MYSQL_PASSWORD>

   application.security.jwt.secret-key=<YOUR_HEX_SECRET_KEY>
   application.security.jwt.expiration=86400000

   spring.security.oauth2.client.registration.google.client-id=<YOUR_GOOGLE_CLIENT_ID>
   spring.security.oauth2.client.registration.google.client-secret=<YOUR_GOOGLE_CLIENT_SECRET>

   cloudinary.url=cloudinary://<API_KEY>:<API_SECRET>@<CLOUD_NAME>
   app.pexels.api-key=<YOUR_PEXELS_API_KEY>

   spring.mail.username=<YOUR_GMAIL>
   spring.mail.password=<YOUR_GMAIL_APP_PASSWORD>

   server.port=8081
   spring.data.redis.host=localhost
   spring.data.redis.port=6379
   ```
3. Đặt file khóa dịch vụ Google Cloud Vision tại `src/main/resources/google-credentials.json`.
4. Khởi chạy Backend:
   ```bash
   # Windows
   mvnw.cmd spring-boot:run

   # macOS / Linux
   ./mvnw spring-boot:run
   ```
   > **Lưu ý về DataSeeder:** Ở lần chạy đầu tiên (khi cơ sở dữ liệu có ít người dùng), `DataSeeder` sẽ tự động tạo 13 tài khoản mẫu, tải ảnh từ Pexels qua Google Vision AI và tạo dữ liệu tương tác mẫu (quá trình này có thể mất 2–3 phút).

   > **Swagger UI:** Sau khi Backend khởi chạy, bạn có thể xem tài liệu API tại: `http://localhost:8081/swagger-ui/index.html`

### Bước 3: Cài đặt & chạy Frontend
1. Di chuyển vào thư mục Frontend:
   ```bash
   cd ShareYourMoment_FinalProject_FE
   ```
2. Cài đặt dependencies:
   ```bash
   npm install
   ```
3. Khởi chạy ứng dụng:
   ```bash
   npm run dev
   ```
   Frontend mặc định chạy tại `http://localhost:5173`.

> **Lưu ý về cổng kết nối (Port):**
> Hiện tại Frontend đang cấu hình gọi API, Google OAuth2 và WebSocket tới `http://localhost:8080` (phù hợp khi đi qua API Gateway/Proxy ở cổng `8080`), trong khi Backend cấu hình `server.port=8081`. Nếu chạy trực tiếp Backend không qua Gateway, hãy đổi `server.port=8080` trong `application.properties` hoặc cập nhật URL `8080` thành `8081` trong các file:
> - `src/services/apiClient.js`
> - `src/components/layout/Sidebar.jsx`
> - `src/pages/Login.jsx` & `src/pages/Register.jsx`

---

## Tài khoản Demo

Khi chạy lần đầu với `DataSeeder`, hệ thống sẽ tự động tạo các tài khoản sau (mật khẩu chung: **`123456`**):

| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| **Admin** | `admin@gmail.com` | `123456` |
| **Moderator** | `mod1@gmail.com`, `mod2@gmail.com` | `123456` |
| **User** | `user1@gmail.com` ... `user10@gmail.com` | `123456` |

---

## Tổng quan API

| Nhóm API | Base Path | Mô tả |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | Đăng ký, đăng nhập, quên mật khẩu (OTP), đặt lại mật khẩu |
| **Users & Follow** | `/api/users` | Hồ sơ người dùng, đổi mật khẩu, theo dõi/hủy theo dõi |
| **Pins** | `/api/pins` | CRUD Pin, lấy bảng tin, gợi ý Pin tương tự |
| **Boards** | `/api/boards` | Quản lý bảng, lưu/gỡ Pin khỏi bảng |
| **Collaborators** | `/api/collaborators` | Mời cộng tác viên, tham gia qua token, phân quyền trong bảng |
| **Collages** | `/api/collages` | Lưu bản nháp và xuất bản ảnh ghép (Collage) |
| **Comments & Votes** | `/api/comments`, `/api/votes`, `/api/comment-votes` | Bình luận và bình chọn |
| **Search & Tags** | `/api/search`, `/api/tags` | Tìm kiếm toàn cục và quản lý thẻ |
| **Files** | `/api/files` | Upload hình ảnh lên Cloudinary |
| **Notifications** | `/api/notifications`, `/ws` | Lấy danh sách thông báo & kết nối WebSocket STOMP |
| **Reports** | `/api/reports` | Báo cáo vi phạm, xử lý báo cáo, phạt trực tiếp, thống kê |
| **Admin** | `/api/admin/users` | Quản lý người dùng, KPI/Audit Mod, Dashboard, Global Broadcast |
| **Tracking** | `/api/tracking` | Ghi nhận lượt truy cập người dùng (Redis) |

---

## Kiểm thử tự động

Dự án có tích hợp kiểm thử giao diện tự động bằng **Selenium WebDriver** và xuất báo cáo HTML với **ExtentReports** tại `ShareYourMoment_FinalProject_BE/src/test/java/com/fabulous/shareyourmoment_finalproject_be/UiAutomationTest.java`.

Để chạy kiểm thử (đảm bảo cả Backend và Frontend tại `http://localhost:5173` đang hoạt động và máy đã cài đặt Chrome):
```bash
cd ShareYourMoment_FinalProject_BE
mvnw.cmd test -Dtest=UiAutomationTest
```
Sau khi chạy xong, mở file báo cáo tại `ShareYourMoment_FinalProject_BE/target/AutomationReport.html`.
