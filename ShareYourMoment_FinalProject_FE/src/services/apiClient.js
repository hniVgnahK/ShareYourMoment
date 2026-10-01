import axios from 'axios';

// Tạo một bản sao của Axios với cấu hình mặc định
const apiClient = axios.create({
  baseURL: 'http://localhost:8080', // Trỏ thẳng vào Cổng an ninh Gateway của bạn
  timeout: 15000, // Nếu gọi API quá 10 giây không phản hồi thì tự động báo lỗi
  headers: {
    'Content-Type': 'application/json',
  },
});

// Bộ chặn (Interceptor) gửi đi: Tự động gắn Token vào mọi request
apiClient.interceptors.request.use(
  (config) => {
    // Lấy token từ kho chứa của trình duyệt
    const token = localStorage.getItem('token'); 
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ==========================================
// MỚI: Bộ chặn (Interceptor) nhận về để dọn rác
// ==========================================
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // SỬA & BỔ SUNG: Xử lý tình trạng Request Cancellation (Hủy yêu cầu)
    if (axios.isCancel(error)) {
      console.log("Request bị hủy bỏ do Component unmount hoặc chuyển trang nhanh.");
      // Trả về một Promise treo (không ném ra lỗi) để giao diện không bị chuyển sang trạng thái isError = true
      return new Promise(() => {}); 
    }

    // Bắt mã lỗi 401 (Unauthorized) - Không có quyền hoặc Token hết hạn
    if (error.response && error.response.status === 401) {
      console.warn("Token hết hạn hoặc không hợp lệ, đang tiến hành đăng xuất cục bộ...");
      localStorage.removeItem('token');
      
      if (window.location.pathname !== '/login') {
          window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;